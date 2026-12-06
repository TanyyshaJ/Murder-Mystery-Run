import { setTeam } from "@/lib/auth";
import { getEventByCode, loginTeam } from "@/lib/db";
import { body, fail, json, sleep, str } from "@/lib/http";

export async function POST(req: Request) {
  const b = await body(req);
  const ev = await getEventByCode(str(b.code, 10));
  const team = ev ? await loginTeam(ev.id, str(b.name, 40), str(b.password, 100)) : null;
  if (!ev || !team) {
    await sleep(600);
    return fail("Team name or pass key doesn't match this event.", 401);
  }
  await setTeam({ role: "team", teamId: team.id, eventId: ev.id });
  return json({ ok: true });
}
