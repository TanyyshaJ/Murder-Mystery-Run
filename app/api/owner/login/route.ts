import { isOwnerPassword, setGM } from "@/lib/auth";
import { body, fail, json, sleep, str } from "@/lib/http";

export async function POST(req: Request) {
  const b = await body(req);
  if (!isOwnerPassword(str(b.password, 200))) {
    await sleep(900);
    return fail("Access denied.", 401);
  }
  await setGM({ role: "owner" });
  return json({ ok: true });
}
