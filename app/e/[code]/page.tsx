import Link from "next/link";
import { redirect } from "next/navigation";
import { getTeamSession } from "@/lib/auth";
import { getEventByCode, getHost, isLive } from "@/lib/db";
import { EventJoin } from "@/components/EventJoin";
import { fmtDate } from "@/lib/client";

export const dynamic = "force-dynamic";

export default async function EventPage({ params }: { params: Promise<{ code: string }> }) {
  const code = (await params).code.toUpperCase();
  const ev = await getEventByCode(code);
  if (!ev) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
        <span className="stamp text-blood">No match</span>
        <h1 className="wordmark mt-6 text-2xl text-cream">No event with code {code}</h1>
        <Link href="/join" className="btn btn-ghost mt-6">Try another code</Link>
      </main>
    );
  }
  const s = await getTeamSession();
  if (s?.eventId === ev.id) redirect("/play");
  const host = ev.hostId === "owner" ? null : await getHost(ev.hostId);
  return (
    <EventJoin
      code={code}
      name={ev.name}
      date={fmtDate(ev.date)}
      club={host?.club || ""}
      live={isLive(ev)}
      registrationOpen={ev.registrationOpen}
    />
  );
}
