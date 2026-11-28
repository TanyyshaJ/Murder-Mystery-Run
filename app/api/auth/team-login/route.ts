import { setSession } from "@/lib/auth";
import { loginTeam } from "@/lib/game";
import { fail, json, readBody, sleep, str } from "@/lib/http";

export async function POST(req: Request) {
  const b = await readBody(req);
  const team = await loginTeam(str(b.name, 40), str(b.password, 100));
  if (!team) {
    await sleep(600);
    return fail("Team name or pass key doesn't match our records.", 401);
  }
  await setSession({ role: "team", teamId: team.id });
  return json({ ok: true });
}
