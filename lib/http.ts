import "server-only";
import { NextResponse } from "next/server";
import { getGM, getTeamSession, type GMSession } from "./auth";
import { getEvent, getHost, getTeam, type GameEvent } from "./db";

export const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
export const fail = (error: string, status = 400) => json({ error }, status);
export async function body(req: Request): Promise<Record<string, unknown>> {
  try {
    return (await req.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}
export const str = (v: unknown, max = 200) => (typeof v === "string" ? v.slice(0, max) : "");
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
export const validDate = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d);

export function canManage(gm: GMSession | null, ev: GameEvent | null) {
  if (!gm || !ev) return false;
  if (gm.role === "owner") return true;
  if (gm.role === "host") return ev.hostId === gm.hostId;
  return gm.eventId === ev.id;
}
/** Who is acting, for the activity log. */
export async function actorName(gm: GMSession) {
  if (gm.role === "owner") return "Owner";
  if (gm.role === "cohost") return "Co-host";
  return (await getHost(gm.hostId))?.name || "Host";
}

export async function requireHost() {
  const gm = await getGM();
  if (gm?.role !== "host") return null;
  return getHost(gm.hostId);
}
export async function requireOwner() {
  const gm = await getGM();
  return gm?.role === "owner" ? gm : null;
}
/** Owner or the event's host (not co-hosts): setup and billing pages. */
export async function requireEventOwner(eventId: string) {
  const gm = await getGM();
  const ev = await getEvent(eventId);
  if (!gm || !ev) return null;
  if (gm.role === "owner" || (gm.role === "host" && ev.hostId === gm.hostId)) return { gm, ev };
  return null;
}
export async function requireGM(eventId: string) {
  const gm = await getGM();
  const ev = await getEvent(eventId);
  return canManage(gm, ev) ? { gm: gm!, ev: ev! } : null;
}
export async function requireTeam() {
  const s = await getTeamSession();
  if (!s) return null;
  const team = await getTeam(s.teamId);
  const ev = team ? await getEvent(team.eventId) : null;
  return team && ev ? { team, ev } : null;
}
