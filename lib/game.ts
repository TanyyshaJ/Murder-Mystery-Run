import "server-only";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { kv } from "./kv";
import { CASES, CHAPTER_COUNT, getCase } from "./cases";

export type Team = {
  id: string;
  name: string;
  leader: string;
  members: string;
  passwordHash: string;
  caseId: string;
  unlocked: number; // chapters 1..unlocked are open
  unlockedAt: (number | null)[]; // timestamp per chapter index
  createdAt: number;
};

export type Verdict = {
  suspect: string;
  motive: string;
  explanation: string;
  submittedAt: number;
};

export type Settings = {
  registrationOpen: boolean;
  /** "auto" spreads teams evenly across all five cases; otherwise a case id every new team gets */
  assignment: "auto" | string;
};

export type LogEntry = { at: number; by: string; text: string };

const K = {
  teams: "teams",
  team: (id: string) => `team:${id}`,
  name: (n: string) => `teamname:${normName(n)}`,
  notes: (id: string) => `notes:${id}`,
  verdict: (id: string) => `verdict:${id}`,
  settings: "settings",
  log: "log",
};

export const normName = (n: string) => n.trim().toLowerCase().replace(/\s+/g, " ");

export async function getSettings(): Promise<Settings> {
  return (await kv.get<Settings>(K.settings)) ?? { registrationOpen: true, assignment: "auto" };
}
export async function saveSettings(s: Settings) {
  await kv.set(K.settings, s);
}

export async function log(by: string, text: string) {
  await kv.lpush(K.log, { at: Date.now(), by, text } satisfies LogEntry, 200);
}
export async function getLog(n = 60) {
  return kv.lrange<LogEntry>(K.log, n);
}

export async function getTeam(id: string) {
  return kv.get<Team>(K.team(id));
}

export async function listTeams(): Promise<Team[]> {
  const ids = await kv.smembers(K.teams);
  const teams = (await kv.mget<Team>(ids.map(K.team))).filter(Boolean) as Team[];
  return teams.sort((a, b) => a.createdAt - b.createdAt);
}

async function pickCase(): Promise<string> {
  const s = await getSettings();
  if (s.assignment !== "auto" && getCase(s.assignment)) return s.assignment;
  const teams = await listTeams();
  const counts = new Map(CASES.map((c) => [c.id, 0]));
  for (const t of teams) counts.set(t.caseId, (counts.get(t.caseId) ?? 0) + 1);
  const min = Math.min(...counts.values());
  const least = CASES.filter((c) => counts.get(c.id) === min);
  return least[Math.floor(Math.random() * least.length)].id;
}

export async function registerTeam(input: { name: string; leader: string; members: string; password: string }) {
  const name = input.name.trim().replace(/\s+/g, " ");
  const id = randomUUID();
  const claimed = await kv.set(K.name(name), id, { nx: true });
  if (!claimed) return { error: "That team name is already taken. Try another." } as const;
  const team: Team = {
    id,
    name,
    leader: input.leader.trim(),
    members: input.members.trim(),
    passwordHash: await bcrypt.hash(input.password, 10),
    caseId: await pickCase(),
    unlocked: 0,
    unlockedAt: Array(CHAPTER_COUNT).fill(null),
    createdAt: Date.now(),
  };
  await kv.set(K.team(id), team);
  await kv.sadd(K.teams, id);
  await log(team.name, `registered (case: ${getCase(team.caseId)?.title})`);
  return { team } as const;
}

export async function loginTeam(name: string, password: string) {
  const id = await kv.get<string>(K.name(name));
  if (!id) return null;
  const team = await getTeam(id);
  if (!team) return null;
  return (await bcrypt.compare(password, team.passwordHash)) ? team : null;
}

export async function saveTeam(team: Team) {
  await kv.set(K.team(team.id), team);
}

export async function setUnlocked(team: Team, n: number) {
  const target = Math.max(0, Math.min(CHAPTER_COUNT, n));
  const at = [...(team.unlockedAt ?? Array(CHAPTER_COUNT).fill(null))];
  for (let i = 0; i < CHAPTER_COUNT; i++) {
    if (i < target) at[i] = at[i] ?? Date.now();
    else at[i] = null;
  }
  team.unlocked = target;
  team.unlockedAt = at;
  await saveTeam(team);
  return team;
}

export async function deleteTeam(team: Team) {
  await kv.srem(K.teams, team.id);
  await kv.del(K.team(team.id));
  await kv.del(K.name(team.name));
  await kv.del(K.notes(team.id));
  await kv.del(K.verdict(team.id));
}

export async function resetTeamPassword(team: Team, password: string) {
  team.passwordHash = await bcrypt.hash(password, 10);
  await saveTeam(team);
}

export async function getNotes(id: string) {
  return kv.hgetall(K.notes(id));
}
export async function saveNote(id: string, field: string, text: string) {
  await kv.hset(K.notes(id), field, text);
}

export async function getVerdict(id: string) {
  return kv.get<Verdict>(K.verdict(id));
}
export async function getVerdicts(ids: string[]) {
  return kv.mget<Verdict>(ids.map(K.verdict));
}
export async function saveVerdict(id: string, v: Verdict) {
  await kv.set(K.verdict(id), v);
}
export async function clearVerdict(id: string) {
  await kv.del(K.verdict(id));
}

export function publicTeam(t: Team) {
  // never send the password hash anywhere
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash, ...rest } = t;
  return rest;
}
export type PublicTeam = ReturnType<typeof publicTeam>;
