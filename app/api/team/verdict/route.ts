import { evidenceOptions, getCase } from "@/lib/cases";
import { CHAPTERS } from "@/lib/config";
import { getAudio, getVerdict, log, saveVerdict } from "@/lib/db";
import { body, fail, json, requireTeam, str } from "@/lib/http";

export async function POST(req: Request) {
  const r = await requireTeam();
  if (!r) return fail("Not signed in", 401);
  const { team, ev } = r;
  if (team.unlocked < CHAPTERS) return fail("The verdict opens once all five chapters are out.", 403);
  if (ev.revealedAt) return fail("The solution has already been revealed.", 403);
  if (await getVerdict(team.id)) return fail("Your verdict is already filed.", 409);
  const c = getCase(team.caseId)!;
  const b = await body(req);
  const suspect = str(b.suspect, 80);
  const motive = Number(b.motive);
  const options = evidenceOptions(c);
  const evidence = Array.isArray(b.evidence) ? [...new Set(b.evidence.filter((e): e is string => typeof e === "string" && options.includes(e)))] : [];
  if (!c.suspects.some((s) => s.name === suspect)) return fail("Tap the suspect you're accusing.");
  if (!Number.isInteger(motive) || motive < 0 || motive >= c.key.motives.length) return fail("Pick a motive.");
  if (evidence.length < 1) return fail("Pick at least one piece of evidence.");
  if (evidence.length > c.key.proving.length) return fail(`Pick at most ${c.key.proving.length} pieces of evidence.`);
  const hasAudio = !!(await getAudio(team.id));
  const story = str(b.story, 6000).trim();
  if (!hasAudio && story.length < 10) return fail("Tell HQ what happened: record a voice note or type a few lines.");
  await saveVerdict(team.id, { suspect, motive, evidence, story, hasAudio, submittedAt: Date.now() });
  await log(ev.id, team.name, `filed a verdict${hasAudio ? " with a voice note" : ""}`);
  return json({ ok: true });
}
