import { getCase } from "@/lib/cases";
import { getNotes, getVerdict, publicTeam } from "@/lib/game";
import { fail, json, requireTeam } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  const team = await requireTeam();
  if (!team) return fail("Not signed in", 401);
  const c = getCase(team.caseId);
  if (!c) return fail("No case assigned yet", 404);
  const [notes, verdict] = await Promise.all([getNotes(team.id), getVerdict(team.id)]);
  return json({
    team: publicTeam(team),
    case: {
      id: c.id,
      number: c.number,
      title: c.title,
      setting: c.setting,
      victim: c.victim,
      teaser: c.teaser,
      // suspects are named in the briefing, so only reveal them once chapter 1 is out
      suspects: team.unlocked >= 1 ? c.suspects : [],
      // Locked chapters never leave the server: only titles of opened ones and bodies of opened ones.
      chapters: c.chapters.map((ch, i) =>
        i < team.unlocked
          ? { index: i, open: true, title: ch.title, kicker: ch.kicker, body: ch.body, at: team.unlockedAt?.[i] ?? null }
          : { index: i, open: false, kicker: i === 0 ? "Case file" : `Envelope ${i}` },
      ),
    },
    notes,
    verdict,
  });
}
