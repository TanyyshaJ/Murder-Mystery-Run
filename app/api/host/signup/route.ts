import { setGM } from "@/lib/auth";
import { createHost } from "@/lib/db";
import { body, fail, json, str, validEmail } from "@/lib/http";

export async function POST(req: Request) {
  const b = await body(req);
  const email = str(b.email, 120).trim();
  const name = str(b.name, 60).trim();
  const club = str(b.club, 80).trim();
  const password = str(b.password, 100);
  if (!validEmail(email)) return fail("Enter a valid email address.");
  if (!name) return fail("Add your name.");
  if (password.length < 8) return fail("Password needs at least 8 characters.");
  const res = await createHost({ email, name, club, password });
  if ("error" in res) return fail(res.error!, 409);
  await setGM({ role: "host", hostId: res.host.id });
  return json({ ok: true });
}
