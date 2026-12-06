import { getCase } from "@/lib/cases";
import { PLANS } from "@/lib/config";
import { getEggsMany, getLog, getNotes, getVerdicts, listTeams, publicTeam } from "@/lib/db";
import { fail, json, requireGM } from "@/lib/http";
import { score } from "@/lib/scoring";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const r = await requireGM((await params).id);
  if (!r) return fail("Not signed in", 401);
  const { ev, gm } = r;
  const notesFor = new URL(req.url).searchParams.get("notes");
  if (notesFor) {
    const t = (await listTeams(ev.id)).find((x) => x.id === notesFor);
    return t ? json({ notes: await getNotes(t.id) }) : fail("Team not found", 404);
  }
  const teams = await listTeams(ev.id);
  const [verdicts, eggs, log] = await Promise.all([getVerdicts(teams.map((t) => t.id)), getEggsMany(teams.map((t) => t.id)), getLog(ev.id)]);
  const { cohostPinHash: _c, ...event } = ev;
  return json({
    role: gm.role,
    event: { ...event, live: ev.payment.state !== "unpaid", teamCap: PLANS[ev.plan].teams },
    // Game masters get the full answer keys for the cases in their event.
    cases: ev.caseIds.map((id) => {
      const c = getCase(id)!;
      return { id: c.id, number: c.number, title: c.title, difficulty: c.difficulty, era: c.era, chapters: c.chapters.map((ch) => ch.title), key: c.key };
    }),
    teams: teams.map((t, i) => ({
      ...publicTeam(t),
      verdict: verdicts[i],
      eggs: eggs[i],
      score: score(getCase(t.caseId), verdicts[i], eggs[i]),
    })),
    log,
  });
}
