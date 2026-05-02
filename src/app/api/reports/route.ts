import { NextRequest, NextResponse } from "next/server";
import { query, queryOne } from "@/lib/polardb";

export async function POST(request: NextRequest) {
  try {
    const userId = request.headers.get("x-user-id");
    const body = await request.json();

    const { report_type = "strategy_check", title = "战略体检报告" } = body;

    const rows = await query<{ id: string }>(
      "INSERT INTO reports (user_id, report_type, title, status, inputs) VALUES ($1, $2, $3, 'draft', '{}'::jsonb) RETURNING id",
      [userId, report_type, title]
    );

    return NextResponse.json({ reportId: rows[0].id });
  } catch (error) {
    console.error("Create report error:", error);
    return NextResponse.json({ error: "创建报告失败" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const userId = request.headers.get("x-user-id");
    const reports = await query(
      "SELECT id, report_type, title, status, created_at, updated_at FROM reports WHERE user_id = $1 ORDER BY created_at DESC",
      [userId]
    );
    return NextResponse.json({ reports });
  } catch (error) {
    console.error("List reports error:", error);
    return NextResponse.json({ error: "获取报告列表失败" }, { status: 500 });
  }
}
