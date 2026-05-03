import { NextRequest, NextResponse } from "next/server";
import { query, queryOne } from "@/lib/polardb";
import { createJSAPIOrder } from "@/lib/wechat-pay";

const PRODUCTS: Record<string, { amount: number; description: string }> = {
  strategy_check_99: { amount: 9900, description: "战略体检报告" },
  competitor_scan_999: { amount: 99900, description: "竞品深度扫描" },
};

export async function POST(request: NextRequest) {
  try {
    const userId = request.headers.get("x-user-id");
    const { reportId, productSku, openid } = await request.json();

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

    const report = await queryOne<{ id: string }>(
      "SELECT id FROM reports WHERE id = $1 AND user_id = $2",
      [reportId, userId]
    );
    if (!report) {
      return NextResponse.json({ error: "报告不存在" }, { status: 404 });
    }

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
    const orderId = rows[0].id;

    // Try WeChat Pay
    if (openid) {
      const result = await createJSAPIOrder(
        orderId,
        product.amount,
        product.description,
        openid
      );
      if ("prepayId" in result) {
        return NextResponse.json({
          orderId,
          amount: product.amount,
          prepayId: result.prepayId,
          payParams: result.payParams,
          payType: "wechat",
        });
      }
      // WeChat Pay failed — fall back to simulated
    }

    return NextResponse.json({
      orderId,
      amount: product.amount,
      payType: "simulated",
    });
  } catch (error) {
    console.error("Create order error:", error);
    return NextResponse.json({ error: "创建订单失败" }, { status: 500 });
  }
}
