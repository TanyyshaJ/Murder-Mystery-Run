import { CHAPTER_COUNT, getCase } from "@/lib/cases";
import { getVerdict, log, saveVerdict } from "@/lib/game";
import { fail, json, readBody, requireTeam, str } from "@/lib/http";

export async function POST(req: Request) {
  const team = await requireTeam();
  if (!team) return fail("Not signed in", 401);
  if (team.unlocked < CHAPTER_COUNT) return fail("The final verdict opens once all five chapters are released.", 403);
  if (await getVerdict(team.id)) return fail("Your verdict is already filed with HQ.", 409);
  const b = await readBody(req);
  const suspect = str(b.suspect, 80);
  const c = getCase(team.caseId);
  if (!c?.suspects.includes(suspect)) return fail("Pick one of the suspects.");
  const motive = str(b.motive, 2000).trim();
  const explanation = str(b.explanation, 8000).trim();
  if (motive.length < 5 || explanation.length < 20) return fail("Give HQ a motive and a full explanation — naming a suspect alone is not enough.");
  await saveVerdict(team.id, { suspect, motive, explanation, submittedAt: Date.now() });
  await log(team.name, `filed verdict: ${suspect}`);
  return json({ ok: true });
}
