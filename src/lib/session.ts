import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import redis from "./redis";

const SECRET = new TextEncoder().encode(
  process.env.SESSION_SECRET || "dev-secret-change-in-production"
);

const COOKIE_NAME = "omnisee_session";
const SESSION_TTL = parseInt(process.env.SESSION_TTL || "1800", 10); // 默认 30 分钟

export interface SessionPayload {
  userId: string;
  phone: string;
  jti: string;
}

export async function createSession(
  payload: Omit<SessionPayload, "jti">
): Promise<string> {
  const jti = crypto.randomUUID();
  const token = await new SignJWT({ ...payload, jti })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(SECRET);

  await redis.setex(`session:${payload.userId}`, SESSION_TTL, jti);

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
  });

  return token;
}

export async function getSession(): Promise<Omit<SessionPayload, "jti"> | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, SECRET);
    const { userId, phone, jti } = payload as unknown as SessionPayload;

    const stored = await redis.get(`session:${userId}`);
    if (!stored || stored !== jti) return null;

    await redis.expire(`session:${userId}`, SESSION_TTL);

    return { userId, phone };
  } catch {
    return null;
  }
}

export async function clearSession(): Promise<void> {
  const session = await getSession();
  if (session) {
    await redis.del(`session:${session.userId}`);
  }
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
