import { saveNote } from "@/lib/db";
import { body, fail, json, requireTeam, str } from "@/lib/http";

const FIELDS = new Set(["general", "suspects", "pins", "c0", "c1", "c2", "c3", "c4"]);

export async function PUT(req: Request) {
  const r = await requireTeam();
  if (!r) return fail("Not signed in", 401);
  const b = await body(req);
  const field = str(b.field, 20);
  if (!FIELDS.has(field)) return fail("Unknown notes field");
  await saveNote(r.team.id, field, str(b.text, 20000));
  return json({ ok: true });
}
