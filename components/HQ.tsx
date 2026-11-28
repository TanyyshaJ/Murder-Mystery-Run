"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { LapTrack, TopBar } from "./Brand";
import { LogoutButton } from "./LogoutButton";

type Verdict = { suspect: string; motive: string; explanation: string; submittedAt: number };
type Team = {
  id: string;
  name: string;
  leader: string;
  members: string;
  caseId: string;
  unlocked: number;
  unlockedAt: (number | null)[];
  createdAt: number;
  verdict: Verdict | null;
};
type CaseSummary = { id: string; number: string; title: string; setting: string };
type State = {
  me: 1 | 2;
  teams: Team[];
  settings: { registrationOpen: boolean; assignment: string };
  log: { at: number; by: string; text: string }[];
  cases: CaseSummary[];
  health: { storage: "redis" | "local"; admins: boolean; production: boolean };
};

const time = (t: number) => new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export function HQ() {
  const router = useRouter();
  const [s, setS] = useState<State | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const [q, setQ] = useState("");
  const [caseFilter, setCaseFilter] = useState("all");
  const [open, setOpen] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/state", { cache: "no-store" });
    if (res.status === 401) return router.replace("/admin/login");
    if (res.ok) setS(await res.json());
  }, [router]);

  useEffect(() => {
    load();
    const id = setInterval(load, 5000);
    return () => clearInterval(id);
  }, [load]);

  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 4000);
    return () => clearTimeout(t);
  }, [msg]);

  const act = useCallback(
    async (key: string, body: Record<string, unknown>, ok?: string) => {
      setBusy(key);
      try {
        const res = await fetch("/api/admin/action", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const j = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(j.error || "Action failed");
        if (ok) setMsg({ text: ok });
        await load();
        return true;
      } catch (e) {
        setMsg({ text: (e as Error).message, bad: true });
        return false;
      } finally {
        setBusy(null);
      }
    },
    [load],
  );

  const caseById = useMemo(() => new Map(s?.cases.map((c) => [c.id, c]) ?? []), [s]);
  const teams = useMemo(() => {
    if (!s) return [];
    const needle = q.trim().toLowerCase();
    return s.teams.filter(
      (t) =>
        (caseFilter === "all" || t.caseId === caseFilter) &&
        (!needle || t.name.toLowerCase().includes(needle) || t.leader.toLowerCase().includes(needle)),
    );
  }, [s, q, caseFilter]);

  if (!s) return <div className="flex min-h-dvh items-center justify-center label animate-flicker">Opening HQ…</div>;

  const filed = s.teams.filter((t) => t.verdict).length;
  const finished = s.teams.filter((t) => t.unlocked >= 5).length;

  return (
    <div className="min-h-dvh pb-24">
      <TopBar
        sub={`Game Master HQ · Signed in as HQ-${s.me}`}
        right={
          <>
            <span className="stamp hidden text-[0.6rem] text-blood sm:inline-block">Restricted</span>
            <LogoutButton />
          </>
        }
      />

      {msg && (
        <div className="fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
          <div
            className={`animate-rise rounded-lg border px-4 py-3 text-sm shadow-2xl ${
              msg.bad ? "border-blood bg-blood-deep text-cream" : "border-cream/40 bg-navy text-cream"
            }`}
          >
            {msg.text}
          </div>
        </div>
      )}

      <main className="mx-auto max-w-6xl space-y-6 px-4 pt-6">
        <HealthBanner h={s.health} />

        <section className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label">Control room</p>
            <h1 className="wordmark mt-1 text-3xl text-cream sm:text-4xl">Game Master HQ</h1>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Stat n={s.teams.length} label="Teams" />
            <Stat n={finished} label="On lap 5" />
            <Stat n={filed} label="Verdicts" />
          </div>
        </section>

        {/* Bulk release */}
        <section className="card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="wordmark text-base text-cream">Release to every team</h2>
              <p className="text-xs text-fog">Opens the chapter for any team that doesn&apos;t have it yet. Teams see it within seconds.</p>
            </div>
            <ConfirmButton
              label="Reset all to sealed"
              confirm="Tap again: lock every team"
              className="btn btn-ghost btn-sm"
              disabled={!!busy}
              onConfirm={() => act("setAll", { type: "setAll", n: 0 }, "All teams sealed")}
            />
          </div>
          <div className="mt-4 grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <ConfirmButton
                key={n}
                label={
                  <span className="flex flex-col leading-tight">
                    <span className="text-[0.6rem] opacity-70">Chapter</span>
                    <span className="text-lg">{n}</span>
                  </span>
                }
                confirm={<span className="text-[0.7rem]">Confirm ch {n}</span>}
                className="btn btn-ghost !min-h-16 !px-1"
                disabled={!!busy}
                onConfirm={() => act(`all${n}`, { type: "unlockAll", n }, `Chapter ${n} released to all teams`)}
              />
            ))}
          </div>
        </section>

        {/* Settings */}
        <section className="card grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="wordmark text-base text-cream">Registrations</h2>
              <p className="text-xs text-fog">{s.settings.registrationOpen ? "New teams can sign up." : "Closed — no new teams."}</p>
            </div>
            <button
              className={`btn btn-sm ${s.settings.registrationOpen ? "btn-primary" : "btn-ghost"}`}
              disabled={!!busy}
              onClick={() => act("reg", { type: "settings", registrationOpen: !s.settings.registrationOpen })}
            >
              {s.settings.registrationOpen ? "Open" : "Closed"}
            </button>
          </div>
          <label className="block">
            <span className="wordmark text-base text-cream">Case for new teams</span>
            <select
              className="field mt-1 !min-h-11 !py-2"
              value={s.settings.assignment}
              onChange={(e) => act("assign", { type: "settings", assignment: e.target.value }, "Case assignment updated")}
            >
              <option value="auto">Auto — spread evenly across all 5 cases</option>
              {s.cases.map((c) => (
                <option key={c.id} value={c.id}>
                  Everyone gets {c.number} · {c.title}
                </option>
              ))}
            </select>
          </label>
        </section>

        {/* Teams */}
        <section>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <h2 className="wordmark mr-auto text-xl text-cream">Teams</h2>
            <input className="field !min-h-10 !w-44 !py-1.5 text-sm" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
            <select className="field !min-h-10 !w-auto !py-1.5 text-sm" value={caseFilter} onChange={(e) => setCaseFilter(e.target.value)}>
              <option value="all">All cases</option>
              {s.cases.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.number} · {c.title}
                </option>
              ))}
            </select>
          </div>

          {teams.length === 0 ? (
            <div className="card px-6 py-14 text-center text-sm text-fog">
              {s.teams.length === 0 ? "No teams yet. Share the site link so team leaders can register." : "No teams match."}
            </div>
          ) : (
            <ul className="space-y-3">
              {teams.map((t) => (
                <TeamRow
                  key={t.id}
                  t={t}
                  cases={s.cases}
                  caseTitle={caseById.get(t.caseId)?.title ?? "—"}
                  busy={busy}
                  act={act}
                  expanded={open === t.id}
                  toggle={() => setOpen(open === t.id ? null : t.id)}
                />
              ))}
            </ul>
          )}
        </section>

        {/* Case overview */}
        <section className="card p-4 sm:p-5">
          <h2 className="wordmark text-base text-cream">Cases in play</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-5">
            {s.cases.map((c) => {
              const n = s.teams.filter((t) => t.caseId === c.id).length;
              return (
                <li key={c.id} className="rounded-lg border border-cream/10 bg-night/50 p-3">
                  <p className="label !text-[0.6rem]">Case {c.number}</p>
                  <p className="mt-1 font-display text-sm font-extrabold uppercase italic leading-tight text-cream">{c.title}</p>
                  <p className="mt-2 text-xs text-fog">
                    {n} team{n === 1 ? "" : "s"}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Log */}
        <section className="card p-4 sm:p-5">
          <h2 className="wordmark text-base text-cream">Activity log</h2>
          <ol className="mt-3 max-h-80 space-y-1.5 overflow-y-auto pr-1 font-[family-name:var(--font-type)] text-sm">
            {s.log.length === 0 && <li className="text-fog">Nothing yet.</li>}
            {s.log.map((l, i) => (
              <li key={i} className="flex gap-3 text-bone">
                <span className="shrink-0 text-fog/60">{time(l.at)}</span>
                <span className="shrink-0 text-cream">{l.by}</span>
                <span className="min-w-0">{l.text}</span>
              </li>
            ))}
          </ol>
        </section>
      </main>
    </div>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <div className="card min-w-20 px-3 py-2">
      <p className="wordmark text-2xl text-cream">{n}</p>
      <p className="label !text-[0.55rem]">{label}</p>
    </div>
  );
}

function HealthBanner({ h }: { h: State["health"] }) {
  const issues: string[] = [];
  if (h.storage === "local" && h.production)
    issues.push("No database connected — teams and unlocks will be lost. In Vercel: Storage → connect Upstash Redis, then redeploy.");
  if (!h.admins && h.production) issues.push("ADMIN_PASSWORD_1 / ADMIN_PASSWORD_2 aren't both set in Vercel environment variables.");
  if (!issues.length) return null;
  return (
    <div className="rounded-lg border border-blood bg-blood-deep/60 p-4 text-sm text-cream">
      <p className="label !text-cream">Setup needed</p>
      <ul className="mt-1 list-disc space-y-1 pl-5">
        {issues.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </div>
  );
}

function ConfirmButton({
  label,
  confirm,
  onConfirm,
  className,
  disabled,
}: {
  label: React.ReactNode;
  confirm: React.ReactNode;
  onConfirm: () => void;
  className?: string;
  disabled?: boolean;
}) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3500);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button
      type="button"
      disabled={disabled}
      className={`${className} ${armed ? "!border-blood !bg-blood !text-cream" : ""}`}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else setArmed(true);
      }}
    >
      {armed ? confirm : label}
    </button>
  );
}

function TeamRow({
  t,
  cases,
  caseTitle,
  busy,
  act,
  expanded,
  toggle,
}: {
  t: Team;
  cases: CaseSummary[];
  caseTitle: string;
  busy: string | null;
  act: (key: string, body: Record<string, unknown>, ok?: string) => Promise<boolean>;
  expanded: boolean;
  toggle: () => void;
}) {
  const [notes, setNotes] = useState<Record<string, string> | null>(null);
  const [pw, setPw] = useState("");
  const next = t.unlocked + 1;

  useEffect(() => {
    if (!expanded) return;
    fetch(`/api/admin/state?notes=${encodeURIComponent(t.id)}`)
      .then((r) => r.json())
      .then((j) => setNotes(j.notes ?? {}));
  }, [expanded, t.id]);

  return (
    <li className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
        <button onClick={toggle} className="min-w-0 flex-1 text-left">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-lg font-extrabold uppercase italic leading-tight text-cream">{t.name}</span>
            {t.verdict && <span className="stamp !text-[0.55rem] text-blood">Verdict filed</span>}
          </div>
          <p className="mt-0.5 truncate text-xs text-fog">
            Lead: {t.leader} · {caseTitle}
          </p>
        </button>
        <LapTrack unlocked={t.unlocked} compact />
        <div className="flex items-center gap-2">
          <button
            className="btn btn-ghost btn-sm !px-3"
            title="Lock back one chapter"
            disabled={!!busy || t.unlocked === 0}
            onClick={() => act(t.id + "dn", { type: "unlock", teamId: t.id, n: t.unlocked - 1 })}
          >
            −
          </button>
          <button
            className="btn btn-primary btn-sm min-w-36"
            disabled={!!busy || t.unlocked >= 5}
            onClick={() => act(t.id + "up", { type: "unlock", teamId: t.id, n: next }, `${t.name}: chapter ${next} released`)}
          >
            {t.unlocked >= 5 ? "All released" : busy === t.id + "up" ? "Releasing…" : `Release ch ${next}`}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="grid gap-5 border-t border-cream/10 bg-night/40 p-4 lg:grid-cols-2">
          <div className="space-y-4">
            {t.members && (
              <div>
                <p className="label">Members</p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-bone">{t.members}</p>
              </div>
            )}
            <label className="block">
              <span className="label">Assigned case</span>
              <select
                className="field mt-1 !min-h-11 !py-2 text-sm"
                value={t.caseId}
                onChange={(e) => act(t.id + "case", { type: "setCase", teamId: t.id, caseId: e.target.value }, "Case changed")}
              >
                {cases.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.number} · {c.title}
                  </option>
                ))}
              </select>
            </label>
            <div>
              <span className="label">Release history</span>
              <ul className="mt-1 text-sm text-bone">
                {t.unlockedAt.map((at, i) => (
                  <li key={i}>
                    Ch {i + 1}: {at ? time(at) : <span className="text-fog/50">sealed</span>}
                  </li>
                ))}
              </ul>
              <p className="mt-1 text-xs text-fog/60">Registered {time(t.createdAt)}</p>
            </div>
            <form
              className="flex gap-2"
              onSubmit={async (e) => {
                e.preventDefault();
                if (await act(t.id + "pw", { type: "resetPassword", teamId: t.id, password: pw }, "Pass key reset")) setPw("");
              }}
            >
              <input className="field !min-h-10 !py-1.5 text-sm" placeholder="New pass key" value={pw} onChange={(e) => setPw(e.target.value)} />
              <button className="btn btn-ghost btn-sm shrink-0" disabled={!!busy || pw.length < 4}>
                Reset key
              </button>
            </form>
            <ConfirmButton
              label="Delete team"
              confirm={`Tap again to delete ${t.name}`}
              className="btn btn-ghost btn-sm !text-blood"
              disabled={!!busy}
              onConfirm={() => act(t.id + "del", { type: "delete", teamId: t.id }, "Team deleted")}
            />
          </div>

          <div className="space-y-4">
            {t.verdict ? (
              <div className="paper px-4 py-4">
                <div className="doc relative !text-sm">
                  <p className="font-[family-name:var(--font-stamp)] text-xs uppercase tracking-[0.2em] text-blood-deep">
                    Verdict · filed {time(t.verdict.submittedAt)}
                  </p>
                  <p className="mt-1 font-display text-xl font-extrabold uppercase italic text-navy">{t.verdict.suspect}</p>
                  <h4>Motive</h4>
                  <p className="whitespace-pre-wrap">{t.verdict.motive}</p>
                  <h4>What happened</h4>
                  <p className="whitespace-pre-wrap">{t.verdict.explanation}</p>
                </div>
                <div className="relative mt-3">
                  <ConfirmButton
                    label="Reopen verdict"
                    confirm="Tap again — team can re-file"
                    className="btn btn-sm border border-ink-text/30 !text-ink-text"
                    onConfirm={() => act(t.id + "rv", { type: "clearVerdict", teamId: t.id }, "Verdict reopened")}
                  />
                </div>
              </div>
            ) : (
              <p className="text-sm text-fog">No verdict filed yet.</p>
            )}
            <div>
              <p className="label">Team notes</p>
              {!notes ? (
                <p className="mt-1 text-sm text-fog">Loading…</p>
              ) : Object.keys(notes).length === 0 ? (
                <p className="mt-1 text-sm text-fog">No notes yet.</p>
              ) : (
                <div className="mt-1 space-y-2 font-[family-name:var(--font-type)] text-sm text-bone">
                  {Object.entries(notes)
                    .filter(([k, v]) => v && k !== "suspects")
                    .map(([k, v]) => (
                      <div key={k} className="rounded border border-cream/10 bg-ink/50 p-2">
                        <p className="label !text-[0.55rem]">{k === "general" ? "Notebook" : `Chapter ${Number(k.slice(1)) + 1}`}</p>
                        <p className="whitespace-pre-wrap">{v}</p>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </li>
  );
}
