import "server-only";
import { NextResponse } from "next/server";
import { getSession } from "./auth";
import { getTeam } from "./game";

export const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
export const fail = (error: string, status = 400) => json({ error }, status);

export async function readBody(req: Request): Promise<Record<string, unknown>> {
  try {
    return (await req.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}
export const str = (v: unknown, max = 200) => (typeof v === "string" ? v.slice(0, max) : "");

export async function requireTeam() {
  const s = await getSession();
  if (!s || s.role !== "team") return null;
  return getTeam(s.teamId);
}
export async function requireAdmin() {
  const s = await getSession();
  return s && s.role === "admin" ? s : null;
}
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
