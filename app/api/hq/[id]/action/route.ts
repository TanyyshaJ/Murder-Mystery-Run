import { CHAPTERS } from "@/lib/config";
import { clearVerdict, deleteTeam, getTeam, listTeams, log, saveEvent, saveTeam, setEggs, setTeamPassword, setUnlocked } from "@/lib/db";
import { actorName, body, fail, json, requireGM, str } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  const r = await requireGM((await params).id);
  if (!r) return fail("Not signed in", 401);
  const { ev, gm } = r;
  const by = await actorName(gm);
  const b = await body(req);
  const type = str(b.type, 30);

  if (ev.payment.state === "unpaid" && type !== "settings")
    return fail("This event isn't active yet. Finish payment from the event page first.", 402);

  if (type === "unlockAll" || type === "setAll") {
    const n = Math.max(0, Math.min(CHAPTERS, Number(b.n) || 0));
    for (const t of await listTeams(ev.id)) if (type === "setAll" || t.unlocked < n) await setUnlocked(t, n);
    await log(ev.id, by, type === "setAll" ? `set every team to chapter ${n}` : `released chapter ${n} to every team`);
    return json({ ok: true });
  }
  if (type === "settings") {
    if (typeof b.registrationOpen === "boolean") ev.registrationOpen = b.registrationOpen;
    const a = str(b.assignment, 40);
    if (a === "auto" || ev.caseIds.includes(a)) ev.assignment = a;
    await saveEvent(ev);
    return json({ ok: true });
  }
  if (type === "reveal" || type === "unreveal") {
    ev.revealedAt = type === "reveal" ? Date.now() : null;
    await saveEvent(ev);
    await log(ev.id, by, type === "reveal" ? "revealed the solutions to every team" : "hid the reveal again");
    return json({ ok: true });
  }

  const team = await getTeam(str(b.teamId, 60));
  if (!team || team.eventId !== ev.id) return fail("Team not found", 404);
  switch (type) {
    case "unlock": {
      const n = Number(b.n);
      if (!Number.isFinite(n)) return fail("Bad chapter");
      const before = team.unlocked;
      await setUnlocked(team, n);
      await log(ev.id, by, team.unlocked > before ? `released chapter ${team.unlocked} to ${team.name}` : `locked ${team.name} back to chapter ${team.unlocked}`);
      return json({ ok: true });
    }
    case "setCase":
      if (!ev.caseIds.includes(str(b.caseId, 40))) return fail("That case isn't in this event.");
      team.caseId = str(b.caseId, 40);
      await saveTeam(team);
      await log(ev.id, by, `changed ${team.name}'s case`);
      return json({ ok: true });
    case "eggs":
      await setEggs(team.id, Number(b.n) || 0);
      return json({ ok: true });
    case "resetPassword": {
      const pw = str(b.password, 100);
      if (pw.length < 4) return fail("Pass key needs at least 4 characters.");
      await setTeamPassword(team, pw);
      await log(ev.id, by, `reset ${team.name}'s pass key`);
      return json({ ok: true });
    }
    case "clearVerdict":
      await clearVerdict(team.id);
      await log(ev.id, by, `reopened ${team.name}'s verdict`);
      return json({ ok: true });
    case "delete":
      await deleteTeam(team);
      await log(ev.id, by, `removed team ${team.name}`);
      return json({ ok: true });
  }
  return fail("Unknown action");
}
