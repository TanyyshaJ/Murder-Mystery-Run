import { setSession } from "@/lib/auth";
import { getSettings, registerTeam } from "@/lib/game";
import { fail, json, readBody, str } from "@/lib/http";

export async function POST(req: Request) {
  const b = await readBody(req);
  const name = str(b.name, 40).trim();
  const leader = str(b.leader, 60).trim();
  const members = str(b.members, 400).trim();
  const password = str(b.password, 100);
  if (!(await getSettings()).registrationOpen) return fail("Registrations are closed. Ask HQ for help.", 403);
  if (name.length < 2) return fail("Team name needs at least 2 characters.");
  if (!leader) return fail("Add the team leader's name.");
  if (password.length < 4) return fail("Pass key needs at least 4 characters.");
  const res = await registerTeam({ name, leader, members, password });
  if ("error" in res) return fail(res.error!, 409);
  await setSession({ role: "team", teamId: res.team.id });
  return json({ ok: true });
}
