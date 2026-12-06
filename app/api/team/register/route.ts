import { setTeam } from "@/lib/auth";
import { getEventByCode, isLive, registerTeam } from "@/lib/db";
import { body, fail, json, str } from "@/lib/http";

export async function POST(req: Request) {
  const b = await body(req);
  const ev = await getEventByCode(str(b.code, 10));
  if (!ev) return fail("No event with that code.", 404);
  if (!isLive(ev)) return fail("This event isn't open yet. Check with your host.", 403);
  if (!ev.registrationOpen) return fail("Registrations are closed for this event.", 403);
  const name = str(b.name, 40).trim();
  const leader = str(b.leader, 60).trim();
  const password = str(b.password, 100);
  if (name.length < 2) return fail("Team name needs at least 2 characters.");
  if (!leader) return fail("Add the team leader's name.");
  if (password.length < 4) return fail("Pass key needs at least 4 characters.");
  const res = await registerTeam(ev, { name, leader, members: str(b.members, 400), password });
  if ("error" in res) return fail(res.error!, 409);
  await setTeam({ role: "team", teamId: res.team.id, eventId: ev.id });
  return json({ ok: true });
}
