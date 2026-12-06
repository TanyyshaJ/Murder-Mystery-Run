import { getEventByCode, getHost, isLive } from "@/lib/db";
import { fail, json } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ code: string }> }) {
  const ev = await getEventByCode((await params).code);
  if (!ev) return fail("No event with that code.", 404);
  const host = ev.hostId === "owner" ? null : await getHost(ev.hostId);
  return json({
    name: ev.name,
    date: ev.date,
    club: host?.club || "",
    live: isLive(ev),
    registrationOpen: ev.registrationOpen,
  });
}
