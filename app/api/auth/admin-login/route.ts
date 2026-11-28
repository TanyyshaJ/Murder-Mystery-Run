import { checkAdminPassword, setSession } from "@/lib/auth";
import { log } from "@/lib/game";
import { fail, json, readBody, sleep, str } from "@/lib/http";

export async function POST(req: Request) {
  const b = await readBody(req);
  const admin = checkAdminPassword(str(b.password, 200));
  if (!admin) {
    await sleep(800);
    return fail("Access denied.", 401);
  }
  await setSession({ role: "admin", admin });
  await log(`HQ-${admin}`, "signed in");
  return json({ ok: true });
}
