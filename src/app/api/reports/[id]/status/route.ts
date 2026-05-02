import { NextRequest, NextResponse } from "next/server";
import { queryOne } from "@/lib/polardb";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const report = await queryOne<{ status: string }>(
      "SELECT status FROM reports WHERE id = $1",
      [id]
    );

    if (!report) {
      return NextResponse.json({ error: "报告不存在" }, { status: 404 });
    }

    return NextResponse.json({ status: report.status });
  } catch (error) {
    console.error("Report status error:", error);
    return NextResponse.json({ error: "查询状态失败" }, { status: 500 });
  }
}
