import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { timingSafeEqual, createHash } from "node:crypto";

export type Session = { role: "admin"; admin: 1 | 2 } | { role: "team"; teamId: string };

const COOKIE = "st_session";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s && process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET is not set. Add it in Vercel → Settings → Environment Variables.");
  }
  return new TextEncoder().encode(s || "dev-only-secret-change-me-dev-only-secret");
}

export async function setSession(session: Session) {
  const token = await new SignJWT(session as unknown as Record<string, unknown>)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function clearSession() {
  (await cookies()).delete(COOKIE);
}

export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    if (payload.role === "admin" && (payload.admin === 1 || payload.admin === 2)) {
      return { role: "admin", admin: payload.admin };
    }
    if (payload.role === "team" && typeof payload.teamId === "string") {
      return { role: "team", teamId: payload.teamId };
    }
  } catch {
    /* invalid or expired */
  }
  return null;
}

function same(a: string, b: string) {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

/** Returns 1 or 2 for the matching super admin, or null. */
export function checkAdminPassword(password: string): 1 | 2 | null {
  const p1 = process.env.ADMIN_PASSWORD_1 || (process.env.NODE_ENV !== "production" ? "hq-one" : "");
  const p2 = process.env.ADMIN_PASSWORD_2 || (process.env.NODE_ENV !== "production" ? "hq-two" : "");
  if (p1 && same(password, p1)) return 1;
  if (p2 && same(password, p2)) return 2;
  return null;
}

export const adminsConfigured = () =>
  Boolean(process.env.ADMIN_PASSWORD_1 && process.env.ADMIN_PASSWORD_2);
