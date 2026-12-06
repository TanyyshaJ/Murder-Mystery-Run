import { getVerdict, saveAudio } from "@/lib/db";
import { body, fail, json, requireTeam, str } from "@/lib/http";

// ~90 seconds of compressed speech fits comfortably; keeps each stored note under 1 MB.
const MAX_B64 = 950_000;

export async function POST(req: Request) {
  const r = await requireTeam();
  if (!r) return fail("Not signed in", 401);
  if (await getVerdict(r.team.id)) return fail("Your verdict is already filed.", 409);
  const b = await body(req);
  const mime = str(b.mime, 60);
  const data = typeof b.data === "string" ? b.data : "";
  if (!/^audio\/[\w.+-]+(;.*)?$/.test(mime)) return fail("Unsupported audio format.");
  if (!data || data.length > MAX_B64 || !/^[A-Za-z0-9+/=]+$/.test(data)) return fail("Voice note is too long. Keep it under 90 seconds.");
  await saveAudio(r.team.id, { mime: mime.split(";")[0], data });
  return json({ ok: true });
}
