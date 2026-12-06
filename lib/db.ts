import "server-only";
import bcrypt from "bcryptjs";
import { randomInt, randomUUID } from "node:crypto";
import { kv } from "./kv";
import { CHAPTERS, INCLUDED_CASES, PLANS, eventPrice, type PlanId } from "./config";
import { CASES, getCase } from "./cases";
import type { Verdict } from "./scoring";

/* ───────────── types ───────────── */

export type Host = { id: string; email: string; name: string; club: string; passwordHash: string; createdAt: number };

export type PaymentState = "unpaid" | "paid" | "comp";
export type GameEvent = {
  id: string;
  hostId: string; // "owner" for the owner's own events
  name: string;
  date: string; // YYYY-MM-DD
  plan: PlanId;
  caseIds: string[];
  code: string; // 6-char join code
  cohostPinHash: string | null;
  payment: {
    state: PaymentState;
    amount: number;
    note: string;
    at: number | null;
    method?: "razorpay" | "manual";
    orderId?: string;
    paymentId?: string;
  };
  /** The Razorpay order the host is currently paying. Cleared if the plan or cases change. */
  pendingOrder?: { id: string; amount: number; createdAt: number } | null;
  registrationOpen: boolean;
  assignment: "auto" | string;
  revealedAt: number | null;
  createdAt: number;
};

export type Team = {
  id: string;
  eventId: string;
  name: string;
  leader: string;
  members: string;
  passwordHash: string;
  caseId: string;
  unlocked: number;
  unlockedAt: (number | null)[];
  createdAt: number;
};

export type LogEntry = { at: number; by: string; text: string };
export type Audio = { mime: string; data: string };

/* All platform keys live under "mr:" so they never touch the original Stride Tribe data. */
const K = {
  host: (id: string) => `mr:host:${id}`,
  hostEmail: (e: string) => `mr:hostemail:${e.trim().toLowerCase()}`,
  hosts: "mr:hosts",
  event: (id: string) => `mr:event:${id}`,
  eventCode: (c: string) => `mr:eventcode:${c.toUpperCase()}`,
  events: "mr:events",
  hostEvents: (h: string) => `mr:hostevents:${h}`,
  team: (id: string) => `mr:team:${id}`,
  eventTeams: (e: string) => `mr:eventteams:${e}`,
  teamName: (e: string, n: string) => `mr:teamname:${e}:${normName(n)}`,
  notes: (t: string) => `mr:notes:${t}`,
  verdict: (t: string) => `mr:verdict:${t}`,
  audio: (t: string) => `mr:audio:${t}`,
  eggs: (t: string) => `mr:eggs:${t}`,
  log: (e: string) => `mr:log:${e}`,
  payments: "mr:payments",
};

export const normName = (n: string) => n.trim().toLowerCase().replace(/\s+/g, " ");
const tidy = (s: string) => s.trim().replace(/\s+/g, " ");

/* ───────────── hosts ───────────── */

export async function createHost(input: { email: string; name: string; club: string; password: string }) {
  const id = randomUUID();
  const email = input.email.trim().toLowerCase();
  if (!(await kv.set(K.hostEmail(email), id, { nx: true }))) return { error: "An account with this email already exists. Sign in instead." } as const;
  const host: Host = {
    id,
    email,
    name: tidy(input.name),
    club: tidy(input.club),
    passwordHash: await bcrypt.hash(input.password, 10),
    createdAt: Date.now(),
  };
  await kv.set(K.host(id), host);
  await kv.sadd(K.hosts, id);
  return { host } as const;
}
export async function loginHost(email: string, password: string) {
  const id = await kv.get<string>(K.hostEmail(email));
  const host = id ? await getHost(id) : null;
  return host && (await bcrypt.compare(password, host.passwordHash)) ? host : null;
}
export const getHost = (id: string) => kv.get<Host>(K.host(id));
export async function listHosts() {
  const ids = await kv.smembers(K.hosts);
  return ((await kv.mget<Host>(ids.map(K.host))).filter(Boolean) as Host[]).sort((a, b) => b.createdAt - a.createdAt);
}
export async function setHostPassword(h: Host, password: string) {
  h.passwordHash = await bcrypt.hash(password, 10);
  await kv.set(K.host(h.id), h);
}
export const publicHost = ({ passwordHash: _p, ...h }: Host) => h;

/* ───────────── events ───────────── */

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I
async function newCode(eventId: string) {
  for (let i = 0; i < 20; i++) {
    const code = Array.from({ length: 6 }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join("");
    if (await kv.set(K.eventCode(code), eventId, { nx: true })) return code;
  }
  throw new Error("Could not allocate a join code");
}
export const newPin = () => String(randomInt(100000, 1000000));

export function validCaseIds(ids: unknown): string[] {
  if (!Array.isArray(ids)) return [];
  return [...new Set(ids.filter((x): x is string => typeof x === "string" && !!getCase(x)))].slice(0, CASES.length);
}

export async function createEvent(input: { hostId: string; name: string; date: string; plan: PlanId; caseIds: string[]; comp?: boolean }) {
  const id = randomUUID();
  const caseIds = input.caseIds.length ? input.caseIds : CASES.slice(0, INCLUDED_CASES).map((c) => c.id);
  const ev: GameEvent = {
    id,
    hostId: input.hostId,
    name: tidy(input.name),
    date: input.date,
    plan: input.plan,
    caseIds,
    code: await newCode(id),
    cohostPinHash: null,
    payment: {
      state: input.comp ? "comp" : "unpaid",
      amount: eventPrice(input.plan, caseIds.length),
      note: input.comp ? "Owner event" : "",
      at: input.comp ? Date.now() : null,
    },
    registrationOpen: true,
    assignment: "auto",
    revealedAt: null,
    createdAt: Date.now(),
  };
  await kv.set(K.event(id), ev);
  await kv.sadd(K.events, id);
  await kv.sadd(K.hostEvents(input.hostId), id);
  return ev;
}
export const getEvent = (id: string) => kv.get<GameEvent>(K.event(id));
export async function getEventByCode(code: string) {
  const id = await kv.get<string>(K.eventCode(code.trim()));
  return id ? getEvent(id) : null;
}
export async function saveEvent(ev: GameEvent) {
  ev.payment.amount = ev.payment.state === "unpaid" ? eventPrice(ev.plan, ev.caseIds.length) : ev.payment.amount;
  await kv.set(K.event(ev.id), ev);
}
async function eventsFrom(ids: string[]) {
  return ((await kv.mget<GameEvent>(ids.map(K.event))).filter(Boolean) as GameEvent[]).sort((a, b) => b.createdAt - a.createdAt);
}
export const listEvents = async () => eventsFrom(await kv.smembers(K.events));
export const listHostEvents = async (hostId: string) => eventsFrom(await kv.smembers(K.hostEvents(hostId)));

export async function deleteEvent(ev: GameEvent) {
  for (const t of await listTeams(ev.id)) await deleteTeam(t);
  await kv.srem(K.events, ev.id);
  await kv.srem(K.hostEvents(ev.hostId), ev.id);
  await kv.del(K.eventCode(ev.code));
  await kv.del(K.event(ev.id));
  await kv.del(K.log(ev.id));
  await kv.del(K.eventTeams(ev.id));
}

export const isLive = (ev: GameEvent) => ev.payment.state !== "unpaid";
export const teamCap = (ev: GameEvent) => PLANS[ev.plan].teams;

export async function setCohostPin(ev: GameEvent) {
  const pin = newPin();
  ev.cohostPinHash = await bcrypt.hash(pin, 8);
  await saveEvent(ev);
  return pin;
}
export async function checkCohostPin(ev: GameEvent, pin: string) {
  return !!ev.cohostPinHash && (await bcrypt.compare(pin, ev.cohostPinHash));
}

/** Hosts can change cases until the first chapter goes out to any team. */
export async function eventStarted(ev: GameEvent) {
  return (await listTeams(ev.id)).some((t) => t.unlocked > 0);
}

/* ───────────── teams ───────────── */

export async function listTeams(eventId: string) {
  const ids = await kv.smembers(K.eventTeams(eventId));
  return ((await kv.mget<Team>(ids.map(K.team))).filter(Boolean) as Team[]).sort((a, b) => a.createdAt - b.createdAt);
}
export const getTeam = (id: string) => kv.get<Team>(K.team(id));

async function pickCase(ev: GameEvent) {
  if (ev.assignment !== "auto" && ev.caseIds.includes(ev.assignment)) return ev.assignment;
  const counts = new Map(ev.caseIds.map((id) => [id, 0]));
  for (const t of await listTeams(ev.id)) if (counts.has(t.caseId)) counts.set(t.caseId, counts.get(t.caseId)! + 1);
  const min = Math.min(...counts.values());
  const least = ev.caseIds.filter((id) => counts.get(id) === min);
  return least[randomInt(least.length)];
}

export async function registerTeam(ev: GameEvent, input: { name: string; leader: string; members: string; password: string }) {
  if ((await kv.smembers(K.eventTeams(ev.id))).length >= teamCap(ev))
    return { error: `This event is full (${teamCap(ev)} teams). Ask your host.` } as const;
  const id = randomUUID();
  if (!(await kv.set(K.teamName(ev.id, input.name), id, { nx: true }))) return { error: "That team name is taken in this event." } as const;
  const team: Team = {
    id,
    eventId: ev.id,
    name: tidy(input.name),
    leader: tidy(input.leader),
    members: input.members.trim(),
    passwordHash: await bcrypt.hash(input.password, 10),
    caseId: await pickCase(ev),
    unlocked: 0,
    unlockedAt: Array(CHAPTERS).fill(null),
    createdAt: Date.now(),
  };
  await kv.set(K.team(id), team);
  await kv.sadd(K.eventTeams(ev.id), id);
  await log(ev.id, team.name, `registered — ${getCase(team.caseId)?.title}`);
  return { team } as const;
}
export async function loginTeam(eventId: string, name: string, password: string) {
  const id = await kv.get<string>(K.teamName(eventId, name));
  const team = id ? await getTeam(id) : null;
  return team && (await bcrypt.compare(password, team.passwordHash)) ? team : null;
}
export const saveTeam = (t: Team) => kv.set(K.team(t.id), t);

export async function setUnlocked(t: Team, n: number) {
  const target = Math.max(0, Math.min(CHAPTERS, n));
  const at = [...(t.unlockedAt ?? Array(CHAPTERS).fill(null))];
  for (let i = 0; i < CHAPTERS; i++) at[i] = i < target ? (at[i] ?? Date.now()) : null;
  t.unlocked = target;
  t.unlockedAt = at;
  await saveTeam(t);
}
export async function setTeamPassword(t: Team, pw: string) {
  t.passwordHash = await bcrypt.hash(pw, 10);
  await saveTeam(t);
}
export async function deleteTeam(t: Team) {
  await kv.srem(K.eventTeams(t.eventId), t.id);
  for (const k of [K.team(t.id), K.teamName(t.eventId, t.name), K.notes(t.id), K.verdict(t.id), K.audio(t.id), K.eggs(t.id)]) await kv.del(k);
}
export const publicTeam = ({ passwordHash: _p, ...t }: Team) => t;

/* ───────────── notes, verdicts, audio, eggs ───────────── */

export const getNotes = (t: string) => kv.hgetall(K.notes(t));
export const saveNote = (t: string, f: string, text: string) => kv.hset(K.notes(t), f, text);
export const getVerdict = (t: string) => kv.get<Verdict>(K.verdict(t));
export const getVerdicts = (ids: string[]) => kv.mget<Verdict>(ids.map(K.verdict));
export const saveVerdict = (t: string, v: Verdict) => kv.set(K.verdict(t), v);
export async function clearVerdict(t: string) {
  await kv.del(K.verdict(t));
  await kv.del(K.audio(t));
}
export const saveAudio = (t: string, a: Audio) => kv.set(K.audio(t), a);
export const getAudio = (t: string) => kv.get<Audio>(K.audio(t));
export const getEggs = async (t: string) => Number((await kv.get<number>(K.eggs(t))) ?? 0);
export const getEggsMany = async (ids: string[]) => (await kv.mget<number>(ids.map(K.eggs))).map((n) => Number(n ?? 0));
export const setEggs = (t: string, n: number) => kv.set(K.eggs(t), Math.max(0, Math.min(3, n)));

/* ───────────── activity log ───────────── */

export const log = (eventId: string, by: string, text: string) =>
  kv.lpush(K.log(eventId), { at: Date.now(), by, text } satisfies LogEntry, 150);
export const getLog = (eventId: string) => kv.lrange<LogEntry>(K.log(eventId), 60);

/* ───────────── payments ───────────── */

export type PaymentRecord = {
  at: number;
  eventId: string;
  eventName: string;
  hostId: string;
  amount: number;
  orderId: string;
  paymentId: string;
  via: "checkout" | "webhook";
  ok: boolean;
  note?: string;
};
export const getPayments = () => kv.lrange<PaymentRecord>(K.payments, 100);
export const recordPayment = (r: PaymentRecord) => kv.lpush(K.payments, r, 500);

/** Activates an event after a verified Razorpay payment. Safe to call twice (checkout + webhook). */
export async function markPaidByRazorpay(eventId: string, p: { orderId: string; paymentId: string; amountPaise: number; via: "checkout" | "webhook" }) {
  const ev = await getEvent(eventId);
  if (!ev) return { ok: false, reason: "event not found" } as const;
  if (ev.payment.state !== "unpaid") return { ok: true, already: true } as const;
  const base = { at: Date.now(), eventId, eventName: ev.name, hostId: ev.hostId, amount: p.amountPaise / 100, orderId: p.orderId, paymentId: p.paymentId, via: p.via };
  // Only the order created for the current plan and cases can activate the event.
  if (!ev.pendingOrder || ev.pendingOrder.id !== p.orderId || ev.pendingOrder.amount !== p.amountPaise) {
    await recordPayment({ ...base, ok: false, note: "Order or amount doesn't match the event's current price. Check in Razorpay and activate manually." });
    return { ok: false, reason: "order mismatch" } as const;
  }
  ev.payment = { state: "paid", amount: p.amountPaise / 100, note: "Razorpay", at: Date.now(), method: "razorpay", orderId: p.orderId, paymentId: p.paymentId };
  ev.pendingOrder = null;
  await kv.set(K.event(ev.id), ev);
  await recordPayment({ ...base, ok: true });
  await log(ev.id, "Razorpay", `payment of ₹${p.amountPaise / 100} received — event activated`);
  return { ok: true } as const;
}
