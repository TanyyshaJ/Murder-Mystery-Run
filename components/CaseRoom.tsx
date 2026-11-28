"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LapTrack, TopBar } from "./Brand";
import { Doc } from "./Doc";
import { LogoutButton } from "./LogoutButton";
import { NotesSink, SaveBadge, useAutosave } from "./useAutosave";

type OpenChapter = { index: number; open: true; title: string; kicker: string; body: string; at: number | null };
type SealedChapter = { index: number; open: false; kicker: string };
type Chapter = OpenChapter | SealedChapter;
type Verdict = { suspect: string; motive: string; explanation: string; submittedAt: number };
type State = {
  team: { id: string; name: string; leader: string; members: string; unlocked: number };
  case: {
    id: string;
    number: string;
    title: string;
    setting: string;
    victim: string;
    teaser: string;
    suspects: string[];
    chapters: Chapter[];
  };
  notes: Record<string, string>;
  verdict: Verdict | null;
};

type Tab = "case" | "notebook" | "verdict";

export function CaseRoom() {
  const router = useRouter();
  const [data, setData] = useState<State | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("case");
  const [sel, setSel] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const prevUnlocked = useRef<number | null>(null);
  const sink = useCallback((field: string, text: string) => {
    setData((d) => (d ? { ...d, notes: { ...d.notes, [field]: text } } : d));
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/team/state", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/team-login");
        return;
      }
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      setError("");
      setData((old) => (old ? { ...body, notes: old.notes } : body));
      const n: number = body.team.unlocked;
      if (prevUnlocked.current === null) {
        setSel(Math.max(0, n - 1));
      } else if (n > prevUnlocked.current) {
        setSel(n - 1);
        setTab("case");
        setToast(n === 1 ? "Your case file has arrived." : `New evidence released: envelope ${n - 1}`);
        if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.([120, 60, 120]);
      } else if (n < prevUnlocked.current) {
        setSel((s) => Math.min(s, Math.max(0, n - 1)));
      }
      prevUnlocked.current = n;
    } catch (e) {
      setError((e as Error).message || "Lost contact with HQ. Retrying…");
    }
  }, [router]);

  useEffect(() => {
    load();
    const id = setInterval(load, 6000);
    const onVis = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  if (!data) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-6 text-center">
        <div>
          <p className="label animate-flicker">{error || "Retrieving case file…"}</p>
        </div>
      </div>
    );
  }

  const { team, case: c } = data;
  const unlocked = team.unlocked;
  const current = c.chapters[sel];

  return (
    <NotesSink.Provider value={sink}>
    <div className="min-h-dvh pb-24">
      <TopBar sub={`Team ${team.name}`} right={<LogoutButton />} />

      {toast && (
        <div className="fixed inset-x-0 top-20 z-50 flex justify-center px-4">
          <div className="animate-rise rounded-lg border border-cream/40 bg-navy px-5 py-3 text-center shadow-2xl">
            <p className="label !text-cream/80">Incoming from HQ</p>
            <p className="wordmark mt-1 text-base text-cream">{toast}</p>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4">
        {/* Case header */}
        <section className="animate-rise pt-7">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="min-w-0">
              <p className="label">
                Case file {c.number} · {c.setting}
              </p>
              <h1 className="wordmark mt-2 text-3xl leading-none text-cream sm:text-5xl">{c.title}</h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-fog sm:text-base">{c.teaser}</p>
              <p className="mt-2 text-sm text-bone">
                <span className="label mr-2 !text-blood">Victim</span>
                {c.victim}
              </p>
            </div>
            <div className="card flex items-center gap-4 px-4 py-3">
              <div>
                <p className="label !text-[0.6rem]">Laps cleared</p>
                <p className="wordmark text-2xl text-cream">
                  {unlocked}
                  <span className="text-fog/60">/5</span>
                </p>
              </div>
              <LapTrack unlocked={unlocked} />
            </div>
          </div>
          {error && <p className="mt-3 text-xs text-blood">{error}</p>}
        </section>

        {/* Tabs */}
        <nav className="sticky top-16 z-30 -mx-4 mt-6 border-b border-cream/10 bg-ink/85 px-4 backdrop-blur-md">
          <div className="flex gap-1">
            {(
              [
                ["case", "Case file"],
                ["notebook", "Notebook"],
                ["verdict", "Verdict"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                className={`relative min-h-12 px-4 font-display text-sm font-extrabold uppercase italic tracking-wider transition-colors ${
                  tab === k ? "text-cream" : "text-fog/60 hover:text-cream"
                }`}
              >
                {label}
                {tab === k && <span className="absolute inset-x-3 bottom-0 h-0.5 bg-cream" />}
              </button>
            ))}
          </div>
        </nav>

        {tab === "case" && (
          <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
            {/* Chapter list */}
            <aside className="min-w-0 lg:sticky lg:top-32 lg:self-start">
              <p className="label mb-3 hidden lg:block">Evidence locker</p>
              <ol className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
                {c.chapters.map((ch) => {
                  const active = ch.index === sel;
                  return (
                    <li key={ch.index} className="snap-start">
                      <button
                        disabled={!ch.open}
                        onClick={() => setSel(ch.index)}
                        className={`group relative flex w-56 flex-col items-start gap-1 overflow-hidden rounded-lg border px-4 py-3 text-left transition lg:w-full ${
                          ch.open
                            ? active
                              ? "border-cream bg-cream text-navy"
                              : "border-cream/20 bg-deep/70 text-cream hover:border-cream/50"
                            : "cursor-not-allowed border-dashed border-cream/15 bg-night/60 text-fog/50"
                        }`}
                      >
                        <span className={`label !text-[0.6rem] ${active ? "!text-navy/70" : ""}`}>
                          Ch. {ch.index + 1} · {ch.kicker}
                        </span>
                        <span className="font-display text-[0.95rem] font-extrabold uppercase italic leading-tight">
                          {ch.open ? ch.title : "Sealed"}
                        </span>
                        {!ch.open && (
                          <span className="text-xs text-fog/50">Opens when HQ clears lap {ch.index + 1}</span>
                        )}
                        {!ch.open && (
                          <span className="stamp absolute bottom-2 right-2 !text-[0.5rem] text-blood/50">Sealed</span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </aside>

            {/* Reader */}
            <section className="min-w-0">
              {unlocked === 0 || !current?.open ? (
                <SealedNotice />
              ) : (
                <ChapterView key={current.index} chapter={current} caseNo={c.number} initialNote={data.notes[`c${current.index}`] ?? ""} />
              )}
            </section>
          </div>
        )}

        {tab === "notebook" && <Notebook suspects={c.suspects} notes={data.notes} />}

        {tab === "verdict" && (
          <VerdictPanel
            unlocked={unlocked}
            suspects={c.suspects}
            verdict={data.verdict}
            onFiled={load}
          />
        )}
      </main>
    </div>
    </NotesSink.Provider>
  );
}

function SealedNotice() {
  return (
    <div className="card flex min-h-[50vh] flex-col items-center justify-center px-6 py-16 text-center">
      <span className="stamp text-lg text-blood">Classified</span>
      <h2 className="wordmark mt-6 text-2xl text-cream">The case file is still sealed</h2>
      <p className="mt-3 max-w-sm text-sm leading-relaxed text-fog">
        Head to the start line. A Game Master will release your first chapter — this page updates on its own, no need
        to refresh.
      </p>
      <div className="mt-8">
        <LapTrack unlocked={0} />
      </div>
    </div>
  );
}

function ChapterView({ chapter, caseNo, initialNote }: { chapter: OpenChapter; caseNo: string; initialNote: string }) {
  const { text, setText, state } = useAutosave(`c${chapter.index}`, initialNote);
  return (
    <div className="animate-rise space-y-6">
      <article className="paper px-5 py-7 sm:px-10 sm:py-10">
        <div className="relative flex flex-wrap items-start justify-between gap-3 border-b-2 border-ink-text/70 pb-4">
          <div>
            <p className="font-[family-name:var(--font-stamp)] text-[0.7rem] uppercase tracking-[0.25em] text-ink-text/60">
              Stride Tribe · Case {caseNo} · Chapter {chapter.index + 1} of 5
            </p>
            <p className="mt-2 font-[family-name:var(--font-stamp)] text-xs uppercase tracking-[0.2em] text-blood-deep">
              {chapter.kicker}
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold uppercase italic leading-tight text-navy sm:text-3xl">
              {chapter.title}
            </h2>
          </div>
          <span className="stamp text-xs text-blood/80">Confidential</span>
        </div>
        <div className="relative">
          <Doc body={chapter.body} />
        </div>
        {chapter.at && (
          <p className="relative mt-8 border-t border-dashed border-ink-text/30 pt-3 font-[family-name:var(--font-stamp)] text-[0.65rem] uppercase tracking-[0.2em] text-ink-text/50">
            Released by HQ ·{" "}
            {new Date(chapter.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </p>
        )}
      </article>

      <div className="card p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="wordmark text-sm text-cream">Notes on this chapter</h3>
          <SaveBadge state={state} />
        </div>
        <textarea
          className="notes"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="What doesn't add up? Times, lies, objects…"
          rows={6}
        />
      </div>
    </div>
  );
}

type SuspectMark = { status: "unknown" | "cleared" | "suspicious" | "prime"; note: string };
const STATUS: Record<SuspectMark["status"], { label: string; cls: string }> = {
  unknown: { label: "Unknown", cls: "border-cream/20 text-fog" },
  cleared: { label: "Alibi holds", cls: "border-tide bg-tide/30 text-cream" },
  suspicious: { label: "Suspicious", cls: "border-bone bg-bone/15 text-bone" },
  prime: { label: "Prime suspect", cls: "border-blood bg-blood/25 text-cream" },
};
const ORDER: SuspectMark["status"][] = ["unknown", "suspicious", "prime", "cleared"];

function Notebook({ suspects, notes }: { suspects: string[]; notes: Record<string, string> }) {
  const general = useAutosave("general", notes.general ?? "");
  const parsed = (() => {
    try {
      return JSON.parse(notes.suspects || "{}") as Record<string, SuspectMark>;
    } catch {
      return {};
    }
  })();
  const board = useAutosave("suspects", JSON.stringify(parsed));
  const marks: Record<string, SuspectMark> = (() => {
    try {
      return JSON.parse(board.text || "{}");
    } catch {
      return {};
    }
  })();
  const update = (name: string, patch: Partial<SuspectMark>) => {
    const cur = marks[name] ?? { status: "unknown", note: "" };
    board.setText(JSON.stringify({ ...marks, [name]: { ...cur, ...patch } }));
  };

  return (
    <div className="mt-6 grid animate-rise gap-6 lg:grid-cols-[1fr_1fr]">
      <section className="card p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="wordmark text-sm text-cream">Suspect board</h3>
          <SaveBadge state={board.state} />
        </div>
        {suspects.length === 0 ? (
          <p className="py-8 text-center text-sm text-fog">Suspects appear here once your case file is released.</p>
        ) : (
          <ul className="space-y-3">
            {suspects.map((s) => {
              const m = marks[s] ?? { status: "unknown", note: "" };
              return (
                <li key={s} className="rounded-lg border border-cream/10 bg-night/50 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-display font-extrabold uppercase italic tracking-wide text-cream">{s}</span>
                    <button
                      onClick={() => update(s, { status: ORDER[(ORDER.indexOf(m.status) + 1) % ORDER.length] })}
                      className={`min-h-9 rounded-full border px-3 font-[family-name:var(--font-stamp)] text-[0.65rem] uppercase tracking-[0.15em] ${STATUS[m.status].cls}`}
                    >
                      {STATUS[m.status].label}
                    </button>
                  </div>
                  <input
                    value={m.note}
                    onChange={(e) => update(s, { note: e.target.value })}
                    placeholder="Motive, alibi, contradictions…"
                    className="field mt-2 !min-h-10 !py-2 text-sm"
                  />
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-3 text-xs text-fog/60">Tap a status to cycle: unknown → suspicious → prime → alibi holds.</p>
      </section>

      <section className="card p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="wordmark text-sm text-cream">Team notebook</h3>
          <SaveBadge state={general.state} />
        </div>
        <textarea
          className="notes !min-h-[22rem]"
          value={general.text}
          onChange={(e) => general.setText(e.target.value)}
          placeholder="Theories, timelines, who's lying… Saved to your team's file — sign in on another phone and it's there too."
        />
      </section>
    </div>
  );
}

function VerdictPanel({
  unlocked,
  suspects,
  verdict,
  onFiled,
}: {
  unlocked: number;
  suspects: string[];
  verdict: Verdict | null;
  onFiled: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [confirming, setConfirming] = useState(false);

  if (verdict) {
    return (
      <div className="mt-6 animate-rise">
        <article className="paper mx-auto max-w-2xl px-6 py-8 sm:px-10">
          <div className="relative flex items-start justify-between gap-3">
            <p className="font-[family-name:var(--font-stamp)] text-xs uppercase tracking-[0.25em] text-ink-text/60">
              Verdict on file
            </p>
            <span className="stamp text-sm text-blood">Filed</span>
          </div>
          <div className="doc relative mt-4">
            <h2>Accused</h2>
            <p className="font-display text-2xl font-extrabold uppercase italic text-navy">{verdict.suspect}</p>
            <h2>Motive</h2>
            <p className="whitespace-pre-wrap">{verdict.motive}</p>
            <h2>What happened</h2>
            <p className="whitespace-pre-wrap">{verdict.explanation}</p>
            <p className="mt-6 text-sm text-ink-text/60">
              Filed at {new Date(verdict.submittedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.
              HQ will reveal the truth at the finish line.
            </p>
          </div>
        </article>
      </div>
    );
  }

  if (unlocked < 5) {
    return (
      <div className="card mt-6 flex animate-rise flex-col items-center px-6 py-16 text-center">
        <span className="stamp text-blood">Not yet</span>
        <h2 className="wordmark mt-6 text-2xl text-cream">Verdict opens after lap 5</h2>
        <p className="mt-3 max-w-sm text-sm text-fog">
          Keep running. Once every evidence envelope is released, your team files one final accusation with HQ. You only
          get one shot.
        </p>
        <div className="mt-8">
          <LapTrack unlocked={unlocked} />
        </div>
      </div>
    );
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!confirming) {
      setConfirming(true);
      return;
    }
    setBusy(true);
    setErr("");
    const body = Object.fromEntries(new FormData(e.currentTarget));
    const res = await fetch("/api/team/verdict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setErr(j.error || "Couldn't file the verdict.");
      setConfirming(false);
      return;
    }
    onFiled();
  }

  return (
    <form onSubmit={submit} className="card mx-auto mt-6 max-w-2xl animate-rise space-y-5 p-5 sm:p-7">
      <div>
        <p className="label">Final accusation</p>
        <h2 className="wordmark mt-1 text-2xl text-cream">Name the killer</h2>
        <p className="mt-2 text-sm text-fog">
          Naming a suspect alone is not enough. Give HQ the motive and walk them through what really happened, backed by the
          evidence.
        </p>
      </div>
      <fieldset>
        <legend className="label mb-2 !text-bone">The murderer is</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {suspects.map((s) => (
            <label
              key={s}
              className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-cream/15 bg-night/50 px-3 has-[:checked]:border-blood has-[:checked]:bg-blood/20"
            >
              <input type="radio" name="suspect" value={s} required className="accent-[#a33a32]" />
              <span className="font-display font-extrabold uppercase italic text-cream">{s}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block">
        <span className="label mb-1.5 block !text-bone">Motive</span>
        <textarea name="motive" required rows={3} className="field" placeholder="Why did they do it?" />
      </label>
      <label className="block">
        <span className="label mb-1.5 block !text-bone">What happened</span>
        <textarea
          name="explanation"
          required
          rows={8}
          className="field"
          placeholder="Reconstruct the night. Which evidence breaks which alibi?"
        />
      </label>
      {err && <p className="rounded-md border border-blood/50 bg-blood/15 px-3 py-2 text-sm">{err}</p>}
      <button disabled={busy} className={`btn w-full ${confirming ? "bg-blood text-cream" : "btn-primary"}`}>
        {busy ? "Filing…" : confirming ? "Tap again to lock it in — no changes after this" : "File verdict with HQ"}
      </button>
    </form>
  );
}
