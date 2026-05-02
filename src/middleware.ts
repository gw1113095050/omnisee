import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { checkRateLimit } from "./rate-limit";

const SECRET = new TextEncoder().encode(
  process.env.SESSION_SECRET || "dev-secret-change-in-production"
);

const AUTH_REQUIRED = ["/api/reports", "/api/ai", "/api/order"];
const COOKIE_NAME = "omnisee_session";

const RATE_LIMITS: Record<string, { max: number; window: number }> = {
  "/api/ai/analyze": { max: 5, window: 60 },
  "/api/auth/login": { max: 1, window: 60 },
  "/api/reports": { max: 30, window: 60 },
};

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "anonymous";

  for (const [prefix, limit] of Object.entries(RATE_LIMITS)) {
    if (pathname.startsWith(prefix)) {
      const { allowed } = await checkRateLimit(
        `${prefix}:${ip}`,
        limit.max,
        limit.window
      );
      if (!allowed) {
        return NextResponse.json(
          { error: "请求太频繁，请稍后再试" },
          { status: 429 }
        );
      }
      break;
    }
  }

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
