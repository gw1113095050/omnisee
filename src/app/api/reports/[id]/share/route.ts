import { NextRequest, NextResponse } from "next/server";
import { query, queryOne } from "@/lib/polardb";
import { createHash, randomBytes } from "crypto";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const userId = request.headers.get("x-user-id");

    const report = await queryOne<{ id: string }>(
      "SELECT id FROM reports WHERE id = $1 AND user_id = $2 AND status = 'done'",
      [id, userId]
    );
    if (!report) {
      return NextResponse.json({ error: "报告不存在或未完成" }, { status: 404 });
    }

    // Check existing share
    const existing = await queryOne<{ token: string }>(
      "SELECT token FROM shares WHERE report_id = $1 AND revoked = false AND expires_at > NOW()",
      [id]
    );
    if (existing) {
      const shareUrl = `${process.env.NEXT_PUBLIC_APP_URL}/omnisee/share/${existing.token}`;
      return NextResponse.json({ shareUrl, token: existing.token });
    }

    const token = randomBytes(32).toString("hex");
    await query(
      "INSERT INTO shares (report_id, token) VALUES ($1, $2) ON CONFLICT (report_id) DO UPDATE SET token = $2, expires_at = NOW() + INTERVAL '7 days', revoked = false",
      [id, token]
    );

    const shareUrl = `${process.env.NEXT_PUBLIC_APP_URL}/omnisee/share/${token}`;
    return NextResponse.json({ shareUrl, token });
  } catch (error) {
    console.error("Create share error:", error);
    return NextResponse.json({ error: "创建分享失败" }, { status: 500 });
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const userId = request.headers.get("x-user-id");

    const share = await queryOne<{ token: string; created_at: string; expires_at: string }>(
      "SELECT token, created_at, expires_at FROM shares WHERE report_id = $1 AND revoked = false",
      [id]
    );
    if (!share) {
      return NextResponse.json({ share: null });
    }

    const shareUrl = `${process.env.NEXT_PUBLIC_APP_URL}/omnisee/share/${share.token}`;
    return NextResponse.json({ share: { ...share, shareUrl } });
  } catch {
    return NextResponse.json({ error: "获取分享失败" }, { status: 500 });
  }
}
