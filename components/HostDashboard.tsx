"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { TopBar } from "./Brand";
import { LogoutButton } from "./LogoutButton";
import { api, fmtDate } from "@/lib/client";
import { rupees } from "@/lib/config";

type Ev = { id: string; name: string; date: string; code: string; plan: string; caseIds: string[]; teams: number; payment: { state: string; amount: number }; revealedAt: number | null };

export function HostDashboard() {
  const [data, setData] = useState<{ host: { name: string; club: string }; events: Ev[] } | null>(null);
  useEffect(() => {
    api<{ host: { name: string; club: string }; events: Ev[] }>("/api/host/events").then(setData).catch(() => (location.href = "/host/login"));
  }, []);
  return (
    <div className="min-h-dvh pb-20">
      <TopBar sub={data ? `Host · ${data.host.name}` : "Host"} home="/host" right={<LogoutButton />} />
      <main className="mx-auto max-w-4xl px-4 pt-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label">{data?.host.club || "Your events"}</p>
            <h1 className="wordmark mt-1 text-3xl text-cream">My events</h1>
          </div>
          <Link href="/host/new" className="btn btn-primary">+ New event</Link>
        </div>
        {!data ? (
          <p className="label mt-10 animate-flicker">Loading…</p>
        ) : data.events.length === 0 ? (
          <div className="card mt-8 p-10 text-center">
            <p className="wordmark text-xl text-cream">No events yet</p>
            <p className="mt-2 text-sm text-fog">Create your first event, pick your cases and share the code with your club.</p>
            <Link href="/host/new" className="btn btn-primary mt-6">Create an event</Link>
          </div>
        ) : (
          <ul className="mt-8 space-y-3">
            {data.events.map((e) => (
              <li key={e.id} className="card flex flex-wrap items-center gap-4 p-4">
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg font-extrabold uppercase italic leading-tight text-cream">{e.name}</p>
                  <p className="mt-0.5 text-sm text-fog">
                    {fmtDate(e.date)} · {e.caseIds.length} cases · {e.teams} teams · Code <span className="font-mono text-cream">{e.code}</span>
                  </p>
                </div>
                <Status e={e} />
                <div className="flex gap-2">
                  <Link href={`/host/events/${e.id}`} className="btn btn-ghost btn-sm">Manage</Link>
                  {e.payment.state !== "unpaid" && <Link href={`/hq/${e.id}`} className="btn btn-primary btn-sm">Open HQ</Link>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}

function Status({ e }: { e: Ev }) {
  if (e.revealedAt) return <span className="pill border border-cream/30 text-fog">Finished</span>;
  if (e.payment.state === "unpaid") return <span className="pill pill-medium">Awaiting payment · {rupees(e.payment.amount)}</span>;
  return <span className="pill pill-easy">Active</span>;
}
