import { NextRequest, NextResponse } from "next/server";
import { queryOne } from "@/lib/polardb";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const order = await queryOne<{ status: string; amount: number }>(
      "SELECT status, amount FROM orders WHERE id = $1",
      [id]
    );

    if (!order) {
      return NextResponse.json({ error: "订单不存在" }, { status: 404 });
    }

    return NextResponse.json({ status: order.status, amount: order.amount });
  } catch (error) {
    console.error("Order status error:", error);
    return NextResponse.json({ error: "查询订单状态失败" }, { status: 500 });
  }
}
