"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogoMark } from "./Brand";

export function EventJoin(p: { code: string; name: string; date: string; club: string; live: boolean; registrationOpen: boolean }) {
  const router = useRouter();
  const [tab, setTab] = useState<"register" | "login">(p.live && p.registrationOpen ? "register" : "login");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (tab === "register" && data.password !== data.confirm) return setErr("The pass keys don't match.");
    setBusy(true);
    const res = await fetch(`/api/team/${tab}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...data, code: p.code }) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErr(j.error || "Something went wrong.");
      setBusy(false);
      return;
    }
    router.replace("/play");
    router.refresh();
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-5 py-10">
      <div className="w-full max-w-md animate-rise">
        <div className="text-center">
          <LogoMark size={56} className="mx-auto" />
          <p className="label mt-5">{p.club ? `${p.club} presents` : "You're invited to"}</p>
          <h1 className="wordmark mt-2 text-3xl leading-tight text-cream">{p.name}</h1>
          <p className="mt-1 text-sm text-fog">{p.date} · Code {p.code}</p>
        </div>

        {!p.live ? (
          <div className="card mt-8 p-6 text-center text-sm text-fog">
            This event isn&apos;t open yet. Your host is still setting it up. Check back soon.
          </div>
        ) : (
          <div className="card mt-8 p-6">
            <div className="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-ink/70 p-1">
              {(["register", "login"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => { setTab(t); setErr(""); }}
                  className={`min-h-11 rounded-md font-display text-sm font-extrabold uppercase italic tracking-wider ${tab === t ? "bg-tape text-black" : "text-fog"}`}
                >
                  {t === "register" ? "Register team" : "Team sign in"}
                </button>
              ))}
            </div>
            {tab === "register" && !p.registrationOpen ? (
              <p className="py-6 text-center text-sm text-fog">Registrations are closed. Already registered? Use Team sign in.</p>
            ) : (
              <form onSubmit={submit} className="space-y-4" key={tab}>
                <Input name="name" label="Team name" placeholder="e.g. The Night Striders" />
                {tab === "register" && <Input name="leader" label="Team leader" placeholder="Full name" />}
                {tab === "register" && (
                  <label className="block">
                    <span className="label mb-1.5 block !text-bone">Team members <span className="normal-case tracking-normal text-fog/60">(optional)</span></span>
                    <textarea name="members" rows={2} className="field !min-h-20" placeholder="Who's running with you" />
                  </label>
                )}
                <Input name="password" label="Pass key" type="password" hint={tab === "register" ? "At least 4 characters. Your team signs in with this." : undefined} />
                {tab === "register" && <Input name="confirm" label="Confirm pass key" type="password" />}
                {err && <p className="rounded-md border border-blood/50 bg-blood/15 px-3 py-2 text-sm">{err}</p>}
                <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Checking…" : tab === "register" ? "Open our case file" : "Enter the case room"}</button>
              </form>
            )}
          </div>
        )}
        <p className="mt-6 text-center"><Link href="/join" className="label hover:text-cream">← Different code</Link></p>
      </div>
    </main>
  );
}

function Input({ name, label, type = "text", placeholder, hint }: { name: string; label: string; type?: string; placeholder?: string; hint?: string }) {
  return (
    <label className="block">
      <span className="label mb-1.5 block !text-bone">{label}</span>
      <input name={name} type={type} required placeholder={placeholder} className="field" autoComplete="off" />
      {hint && <span className="mt-1 block text-xs text-fog/70">{hint}</span>}
    </label>
  );
}
