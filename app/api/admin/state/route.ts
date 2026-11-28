import { adminsConfigured } from "@/lib/auth";
import { CASE_SUMMARIES } from "@/lib/cases";
import { getLog, getNotes, getSettings, getVerdicts, listTeams, publicTeam } from "@/lib/game";
import { fail, json, requireAdmin } from "@/lib/http";
import { usingRedis } from "@/lib/kv";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return fail("Not signed in", 401);
  const teamId = new URL(req.url).searchParams.get("notes");
  if (teamId) return json({ notes: await getNotes(teamId) });

  const teams = await listTeams();
  const [verdicts, settings, log] = await Promise.all([getVerdicts(teams.map((t) => t.id)), getSettings(), getLog()]);
  return json({
    me: admin.admin,
    teams: teams.map((t, i) => ({ ...publicTeam(t), verdict: verdicts[i] })),
    settings,
    log,
    cases: CASE_SUMMARIES,
    health: {
      storage: usingRedis ? "redis" : "local",
      admins: adminsConfigured(),
      production: process.env.NODE_ENV === "production",
    },
  });
}
