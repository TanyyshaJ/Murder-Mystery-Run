import { setGM } from "@/lib/auth";
import { loginHost } from "@/lib/db";
import { body, fail, json, sleep, str } from "@/lib/http";

export async function POST(req: Request) {
  const b = await body(req);
  const host = await loginHost(str(b.email, 120), str(b.password, 100));
  if (!host) {
    await sleep(700);
    return fail("Email or password doesn't match.", 401);
  }
  await setGM({ role: "host", hostId: host.id });
  return json({ ok: true });
}
