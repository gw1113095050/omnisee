import { NextRequest, NextResponse } from "next/server";
import { query, queryOne } from "@/lib/polardb";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const userId = request.headers.get("x-user-id");

    const order = await queryOne<{ id: string; status: string; report_id: string }>(
      "SELECT id, status, report_id FROM orders WHERE id = $1 AND user_id = $2",
      [id, userId]
    );

    if (!order) {
      return NextResponse.json({ error: "订单不存在" }, { status: 404 });
    }

    if (order.status !== "pending") {
      return NextResponse.json(
        { error: `订单状态为 ${order.status}，无法支付` },
        { status: 409 }
      );
    }

    // Simulate payment success
    await query(
      "UPDATE orders SET status = 'paid', paid_at = NOW() WHERE id = $1",
      [id]
    );

    // Trigger AI analysis for strategy_check
    const report = await queryOne<{ report_type: string }>(
      "SELECT report_type FROM reports WHERE id = $1",
      [order.report_id]
    );

    if (report?.report_type === "strategy_check") {
      // The actual analysis is triggered separately via /api/ai/analyze
      // Here we just mark the order as paid
    }

    return NextResponse.json({ status: "paid" });
  } catch (error) {
    console.error("Payment notify error:", error);
    return NextResponse.json({ error: "支付处理失败" }, { status: 500 });
  }
}
