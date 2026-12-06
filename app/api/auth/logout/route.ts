import { clear } from "@/lib/auth";
import { body, json } from "@/lib/http";

export async function POST(req: Request) {
  const b = await body(req);
  await clear(b.which === "team" ? "team" : "gm");
  return json({ ok: true });
}
