import { NextRequest, NextResponse } from "next/server";
import { query, queryOne } from "@/lib/polardb";
import { verifyNotifySignature, decryptNotifyResource } from "@/lib/wechat-pay";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const userId = request.headers.get("x-user-id");

    // WeChat Pay callback (no userId header)
    if (!userId && request.headers.get("wechatpay-signature")) {
      return handleWeChatCallback(request);
    }

    // Manual payment by user
    if (!userId) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const order = await queryOne<{ id: string; status: string }>(
      "SELECT id, status FROM orders WHERE id = $1 AND user_id = $2",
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

    // Simulated payment
    await query(
      "UPDATE orders SET status = 'paid', paid_at = NOW() WHERE id = $1",
      [id]
    );

    return NextResponse.json({ status: "paid" });
  } catch (error) {
    console.error("Payment notify error:", error);
    return NextResponse.json({ error: "支付处理失败" }, { status: 500 });
  }
}

async function handleWeChatCallback(request: NextRequest) {
  const timestamp = request.headers.get("wechatpay-timestamp") || "";
  const nonce = request.headers.get("wechatpay-nonce") || "";
  const signature = request.headers.get("wechatpay-signature") || "";
  const serial = request.headers.get("wechatpay-serial") || "";

  const body = await request.text();

  if (!verifyNotifySignature(timestamp, nonce, body, signature)) {
    return NextResponse.json({ code: "FAIL", message: "签名验证失败" }, { status: 400 });
  }

  try {
    const data = JSON.parse(body);
    const resource = data.resource;
    const decrypted = decryptNotifyResource(
      resource.associated_data,
      resource.nonce,
      resource.ciphertext
    );
    const payment = JSON.parse(decrypted);

    if (payment.trade_state === "SUCCESS") {
      await query(
        "UPDATE orders SET status = 'paid', paid_at = NOW() WHERE id = $1 AND status = 'pending'",
        [payment.out_trade_no]
      );
    }
  } catch {
    return NextResponse.json({ code: "FAIL", message: "解密失败" }, { status: 400 });
  }

  return NextResponse.json({ code: "SUCCESS" });
}
