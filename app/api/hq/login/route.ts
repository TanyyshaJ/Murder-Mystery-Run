import { setGM } from "@/lib/auth";
import { checkCohostPin, getEventByCode } from "@/lib/db";
import { body, fail, json, sleep, str } from "@/lib/http";

export async function POST(req: Request) {
  const b = await body(req);
  const ev = await getEventByCode(str(b.code, 10));
  if (!ev || !(await checkCohostPin(ev, str(b.pin, 10)))) {
    await sleep(800);
    return fail("Event code or co-host PIN doesn't match.", 401);
  }
  await setGM({ role: "cohost", eventId: ev.id });
  return json({ id: ev.id });
}
