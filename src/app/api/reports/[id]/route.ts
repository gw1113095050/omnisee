import { NextRequest, NextResponse } from "next/server";
import { query, queryOne } from "@/lib/polardb";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const report = await queryOne(
      `SELECT r.*, s.token as share_token
       FROM reports r
       LEFT JOIN shares s ON s.report_id = r.id AND s.revoked = false AND s.expires_at > NOW()
       WHERE r.id = $1`,
      [id]
    );

    if (!report) {
      return NextResponse.json({ error: "报告不存在" }, { status: 404 });
    }

    return NextResponse.json({ report });
  } catch (error) {
    console.error("Get report error:", error);
    return NextResponse.json({ error: "获取报告失败" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const userId = request.headers.get("x-user-id");
    const body = await request.json();

    const owner = await queryOne(
      "SELECT id FROM reports WHERE id = $1 AND user_id = $2",
      [id, userId]
    );
    if (!owner) {
      return NextResponse.json({ error: "报告不存在" }, { status: 404 });
    }

    const fields: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (body.inputs !== undefined) {
      fields.push(`inputs = $${paramIndex++}::jsonb`);
      values.push(JSON.stringify(body.inputs));
    }
    if (body.status !== undefined) {
      fields.push(`status = $${paramIndex++}`);
      values.push(body.status);
    }
    if (body.content !== undefined) {
      fields.push(`content = $${paramIndex++}::jsonb`);
      values.push(JSON.stringify(body.content));
    }
    if (body.title !== undefined) {
      fields.push(`title = $${paramIndex++}`);
      values.push(body.title);
    }

    if (fields.length === 0) {
      return NextResponse.json({ error: "没有要更新的字段" }, { status: 400 });
    }

    fields.push(`updated_at = NOW()`);
    values.push(id);

    await query(
      `UPDATE reports SET ${fields.join(", ")} WHERE id = $${paramIndex}`,
      values
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Update report error:", error);
    return NextResponse.json({ error: "更新报告失败" }, { status: 500 });
  }
}
