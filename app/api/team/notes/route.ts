import { saveNote } from "@/lib/game";
import { fail, json, readBody, requireTeam, str } from "@/lib/http";

const FIELDS = new Set(["general", "suspects", "c0", "c1", "c2", "c3", "c4"]);

export async function PUT(req: Request) {
  const team = await requireTeam();
  if (!team) return fail("Not signed in", 401);
  const b = await readBody(req);
  const field = str(b.field, 20);
  if (!FIELDS.has(field)) return fail("Unknown notes field");
  await saveNote(team.id, field, str(b.text, 20000));
  return json({ ok: true, savedAt: Date.now() });
}
