import { CHAPTER_COUNT, getCase } from "@/lib/cases";
import {
  clearVerdict,
  deleteTeam,
  getSettings,
  getTeam,
  listTeams,
  log,
  resetTeamPassword,
  saveSettings,
  saveTeam,
  setUnlocked,
} from "@/lib/game";
import { fail, json, readBody, requireAdmin, str } from "@/lib/http";

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return fail("Not signed in", 401);
  const by = `HQ-${admin.admin}`;
  const b = await readBody(req);
  const type = str(b.type, 30);

  if (type === "unlockAll" || type === "setAll") {
    const n = Math.max(0, Math.min(CHAPTER_COUNT, Number(b.n) || 0));
    const teams = await listTeams();
    for (const t of teams) {
      if (type === "setAll" || t.unlocked < n) await setUnlocked(t, n);
    }
    await log(by, type === "setAll" ? `set every team to chapter ${n}` : `released chapter ${n} to all teams`);
    return json({ ok: true });
  }

  if (type === "settings") {
    const s = await getSettings();
    if (typeof b.registrationOpen === "boolean") s.registrationOpen = b.registrationOpen;
    const a = str(b.assignment, 30);
    if (a === "auto" || getCase(a)) s.assignment = a;
    await saveSettings(s);
    await log(by, `updated settings (registration ${s.registrationOpen ? "open" : "closed"}, cases: ${s.assignment})`);
    return json({ ok: true });
  }

  const team = await getTeam(str(b.teamId, 60));
  if (!team) return fail("Team not found", 404);

  switch (type) {
    case "unlock": {
      const n = Number(b.n);
      if (!Number.isFinite(n)) return fail("Bad chapter");
      const before = team.unlocked;
      await setUnlocked(team, n);
      await log(by, team.unlocked > before ? `released chapter ${team.unlocked} to ${team.name}` : `locked ${team.name} back to chapter ${team.unlocked}`);
      return json({ ok: true });
    }
    case "setCase": {
      const c = getCase(str(b.caseId, 30));
      if (!c) return fail("Unknown case");
      team.caseId = c.id;
      await saveTeam(team);
      await log(by, `moved ${team.name} to “${c.title}”`);
      return json({ ok: true });
    }
    case "resetPassword": {
      const p = str(b.password, 100);
      if (p.length < 4) return fail("Pass key needs at least 4 characters.");
      await resetTeamPassword(team, p);
      await log(by, `reset the pass key for ${team.name}`);
      return json({ ok: true });
    }
    case "clearVerdict":
      await clearVerdict(team.id);
      await log(by, `reopened the verdict for ${team.name}`);
      return json({ ok: true });
    case "delete":
      await deleteTeam(team);
      await log(by, `deleted team ${team.name}`);
      return json({ ok: true });
  }
  return fail("Unknown action");
}
