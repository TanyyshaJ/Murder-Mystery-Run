"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { DifficultyPill, LapTrack, TopBar } from "./Brand";
import { Doc } from "./Doc";
import { LogoutButton } from "./LogoutButton";
import { api, fmtDate, fmtTime } from "@/lib/client";
import { POINTS } from "@/lib/config";

type Verdict = { suspect: string; motive: number; evidence: string[]; story: string; hasAudio: boolean; submittedAt: number };
type Score = { total: number; killer: boolean; motive: boolean; evidence: number; eggs: number };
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
  eggs: number;
  score: Score;
};
type Key = { killer: string; whatHappened: string; motives: string[]; correctMotive: number; proving: string[]; decoys: string[]; redHerrings: string; eggs: string[] };
type CaseInfo = { id: string; number: string; title: string; difficulty: string; era: string; chapters: string[]; key: Key };
type State = {
  role: "owner" | "host" | "cohost";
  event: { id: string; name: string; date: string; code: string; caseIds: string[]; registrationOpen: boolean; assignment: string; revealedAt: number | null; live: boolean; teamCap: number };
  cases: CaseInfo[];
  teams: Team[];
  log: { at: number; by: string; text: string }[];
};

export function HQ({ id }: { id: string }) {
  const [s, setS] = useState<State | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ t: string; bad?: boolean } | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<"teams" | "board" | "keys" | "log">("teams");

  const load = useCallback(async () => {
    try {
      setS(await api<State>(`/api/hq/${id}/state`));
    } catch (e) {
      if ((e as { status?: number }).status === 401) location.href = "/hq/login";
    }
  }, [id]);
  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 3500);
    return () => clearTimeout(t);
  }, [msg]);

  const act = useCallback(
    async (key: string, body: Record<string, unknown>, ok?: string) => {
      setBusy(key);
      try {
        await api(`/api/hq/${id}/action`, { body });
        if (ok) setMsg({ t: ok });
        await load();
      } catch (e) {
        setMsg({ t: (e as Error).message, bad: true });
      }
      setBusy(null);
    },
    [id, load],
  );

  const caseById = useMemo(() => new Map(s?.cases.map((c) => [c.id, c]) ?? []), [s]);
  if (!s) return <div className="label flex min-h-dvh items-center justify-center animate-flicker">Opening HQ…</div>;
  const ev = s.event;
  const teams = s.teams.filter((t) => !q || t.name.toLowerCase().includes(q.toLowerCase()));
  const filed = s.teams.filter((t) => t.verdict).length;
  const board = [...s.teams].sort((a, b) => b.score.total - a.score.total || (a.verdict?.submittedAt ?? Infinity) - (b.verdict?.submittedAt ?? Infinity));

  return (
    <div className="min-h-dvh pb-24">
      <TopBar
        sub={`Game Master HQ · ${s.role === "owner" ? "Owner" : s.role === "cohost" ? "Co-host" : "Host"}`}
        home={s.role === "cohost" ? `/hq/${id}` : s.role === "owner" ? "/owner" : "/host"}
        right={<LogoutButton to={s.role === "cohost" ? "/hq/login" : "/"} />}
      />
      {msg && (
        <div className="fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
          <div className={`animate-rise rounded-lg border px-4 py-3 text-sm shadow-2xl ${msg.bad ? "border-blood bg-blood-deep" : "border-tape/50 bg-deep"} text-cream`}>{msg.t}</div>
        </div>
      )}
      <main className="mx-auto max-w-6xl space-y-6 px-4 pt-6">
        {!ev.live && (
          <div className="rounded-lg border border-tape/50 bg-tape/10 p-4 text-sm text-cream">
            This event isn&apos;t active yet, so teams can&apos;t register and chapters can&apos;t be released.{" "}
            {s.role !== "cohost" && <Link className="underline" href={`/host/events/${id}`}>Finish activation</Link>}
          </div>
        )}

        <section className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label">{fmtDate(ev.date)} · Code <span className="text-tape">{ev.code}</span></p>
            <h1 className="wordmark mt-1 text-3xl text-cream sm:text-4xl">{ev.name}</h1>
            {s.role !== "cohost" && <Link href={`/host/events/${id}`} className="label mt-1 inline-block hover:text-cream">Event settings →</Link>}
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Stat n={`${s.teams.length}/${ev.teamCap}`} label="Teams" />
            <Stat n={s.teams.filter((t) => t.unlocked >= 5).length} label="On lap 5" />
            <Stat n={filed} label="Verdicts" />
          </div>
        </section>

        <section className="card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="wordmark text-base text-cream">Release to every team</h2>
              <p className="text-xs text-fog">Opens the chapter for any team that doesn&apos;t have it yet. Phones update within seconds.</p>
            </div>
            <Confirm label="Reset all to sealed" confirm="Tap again: seal every team" className="btn btn-ghost btn-sm" disabled={!!busy} onConfirm={() => act("setAll", { type: "setAll", n: 0 }, "All teams sealed")} />
          </div>
          <div className="mt-4 grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <Confirm
                key={n}
                label={<span className="flex flex-col leading-tight"><span className="text-[0.6rem] opacity-70">Chapter</span><span className="text-lg">{n}</span></span>}
                confirm={<span className="text-[0.7rem]">Confirm ch {n}</span>}
                className="btn btn-ghost !min-h-16 !px-1"
                disabled={!!busy}
                onConfirm={() => act(`all${n}`, { type: "unlockAll", n }, `Chapter ${n} released to every team`)}
              />
            ))}
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          <div className="card flex items-center justify-between gap-3 p-4">
            <div>
              <h2 className="wordmark text-sm text-cream">Registrations</h2>
              <p className="text-xs text-fog">{ev.registrationOpen ? "Teams can sign up" : "Closed"}</p>
            </div>
            <button className={`btn btn-sm ${ev.registrationOpen ? "btn-primary" : "btn-ghost"}`} onClick={() => act("reg", { type: "settings", registrationOpen: !ev.registrationOpen })}>
              {ev.registrationOpen ? "Open" : "Closed"}
            </button>
          </div>
          <label className="card block p-4">
            <span className="wordmark text-sm text-cream">Case for new teams</span>
            <select className="field mt-1 !min-h-10 !py-1.5 text-sm" value={ev.assignment} onChange={(e) => act("assign", { type: "settings", assignment: e.target.value })}>
              <option value="auto">Spread evenly across {ev.caseIds.length} cases</option>
              {s.cases.map((c) => <option key={c.id} value={c.id}>Everyone gets {c.title}</option>)}
            </select>
          </label>
          <div className="card flex items-center justify-between gap-3 p-4">
            <div>
              <h2 className="wordmark text-sm text-cream">The reveal</h2>
              <p className="text-xs text-fog">{ev.revealedAt ? `Revealed at ${fmtTime(ev.revealedAt)}` : "Shows every team the solution and the leaderboard"}</p>
            </div>
            {ev.revealedAt ? (
              <button className="btn btn-ghost btn-sm" onClick={() => act("unreveal", { type: "unreveal" })}>Hide</button>
            ) : (
              <Confirm label="Reveal" confirm="Tap again to reveal" className="btn btn-primary btn-sm" disabled={!!busy} onConfirm={() => act("reveal", { type: "reveal" }, "Solutions revealed to every team")} />
            )}
          </div>
        </section>

        <nav className="flex gap-1 border-b border-cream/10">
          {(
            [
              ["teams", `Teams (${s.teams.length})`],
              ["board", "Leaderboard"],
              ["keys", "Answer keys"],
              ["log", "Activity"],
            ] as const
          ).map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={`relative min-h-11 px-3 font-display text-sm font-extrabold uppercase italic tracking-wider ${tab === k ? "text-cream" : "text-fog/60"}`}>
              {l}
              {tab === k && <span className="absolute inset-x-2 bottom-0 h-0.5 bg-tape" />}
            </button>
          ))}
        </nav>

        {tab === "teams" && (
          <section>
            <input className="field mb-3 !min-h-10 !py-1.5 text-sm sm:!w-64" placeholder="Search teams…" value={q} onChange={(e) => setQ(e.target.value)} />
            {teams.length === 0 ? (
              <div className="card px-6 py-12 text-center text-sm text-fog">
                {s.teams.length === 0 ? <>No teams yet. Share code <span className="text-tape">{ev.code}</span> with your team leads.</> : "No teams match."}
              </div>
            ) : (
              <ul className="space-y-3">
                {teams.map((t) => (
                  <TeamRow key={t.id} t={t} eventId={id} c={caseById.get(t.caseId)} cases={s.cases} busy={busy} act={act} expanded={open === t.id} toggle={() => setOpen(open === t.id ? null : t.id)} />
                ))}
              </ul>
            )}
          </section>
        )}

        {tab === "board" && (
          <section className="card p-4 sm:p-5">
            <p className="text-xs text-fog">Killer {POINTS.killer} · motive {POINTS.motive} · each proving clue {POINTS.evidence} · each easter egg {POINTS.egg} (you award eggs in the team&apos;s row). Ties go to the earlier verdict.</p>
            <ol className="mt-4 space-y-2">
              {board.map((t, i) => (
                <li key={t.id} className="flex items-center gap-3 rounded-lg border border-cream/10 bg-ink/40 px-3 py-2">
                  <span className="w-6 font-display text-lg font-extrabold italic text-tape">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate font-display font-extrabold uppercase italic text-cream">{t.name}</span>
                  <span className="text-xs text-fog">{t.verdict ? (t.score.killer ? "✓ killer" : "✗ killer") : "no verdict"}</span>
                  <span className="w-12 text-right font-display text-xl font-extrabold text-cream">{t.score.total}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {tab === "keys" && (
          <section className="space-y-4">
            <p className="text-sm text-fog">For Game Masters only. Don&apos;t show this screen to players.</p>
            {s.cases.map((c) => (
              <details key={c.id} className="card p-4 sm:p-5">
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3">
                  <DifficultyPill d={c.difficulty} />
                  <span className="font-display text-lg font-extrabold uppercase italic text-cream">{c.title}</span>
                  <span className="label">{c.era} · tap to show</span>
                </summary>
                <div className="paper mt-4 px-5 py-5">
                  <div className="doc relative">
                    <h2>Killer: {c.key.killer}</h2>
                    <p>{c.key.whatHappened}</p>
                    <h3>Correct motive</h3>
                    <p>{c.key.motives[c.key.correctMotive]}</p>
                    <h3>Proving evidence</h3>
                    <ul>{c.key.proving.map((p) => <li key={p}>{p}</li>)}</ul>
                    <h3>Red herrings</h3>
                    <p>{c.key.redHerrings}</p>
                    <h3>Easter eggs</h3>
                    <Doc body={c.key.eggs.map((e, i) => `${i + 1}. ${e}`).join("\n")} />
                  </div>
                </div>
              </details>
            ))}
          </section>
        )}

        {tab === "log" && (
          <section className="card p-4 sm:p-5">
            <ol className="max-h-[28rem] space-y-1.5 overflow-y-auto font-[family-name:var(--font-type)] text-sm">
              {s.log.length === 0 && <li className="text-fog">Nothing yet.</li>}
              {s.log.map((l, i) => (
                <li key={i} className="flex gap-3 text-bone">
                  <span className="shrink-0 text-fog/60">{fmtTime(l.at)}</span>
                  <span className="shrink-0 text-cream">{l.by}</span>
                  <span>{l.text}</span>
                </li>
              ))}
            </ol>
          </section>
        )}
      </main>
    </div>
  );
}

function Stat({ n, label }: { n: number | string; label: string }) {
  return (
    <div className="card min-w-20 px-3 py-2">
      <p className="wordmark text-2xl text-cream">{n}</p>
      <p className="label !text-[0.55rem]">{label}</p>
    </div>
  );
}

function Confirm({ label, confirm, onConfirm, className, disabled }: { label: React.ReactNode; confirm: React.ReactNode; onConfirm: () => void; className?: string; disabled?: boolean }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3500);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button type="button" disabled={disabled} className={`${className} ${armed ? "!border-blood !bg-blood !text-cream" : ""}`} onClick={() => (armed ? (setArmed(false), onConfirm()) : setArmed(true))}>
      {armed ? confirm : label}
    </button>
  );
}

function TeamRow({
  t,
  eventId,
  c,
  cases,
  busy,
  act,
  expanded,
  toggle,
}: {
  t: Team;
  eventId: string;
  c: CaseInfo | undefined;
  cases: CaseInfo[];
  busy: string | null;
  act: (k: string, b: Record<string, unknown>, ok?: string) => Promise<void>;
  expanded: boolean;
  toggle: () => void;
}) {
  const [notes, setNotes] = useState<Record<string, string> | null>(null);
  const [pw, setPw] = useState("");
  const next = t.unlocked + 1;
  useEffect(() => {
    if (expanded) api<{ notes: Record<string, string> }>(`/api/hq/${eventId}/state?notes=${t.id}`).then((j) => setNotes(j.notes)).catch(() => setNotes({}));
  }, [expanded, eventId, t.id]);

  return (
    <li className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
        <button onClick={toggle} className="min-w-0 flex-1 text-left">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-lg font-extrabold uppercase italic leading-tight text-cream">{t.name}</span>
            {t.verdict && <span className="stamp !text-[0.55rem] text-tape">Verdict · {t.score.total} pts</span>}
          </div>
          <p className="mt-0.5 truncate text-xs text-fog">Lead: {t.leader} · {c?.title ?? "—"} {expanded ? "▴" : "▾"}</p>
        </button>
        <LapTrack unlocked={t.unlocked} compact />
        <div className="flex items-center gap-2">
          <button className="btn btn-ghost btn-sm !px-3" title="Lock back one chapter" disabled={!!busy || t.unlocked === 0} onClick={() => act(t.id + "dn", { type: "unlock", teamId: t.id, n: t.unlocked - 1 })}>−</button>
          <button className="btn btn-primary btn-sm min-w-36" disabled={!!busy || t.unlocked >= 5} onClick={() => act(t.id + "up", { type: "unlock", teamId: t.id, n: next }, `${t.name}: chapter ${next} released`)}>
            {t.unlocked >= 5 ? "All released" : busy === t.id + "up" ? "Releasing…" : `Release ch ${next}`}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="grid gap-5 border-t border-cream/10 bg-night/40 p-4 lg:grid-cols-2">
          <div className="space-y-4">
            {t.verdict && c ? (
              <div className="rounded-lg border border-cream/10 bg-ink/50 p-4">
                <p className="label">Verdict · filed {fmtTime(t.verdict.submittedAt)}</p>
                <p className="mt-2 text-cream">
                  <span className="font-display text-xl font-extrabold uppercase italic">{t.verdict.suspect}</span> <Mark ok={t.score.killer} />
                </p>
                <p className="mt-2 text-sm text-bone">Motive: {c.key.motives[t.verdict.motive]} <Mark ok={t.score.motive} /></p>
                <ul className="mt-2 space-y-1 text-sm text-bone">
                  {t.verdict.evidence.map((e) => <li key={e}>{c.key.proving.includes(e) ? "✓" : "✗"} {e}</li>)}
                </ul>
                {t.verdict.hasAudio && <audio controls preload="none" className="mt-3 w-full" src={`/api/hq/${eventId}/audio?team=${t.id}`} />}
                {t.verdict.story && <p className="mt-3 whitespace-pre-wrap rounded bg-night/60 p-3 text-sm text-bone">{t.verdict.story}</p>}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="label">Easter eggs found</span>
                  {[0, 1, 2, 3].map((n) => (
                    <button key={n} onClick={() => act(t.id + "egg", { type: "eggs", teamId: t.id, n })} className={`h-9 w-9 rounded-full border font-display font-extrabold ${t.eggs === n ? "border-tape bg-tape text-black" : "border-cream/25 text-cream"}`}>{n}</button>
                  ))}
                </div>
                <p className="mt-3 text-sm text-fog">
                  Score: <span className="font-display text-lg font-extrabold text-tape">{t.score.total}</span> · killer {t.score.killer ? POINTS.killer : 0} · motive {t.score.motive ? POINTS.motive : 0} · evidence {t.score.evidence * POINTS.evidence} · eggs {t.score.eggs * POINTS.egg}
                </p>
                <Confirm label="Reopen verdict" confirm="Tap again: team can re-file" className="btn btn-ghost btn-sm mt-3" onConfirm={() => act(t.id + "rv", { type: "clearVerdict", teamId: t.id }, "Verdict reopened")} />
              </div>
            ) : (
              <p className="text-sm text-fog">No verdict yet.</p>
            )}
            {t.members && <div><p className="label">Members</p><p className="mt-1 whitespace-pre-wrap text-sm text-bone">{t.members}</p></div>}
            <label className="block">
              <span className="label">Case</span>
              <select className="field mt-1 !min-h-10 !py-1.5 text-sm" value={t.caseId} onChange={(e) => act(t.id + "case", { type: "setCase", teamId: t.id, caseId: e.target.value }, "Case changed")}>
                {cases.map((x) => <option key={x.id} value={x.id}>{x.title} ({x.difficulty})</option>)}
              </select>
            </label>
          </div>
          <div className="space-y-4">
            <div>
              <p className="label">Release times</p>
              <ul className="mt-1 text-sm text-bone">
                {t.unlockedAt.map((at, i) => <li key={i}>Ch {i + 1}: {at ? fmtTime(at) : <span className="text-fog/50">sealed</span>}</li>)}
              </ul>
            </div>
            <div>
              <p className="label">Team notes</p>
              {!notes ? (
                <p className="mt-1 text-sm text-fog">Loading…</p>
              ) : (
                <div className="mt-1 space-y-2 text-sm text-bone">
                  {Object.entries(notes).filter(([k, v]) => v && !["suspects", "pins"].includes(k)).map(([k, v]) => (
                    <div key={k} className="rounded border border-cream/10 bg-ink/50 p-2">
                      <p className="label !text-[0.55rem]">{k === "general" ? "Notebook" : `Chapter ${Number(k.slice(1)) + 1}`}</p>
                      <p className="whitespace-pre-wrap">{v}</p>
                    </div>
                  ))}
                  {Object.values(notes).every((v) => !v) && <p className="text-fog">No notes yet.</p>}
                </div>
              )}
            </div>
            <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); await act(t.id + "pw", { type: "resetPassword", teamId: t.id, password: pw }, "Pass key reset"); setPw(""); }}>
              <input className="field !min-h-10 !py-1.5 text-sm" placeholder="New pass key" value={pw} onChange={(e) => setPw(e.target.value)} />
              <button className="btn btn-ghost btn-sm shrink-0" disabled={pw.length < 4}>Reset key</button>
            </form>
            <Confirm label="Remove team" confirm={`Tap again to remove ${t.name}`} className="btn btn-ghost btn-sm !text-blood" onConfirm={() => act(t.id + "del", { type: "delete", teamId: t.id }, "Team removed")} />
          </div>
        </div>
      )}
    </li>
  );
}

const Mark = ({ ok }: { ok: boolean }) => <span className={ok ? "text-[#9fd8ab]" : "text-[#f08a80]"}>{ok ? "✓" : "✗"}</span>;
