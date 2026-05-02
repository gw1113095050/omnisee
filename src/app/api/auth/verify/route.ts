import { NextRequest, NextResponse } from "next/server";
import { queryOne, query } from "@/lib/polardb";
import { createSession } from "@/lib/session";

export async function POST(request: NextRequest) {
  try {
    const { phone, code } = await request.json();

    if (!phone || !code) {
      return NextResponse.json(
        { error: "手机号和验证码不能为空" },
        { status: 400 }
      );
    }

    // Dev mode: accept "123456" as universal code
    const isValid =
      process.env.NODE_ENV === "development"
        ? code === "123456"
        : await verifySMSCode(phone, code);

    if (!isValid) {
      return NextResponse.json({ error: "验证码错误" }, { status: 400 });
    }

    // Upsert user
    let user = await queryOne<{ id: string; phone: string }>(
      "SELECT id, phone FROM users WHERE phone = $1",
      [phone]
    );

    if (!user) {
      const rows = await query<{ id: string; phone: string }>(
        "INSERT INTO users (phone) VALUES ($1) RETURNING id, phone",
        [phone]
      );
      user = rows[0];
    }

    await createSession({ userId: user.id, phone: user.phone });

    return NextResponse.json({ user: { id: user.id, phone: user.phone } });
  } catch (error) {
    console.error("Verify error:", error);
    return NextResponse.json({ error: "验证失败" }, { status: 500 });
  }
}

async function verifySMSCode(
  _phone: string,
  _code: string
): Promise<boolean> {
  // Phase 1: simulated. Phase 2: real SMS verification via Redis
  return true;
}
