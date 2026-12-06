"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { TopBar } from "./Brand";
import { CasePicker, type CaseSummary } from "./CasePicker";
import { LogoutButton } from "./LogoutButton";
import { api } from "@/lib/client";
import { EXTRA_CASE_PRICE, INCLUDED_CASES, PLANS, eventPrice, rupees, type PlanId } from "@/lib/config";

type Ev = {
  id: string;
  name: string;
  date: string;
  plan: PlanId;
  caseIds: string[];
  code: string;
  hasCohostPin: boolean;
  payment: { state: "unpaid" | "paid" | "comp"; amount: number; note: string };
  revealedAt: number | null;
};
type Detail = { event: Ev; teams: number; started: boolean; payTo: { upi: string; whatsapp: string; razorpay: boolean } };

const today = () => new Date().toISOString().slice(0, 10);

/** Create an event (host or owner), or manage an existing one. */
export function EventSetup({ mode, id, cases, isOwner }: { mode: "create" | "owner" | "edit"; id?: string; cases: CaseSummary[]; isOwner?: boolean }) {
  const router = useRouter();
  const [d, setD] = useState<Detail | null>(null);
  const [name, setName] = useState("");
  const [date, setDate] = useState(today());
  const [plan, setPlan] = useState<PlanId>("small");
  const [caseIds, setCaseIds] = useState<string[]>([]);
  const [msg, setMsg] = useState<{ t: string; bad?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [pin, setPin] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");

  const load = useCallback(async () => {
    if (mode !== "edit") return;
    const j = await api<Detail>(`/api/host/events/${id}`);
    setD(j);
    setName(j.event.name);
    setDate(j.event.date);
    setPlan(j.event.plan);
    setCaseIds(j.event.caseIds);
  }, [mode, id]);
  useEffect(() => {
    setOrigin(location.origin);
    load().catch(() => router.replace("/host"));
  }, [load, router]);

  const paid = d ? d.event.payment.state !== "unpaid" : mode === "owner";
  const locked = mode === "edit" && ((paid && !isOwner) || !!d?.started);
  const price = eventPrice(plan, caseIds.length);
  const back = mode === "owner" || isOwner ? "/owner" : "/host";

  async function save() {
    setBusy(true);
    setMsg(null);
    try {
      if (mode === "create") {
        const j = await api<{ id: string }>("/api/host/events", { body: { name, date, plan, caseIds } });
        router.replace(`/host/events/${j.id}`);
        return;
      }
      if (mode === "owner") {
        const j = await api<{ id: string }>("/api/owner/action", { body: { type: "createEvent", name, date, plan, caseIds } });
        router.replace(`/host/events/${j.id}`);
        return;
      }
      await api(`/api/host/events/${id}`, { method: "PATCH", body: locked ? { name, date } : { name, date, plan, caseIds } });
      setMsg({ t: "Saved" });
      await load();
    } catch (e) {
      setMsg({ t: (e as Error).message, bad: true });
    }
    setBusy(false);
  }

  const shareLink = d ? `${origin}/e/${d.event.code}` : "";
  const shareText = d ? `Join our murder mystery run "${d.event.name}"! Team leads, register here: ${shareLink} (code ${d.event.code})` : "";

  if (mode === "edit" && !d) return <div className="label flex min-h-dvh items-center justify-center animate-flicker">Loading event…</div>;

  return (
    <div className="min-h-dvh pb-24">
      <TopBar sub={mode === "edit" ? "Manage event" : "New event"} home={back} right={<LogoutButton />} />
      <main className="mx-auto max-w-4xl space-y-6 px-4 pt-8">
        <Link href={back} className="label inline-flex min-h-10 items-center hover:text-cream">← All events</Link>

        {d && <PaymentPanel d={d} onPaid={load} />}

        {d && paid && (
          <section className="card grid gap-5 p-5 sm:grid-cols-2">
            <div>
              <p className="label">Join code</p>
              <p className="mt-1 font-display text-4xl font-extrabold tracking-[0.25em] text-tape">{d.event.code}</p>
              <p className="mt-2 break-all text-sm text-fog">{shareLink}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className="btn btn-ghost btn-sm" onClick={() => { navigator.clipboard?.writeText(shareText); setMsg({ t: "Invite copied" }); }}>Copy invite</button>
                <a className="btn btn-ghost btn-sm" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}>Share on WhatsApp</a>
                <Link href={`/hq/${d.event.id}`} className="btn btn-primary btn-sm">Open Game Master HQ</Link>
              </div>
            </div>
            <div>
              <p className="label">Co-host access</p>
              <p className="mt-1 text-sm text-fog">Give a co-host the join code and this PIN. They sign in at <span className="text-cream">/hq/login</span> with full Game Master controls but no billing access.</p>
              {pin ? (
                <p className="mt-3 font-display text-3xl font-extrabold tracking-[0.3em] text-cream">{pin}</p>
              ) : (
                <p className="mt-3 text-sm text-fog/70">{d.event.hasCohostPin ? "A PIN is set. Generate a new one to see it (the old one stops working)." : "No PIN yet."}</p>
              )}
              <button className="btn btn-ghost btn-sm mt-3" onClick={async () => setPin((await api<{ pin: string }>(`/api/host/events/${id}`, { method: "PATCH", body: { newPin: true } })).pin)}>
                {d.event.hasCohostPin ? "Generate new PIN" : "Create co-host PIN"}
              </button>
            </div>
          </section>
        )}

        <section className="card space-y-5 p-5">
          <h2 className="wordmark text-lg text-cream">{mode === "edit" ? "Event details" : "Create an event"}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="label mb-1.5 block !text-bone">Event name</span>
              <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Sunday Night Mystery Run" />
            </label>
            <label className="block">
              <span className="label mb-1.5 block !text-bone">Date</span>
              <input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
          </div>
          <div>
            <span className="label mb-2 block !text-bone">Size</span>
            <div className="grid gap-2 sm:grid-cols-2">
              {Object.values(PLANS).map((p) => (
                <button
                  type="button"
                  key={p.id}
                  disabled={locked}
                  onClick={() => setPlan(p.id)}
                  className={`rounded-lg border p-3 text-left disabled:opacity-60 ${plan === p.id ? "border-tape bg-tape/10" : "border-cream/15"}`}
                >
                  <span className="font-display font-extrabold uppercase italic text-cream">{p.label}</span>
                  <span className="ml-2 text-sm text-fog">up to {p.teams} teams · {mode === "owner" ? "free" : rupees(p.price)}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
              <span className="label !text-bone">Cases ({caseIds.length} picked)</span>
              <span className="text-xs text-fog">{INCLUDED_CASES} included · extra cases {rupees(EXTRA_CASE_PRICE)} each · teams are spread across your cases</span>
            </div>
            <CasePicker cases={cases} selected={caseIds} onChange={setCaseIds} disabled={locked} />
            {locked && <p className="mt-2 text-xs text-fog">{d?.started ? "Cases are locked once the first chapter is out." : "Plan and cases are locked after payment. Message us to change them."}</p>}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-cream/10 pt-4">
            <p className="text-sm text-fog">
              {mode === "owner" ? (
                <span className="text-tape">Owner event · free</span>
              ) : (
                <>Total <span className="font-display text-2xl font-extrabold text-tape">{rupees(price)}</span>{caseIds.length > INCLUDED_CASES && <> ({caseIds.length - INCLUDED_CASES} extra case{caseIds.length - INCLUDED_CASES > 1 ? "s" : ""})</>}</>
              )}
            </p>
            <button className="btn btn-primary" disabled={busy || name.trim().length < 3 || caseIds.length < 1} onClick={save}>
              {busy ? "Saving…" : mode === "edit" ? "Save changes" : mode === "owner" ? "Create free event" : "Create event"}
            </button>
          </div>
          {msg && <p className={`text-sm ${msg.bad ? "text-blood" : "text-tape"}`}>{msg.t}</p>}
        </section>

        {d && (d.event.payment.state === "unpaid" || isOwner) && (
          <DeleteEvent id={d.event.id} after={back} />
        )}
      </main>
    </div>
  );
}

type RzpResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
declare global {
  interface Window {
    Razorpay?: new (o: Record<string, unknown>) => { open: () => void; on: (e: string, cb: (r: { error?: { description?: string } }) => void) => void };
  }
}
function loadCheckout() {
  return new Promise<boolean>((res) => {
    if (window.Razorpay) return res(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => res(true);
    s.onerror = () => res(false);
    document.body.appendChild(s);
  });
}

function PaymentPanel({ d, onPaid }: { d: Detail; onPaid: () => Promise<void> }) {
  const e = d.event;
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; bad?: boolean } | null>(null);
  if (e.payment.state !== "unpaid") {
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#4a8c5c]/50 bg-[#4a8c5c]/15 p-4">
        <span className="pill pill-easy">Active</span>
        <p className="text-sm text-cream">{e.payment.state === "comp" ? "This event is complimentary." : `Paid ${rupees(e.payment.amount)}.`} Teams can register with the code below.</p>
      </div>
    );
  }

  async function pay() {
    setBusy(true);
    setMsg(null);
    try {
      if (!(await loadCheckout()) || !window.Razorpay) throw new Error("Couldn't load the payment window. Check your connection and try again.");
      const o = await api<{ key: string; orderId: string; amount: number; name: string; description: string; prefill: Record<string, string> }>(`/api/host/events/${e.id}/checkout`, { body: {} });
      const rzp = new window.Razorpay({
        key: o.key,
        order_id: o.orderId,
        amount: o.amount,
        currency: "INR",
        name: o.name,
        description: o.description,
        prefill: o.prefill,
        notes: { eventId: e.id, code: e.code },
        theme: { color: "#f2c230" },
        handler: async (r: RzpResponse) => {
          setMsg({ t: "Payment received. Activating your event…" });
          try {
            await api(`/api/host/events/${e.id}/verify`, { body: r });
            await onPaid();
          } catch (err) {
            setMsg({ t: (err as Error).message, bad: true });
          }
          setBusy(false);
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      rzp.on("payment.failed", (r) => setMsg({ t: r.error?.description || "Payment failed. No money was taken. Try again.", bad: true }));
      rzp.open();
    } catch (err) {
      setMsg({ t: (err as Error).message, bad: true });
      setBusy(false);
    }
  }

  const note = `${e.code} ${e.name}`.slice(0, 50);
  return (
    <section className="overflow-hidden rounded-xl border border-tape/50">
      <div className="tape h-2" />
      <div className="space-y-3 bg-tape/10 p-5">
        <p className="label !text-tape">Step 2 · Activate your event</p>
        <p className="text-cream">
          Pay <span className="font-display text-2xl font-extrabold text-tape">{rupees(e.payment.amount)}</span> to activate. Teams can register the moment it&apos;s paid.
        </p>
        {d.payTo.razorpay ? (
          <>
            <button className="btn btn-primary !min-h-14 px-8" disabled={busy} onClick={pay}>{busy ? "Waiting for payment…" : `Pay ${rupees(e.payment.amount)} now`}</button>
            <p className="text-xs text-fog">UPI, cards, netbanking and wallets via Razorpay. Your event activates automatically.</p>
          </>
        ) : d.payTo.upi ? (
          <ol className="list-decimal space-y-1 pl-5 text-sm text-fog">
            <li>Pay by UPI to <span className="font-mono text-cream">{d.payTo.upi}</span></li>
            <li>Put <span className="font-mono text-cream">{e.code}</span> in the payment note so we can match it.</li>
            <li>We activate your event within a few hours.</li>
          </ol>
        ) : (
          <p className="text-sm text-fog">Online payments are being set up. Message us to activate this event.</p>
        )}
        {msg && <p className={`text-sm ${msg.bad ? "text-blood" : "text-tape"}`}>{msg.t}</p>}
        <div className="flex flex-wrap gap-2">
          {!d.payTo.razorpay && d.payTo.upi && (
            <a className="btn btn-primary btn-sm" href={`upi://pay?pa=${encodeURIComponent(d.payTo.upi)}&am=${e.payment.amount}&cu=INR&tn=${encodeURIComponent(note)}`}>Pay with a UPI app</a>
          )}
          {d.payTo.whatsapp && (
            <a className="btn btn-ghost btn-sm" target="_blank" rel="noreferrer" href={`https://wa.me/${d.payTo.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi! Question about my event ${e.code} (${e.name}).`)}`}>Message us on WhatsApp</a>
          )}
        </div>
      </div>
    </section>
  );
}

function DeleteEvent({ id, after }: { id: string; after: string }) {
  const router = useRouter();
  const [armed, setArmed] = useState(false);
  return (
    <button
      className={`btn btn-sm ${armed ? "bg-blood text-cream" : "btn-ghost !text-blood"}`}
      onClick={async () => {
        if (!armed) return setArmed(true);
        await api(`/api/host/events/${id}`, { method: "DELETE" });
        router.replace(after);
      }}
    >
      {armed ? "Tap again to delete this event" : "Delete event"}
    </button>
  );
}
