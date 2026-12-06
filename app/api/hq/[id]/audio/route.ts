import { getAudio, getTeam } from "@/lib/db";
import { fail, requireGM } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const r = await requireGM((await params).id);
  if (!r) return fail("Not signed in", 401);
  const team = await getTeam(new URL(req.url).searchParams.get("team") || "");
  if (!team || team.eventId !== r.ev.id) return fail("Not found", 404);
  const a = await getAudio(team.id);
  if (!a) return fail("No voice note", 404);
  return new Response(Buffer.from(a.data, "base64"), {
    headers: { "Content-Type": a.mime, "Cache-Control": "private, no-store" },
  });
}
