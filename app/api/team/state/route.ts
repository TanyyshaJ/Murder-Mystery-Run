import { evidenceOptions, getCase } from "@/lib/cases";
import { CHAPTERS } from "@/lib/config";
import { getEggs, getEggsMany, getNotes, getVerdict, getVerdicts, listTeams, publicTeam } from "@/lib/db";
import { fail, json, requireTeam } from "@/lib/http";
import { score } from "@/lib/scoring";

export const dynamic = "force-dynamic";

export async function GET() {
  const r = await requireTeam();
  if (!r) return fail("Not signed in", 401);
  const { team, ev } = r;
  const c = getCase(team.caseId);
  if (!c) return fail("No case assigned", 404);
  const [notes, verdict] = await Promise.all([getNotes(team.id), getVerdict(team.id)]);
  const open = team.unlocked;

  let reveal = null;
  if (ev.revealedAt) {
    const all = await listTeams(ev.id);
    const [vs, eggs] = await Promise.all([getVerdicts(all.map((t) => t.id)), getEggsMany(all.map((t) => t.id))]);
    reveal = {
      killer: c.key.killer,
      motive: c.key.motives[c.key.correctMotive],
      whatHappened: c.key.whatHappened,
      proving: c.key.proving,
      eggs: c.key.eggs,
      mine: score(c, verdict, await getEggs(team.id)),
      leaderboard: all
        .map((t, i) => ({ name: t.name, me: t.id === team.id, total: score(getCase(t.caseId), vs[i], eggs[i]).total, at: vs[i]?.submittedAt ?? Infinity }))
        .sort((a, b) => b.total - a.total || a.at - b.at)
        .map(({ at: _a, ...x }) => x),
    };
  }

  return json({
    team: publicTeam(team),
    event: { name: ev.name, date: ev.date, revealed: !!ev.revealedAt },
    case: {
      number: c.number,
      title: c.title,
      difficulty: c.difficulty,
      when: c.when,
      setting: c.setting,
      teaser: c.teaser,
      suspects: open >= 1 ? c.suspects : [],
      // Sealed chapters never leave the server.
      chapters: c.chapters.map((ch, i) =>
        i < open
          ? { index: i, open: true, title: ch.title, kicker: ch.kicker, whatsNew: ch.whatsNew, body: ch.body, at: team.unlockedAt?.[i] ?? null }
          : { index: i, open: false, kicker: ch.kicker },
      ),
    },
    verdictForm:
      open >= CHAPTERS
        ? { motives: c.key.motives, evidence: evidenceOptions(c), evidenceLimit: c.key.proving.length }
        : null,
    notes,
    verdict,
    reveal,
  });
}
