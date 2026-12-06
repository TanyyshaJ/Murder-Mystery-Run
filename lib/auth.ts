import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { createHash, timingSafeEqual } from "node:crypto";

/** Game-master side (owner, host, co-host) and player side use separate cookies,
 *  so a host can also try the team view in the same browser. */
export type GMSession = { role: "owner" } | { role: "host"; hostId: string } | { role: "cohost"; eventId: string };
export type TeamSession = { role: "team"; teamId: string; eventId: string };

const GM = "mr_gm";
const TEAM = "mr_team";
const MAX_AGE = 60 * 60 * 24 * 14;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s && process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET is not set.");
  return new TextEncoder().encode(s || "dev-only-secret-change-me-dev-only-secret");
}

async function write(name: string, payload: Record<string, unknown>) {
  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  (await cookies()).set(name, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}
async function read(name: string) {
  const token = (await cookies()).get(name)?.value;
  if (!token) return null;
  try {
    return (await jwtVerify(token, secret())).payload as Record<string, unknown>;
  } catch {
    return null;
  }
}

export const setGM = (s: GMSession) => write(GM, s as unknown as Record<string, unknown>);
export const setTeam = (s: TeamSession) => write(TEAM, s as unknown as Record<string, unknown>);
export async function clear(which: "gm" | "team") {
  (await cookies()).delete(which === "gm" ? GM : TEAM);
}

export async function getGM(): Promise<GMSession | null> {
  const p = await read(GM);
  if (p?.role === "owner") return { role: "owner" };
  if (p?.role === "host" && typeof p.hostId === "string") return { role: "host", hostId: p.hostId };
  if (p?.role === "cohost" && typeof p.eventId === "string") return { role: "cohost", eventId: p.eventId };
  return null;
}
export async function getTeamSession(): Promise<TeamSession | null> {
  const p = await read(TEAM);
  if (p?.role === "team" && typeof p.teamId === "string" && typeof p.eventId === "string")
    return { role: "team", teamId: p.teamId, eventId: p.eventId };
  return null;
}

function same(a: string, b: string) {
  return timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
}
/** The owner's private way in — free events, every host, every event. */
export function isOwnerPassword(pw: string) {
  // Trimmed on both sides: a stray space from copy-pasting shouldn't lock you out.
  const real = (process.env.OWNER_PASSWORD || (process.env.NODE_ENV !== "production" ? "owner-dev" : "")).trim();
  return Boolean(real) && same(pw.trim(), real);
}
