import { NextRequest, NextResponse } from "next/server";
import { query, queryOne } from "@/lib/polardb";

const PRODUCTS: Record<string, { amount: number; triggerAnalysis: boolean }> = {
  strategy_check_99: { amount: 9900, triggerAnalysis: true },
  competitor_scan_999: { amount: 99900, triggerAnalysis: false },
};

export async function POST(request: NextRequest) {
  try {
    const userId = request.headers.get("x-user-id");
    const { reportId, productSku } = await request.json();

    if (!reportId || !productSku) {
      return NextResponse.json(
        { error: "缺少 reportId 或 productSku" },
        { status: 400 }
      );
    }

    const product = PRODUCTS[productSku];
    if (!product) {
      return NextResponse.json({ error: "无效的产品SKU" }, { status: 400 });
    }

    // Verify report ownership
    const report = await queryOne<{ id: string }>(
      "SELECT id FROM reports WHERE id = $1 AND user_id = $2",
      [reportId, userId]
    );
    if (!report) {
      return NextResponse.json({ error: "报告不存在" }, { status: 404 });
    }

    // Check for existing pending/paid order
    const existing = await queryOne<{ id: string }>(
      "SELECT id FROM orders WHERE report_id = $1 AND user_id = $2 AND status IN ('pending', 'paid')",
      [reportId, userId]
    );
    if (existing) {
      return NextResponse.json(
        { error: "该报告已有订单", orderId: existing.id },
        { status: 409 }
      );
    }

    const rows = await query<{ id: string }>(
      "INSERT INTO orders (user_id, report_id, product_sku, amount, status) VALUES ($1, $2, $3, $4, 'pending') RETURNING id",
      [userId, reportId, productSku, product.amount]
    );

    return NextResponse.json({ orderId: rows[0].id, amount: product.amount });
  } catch (error) {
    console.error("Create order error:", error);
    return NextResponse.json({ error: "创建订单失败" }, { status: 500 });
  }
}
