"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { TopBar } from "./Brand";
import { LogoutButton } from "./LogoutButton";
import { api, fmtDate } from "@/lib/client";
import { rupees } from "@/lib/config";

type Host = { id: string; email: string; name: string; club: string; createdAt: number };
type Ev = { id: string; hostId: string; name: string; date: string; code: string; plan: string; caseIds: string[]; teams: number; payment: { state: "unpaid" | "paid" | "comp"; amount: number; note: string }; revealedAt: number | null };
type Payment = { at: number; eventId: string; eventName: string; hostId: string; amount: number; orderId: string; paymentId: string; via: string; ok: boolean; note?: string };
type State = { hosts: Host[]; events: Ev[]; revenue: number; payments: Payment[]; health: { storage: string; production: boolean; paymentDetails: boolean; razorpay: boolean; webhook: boolean } };

export function OwnerConsole() {
  const [s, setS] = useState<State | null>(null);
  const [msg, setMsg] = useState("");
  const [filter, setFilter] = useState<"all" | "unpaid">("unpaid");
  const load = useCallback(async () => setS(await api<State>("/api/owner/state")), []);
  useEffect(() => {
    load();
  }, [load]);
  const act = async (body: Record<string, unknown>, ok: string) => {
    try {
      await api("/api/owner/action", { body });
      setMsg(ok);
      await load();
    } catch (e) {
      setMsg((e as Error).message);
    }
  };
  if (!s) return <div className="label flex min-h-dvh items-center justify-center animate-flicker">Loading…</div>;
  const hostName = (id: string) => (id === "owner" ? "You (owner)" : s.hosts.find((h) => h.id === id)?.name ?? "Unknown host");
  const events = s.events.filter((e) => filter === "all" || e.payment.state === "unpaid");

  return (
    <div className="min-h-dvh pb-24">
      <TopBar sub="Owner console" home="/owner" right={<LogoutButton />} />
      <main className="mx-auto max-w-6xl space-y-6 px-4 pt-6">
        {s.health.production && s.health.storage !== "redis" && <p className="rounded-lg border border-blood bg-blood-deep/60 p-3 text-sm">No database connected. Nothing will be saved.</p>}
        {!s.health.razorpay && <p className="rounded-lg border border-tape/50 bg-tape/10 p-3 text-sm">Razorpay isn&apos;t connected, so hosts are told to pay you by UPI and you activate events by hand. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Vercel to switch on automatic payments.</p>}
        {s.health.razorpay && !s.health.webhook && <p className="rounded-lg border border-tape/50 bg-tape/10 p-3 text-sm">Razorpay is on. Add the webhook (RAZORPAY_WEBHOOK_SECRET) too, so events still activate if a host closes the tab mid-payment.</p>}
        <section className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="wordmark text-3xl text-cream">Owner console</h1>
          <div className="grid grid-cols-4 gap-2 text-center">
            {[
              [s.hosts.length, "Hosts"],
              [s.events.length, "Events"],
              [s.events.filter((e) => e.payment.state === "unpaid").length, "Awaiting pay"],
              [rupees(s.revenue), "Revenue"],
            ].map(([n, l]) => (
              <div key={String(l)} className="card px-3 py-2">
                <p className="wordmark text-xl text-cream">{n}</p>
                <p className="label !text-[0.55rem]">{l}</p>
              </div>
            ))}
          </div>
        </section>
        <Link href="/host/new" className="btn btn-primary">+ Create a free event for yourself</Link>
        {msg && <p className="text-sm text-tape">{msg}</p>}

        <section>
          <div className="mb-3 flex items-center gap-2">
            <h2 className="wordmark mr-auto text-xl text-cream">Events</h2>
            {(["unpaid", "all"] as const).map((f) => (
              <button key={f} onClick={() => setFilter(f)} className={`btn btn-sm ${filter === f ? "btn-primary" : "btn-ghost"}`}>{f === "unpaid" ? "Awaiting payment" : "All"}</button>
            ))}
          </div>
          <ul className="space-y-3">
            {events.length === 0 && <li className="card p-6 text-center text-sm text-fog">Nothing here.</li>}
            {events.map((e) => (
              <li key={e.id} className="card flex flex-wrap items-center gap-4 p-4">
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg font-extrabold uppercase italic text-cream">{e.name}</p>
                  <p className="text-sm text-fog">{hostName(e.hostId)} · {fmtDate(e.date)} · {e.plan} · {e.caseIds.length} cases · {e.teams} teams · <span className="font-mono text-cream">{e.code}</span></p>
                </div>
                <span className={`pill ${e.payment.state === "unpaid" ? "pill-medium" : "pill-easy"}`}>{e.payment.state === "unpaid" ? `Unpaid · ${rupees(e.payment.amount)}` : e.payment.state === "comp" ? "Comp" : `Paid ${rupees(e.payment.amount)}`}</span>
                <div className="flex flex-wrap gap-2">
                  {e.payment.state === "unpaid" ? (
                    <>
                      <button className="btn btn-primary btn-sm" onClick={() => act({ type: "setPayment", eventId: e.id, state: "paid" }, `${e.name} marked paid`)}>Mark paid</button>
                      <button className="btn btn-ghost btn-sm" onClick={() => act({ type: "setPayment", eventId: e.id, state: "comp" }, `${e.name} made free`)}>Make free</button>
                    </>
                  ) : (
                    <button className="btn btn-ghost btn-sm" onClick={() => act({ type: "setPayment", eventId: e.id, state: "unpaid" }, `${e.name} set to unpaid`)}>Undo</button>
                  )}
                  <Link className="btn btn-ghost btn-sm" href={`/host/events/${e.id}`}>Manage</Link>
                  <Link className="btn btn-ghost btn-sm" href={`/hq/${e.id}`}>HQ</Link>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="wordmark mb-3 text-xl text-cream">Payments</h2>
          <div className="card overflow-x-auto">
            {s.payments.length === 0 ? (
              <p className="p-4 text-sm text-fog">No online payments yet.</p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="label !text-[0.6rem]">
                  <tr><th className="p-3">When</th><th className="p-3">Event</th><th className="p-3">Host</th><th className="p-3">Amount</th><th className="p-3">Razorpay ID</th><th className="p-3">Status</th></tr>
                </thead>
                <tbody className="divide-y divide-cream/10 text-bone">
                  {s.payments.map((p) => (
                    <tr key={p.paymentId + p.at}>
                      <td className="p-3 whitespace-nowrap">{new Date(p.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                      <td className="p-3">{p.eventName}</td>
                      <td className="p-3">{hostName(p.hostId)}</td>
                      <td className="p-3 font-display font-extrabold text-tape">{rupees(p.amount)}</td>
                      <td className="p-3 font-mono text-xs">{p.paymentId}</td>
                      <td className="p-3">{p.ok ? <span className="pill pill-easy">Activated</span> : <span className="pill pill-hard" title={p.note}>Check · {p.note}</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        <section>
          <h2 className="wordmark mb-3 text-xl text-cream">Hosts</h2>
          <div className="card divide-y divide-cream/10">
            {s.hosts.length === 0 && <p className="p-4 text-sm text-fog">No hosts yet.</p>}
            {s.hosts.map((h) => <HostRow key={h.id} h={h} events={s.events.filter((e) => e.hostId === h.id).length} onReset={(pw) => act({ type: "resetHostPassword", hostId: h.id, password: pw }, `Password reset for ${h.email}`)} />)}
          </div>
        </section>
      </main>
    </div>
  );
}

function HostRow({ h, events, onReset }: { h: Host; events: number; onReset: (pw: string) => void }) {
  const [pw, setPw] = useState("");
  return (
    <div className="flex flex-wrap items-center gap-3 p-4">
      <div className="min-w-0 flex-1">
        <p className="text-cream">{h.name} {h.club && <span className="text-fog">· {h.club}</span>}</p>
        <p className="text-sm text-fog">{h.email} · {events} events</p>
      </div>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); onReset(pw); setPw(""); }}>
        <input className="field !min-h-9 !w-44 !py-1 text-sm" placeholder="New password" value={pw} onChange={(e) => setPw(e.target.value)} />
        <button className="btn btn-ghost btn-sm" disabled={pw.length < 8}>Reset</button>
      </form>
    </div>
  );
}
