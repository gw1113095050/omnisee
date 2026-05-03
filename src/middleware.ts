import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const SECRET = new TextEncoder().encode(
  process.env.SESSION_SECRET || "dev-secret-change-in-production"
);

const AUTH_REQUIRED = ["/api/reports", "/api/ai", "/api/order"];
const COOKIE_NAME = "omnisee_session";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const needsAuth = AUTH_REQUIRED.some((prefix) =>
    pathname.startsWith(prefix)
  );
  if (!needsAuth) return NextResponse.next();

  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  try {
    const { payload } = await jwtVerify(token, SECRET);
    const headers = new Headers(request.headers);
    headers.set("x-user-id", payload.userId as string);
    headers.set("x-user-phone", payload.phone as string);
    return NextResponse.next({ request: { headers } });
  } catch {
    return NextResponse.json({ error: "登录已过期" }, { status: 401 });
  }
}

export const config = {
  matcher: ["/api/:path*"],
};
