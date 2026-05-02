import { NextRequest, NextResponse } from "next/server";
import { queryOne } from "@/lib/polardb";
import { createSession, getSession, clearSession } from "@/lib/session";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  try {
    const { phone } = await request.json();
    if (!phone || !/^1[3-9]\d{9}$/.test(phone)) {
      return NextResponse.json(
        { error: "请输入有效的手机号" },
        { status: 400 }
      );
    }

    // In production: call SMS API. In dev: use fixed code "123456"
    if (process.env.NODE_ENV === "development") {
      return NextResponse.json({ message: "验证码已发送", devCode: "123456" });
    }

    return NextResponse.json({ message: "验证码已发送" });
  } catch {
    return NextResponse.json({ error: "发送验证码失败" }, { status: 500 });
  }
}
