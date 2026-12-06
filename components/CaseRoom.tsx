"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DifficultyPill, LapTrack, TopBar } from "./Brand";
import { Doc } from "./Doc";
import { LogoutButton } from "./LogoutButton";
import { NotesSink, SaveBadge, useAutosave } from "./useAutosave";
import { VoiceRecorder } from "./VoiceRecorder";
import { fmtTime } from "@/lib/client";

type OpenCh = { index: number; open: true; title: string; kicker: string; whatsNew: string; body: string; at: number | null };
type Sealed = { index: number; open: false; kicker: string };
type Suspect = { name: string; age: number; role: string };
type Verdict = { suspect: string; motive: number; evidence: string[]; story: string; hasAudio: boolean; submittedAt: number };
type Reveal = {
  killer: string;
  motive: string;
  whatHappened: string;
  proving: string[];
  eggs: string[];
  mine: { total: number; killer: boolean; motive: boolean; evidence: number; eggs: number };
  leaderboard: { name: string; me: boolean; total: number }[];
};
type State = {
  team: { id: string; name: string; unlocked: number };
  event: { name: string; revealed: boolean };
  case: { number: string; title: string; difficulty: string; when: string; setting: string; teaser: string; suspects: Suspect[]; chapters: (OpenCh | Sealed)[] };
  verdictForm: { motives: string[]; evidence: string[]; evidenceLimit: number } | null;
  notes: Record<string, string>;
  verdict: Verdict | null;
  reveal: Reveal | null;
};
type Tab = "case" | "notebook" | "verdict" | "reveal";

export function CaseRoom() {
  const router = useRouter();
  const [d, setD] = useState<State | null>(null);
  const [err, setErr] = useState("");
  const [tab, setTab] = useState<Tab>("case");
  const [sel, setSel] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const prev = useRef<{ n: number; revealed: boolean } | null>(null);
  const sink = useCallback((f: string, t: string) => setD((x) => (x ? { ...x, notes: { ...x.notes, [f]: t } } : x)), []);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/team/state", { cache: "no-store" });
      if (r.status === 401) return router.replace("/join");
      const j: State = await r.json();
      if (!r.ok) throw new Error((j as unknown as { error: string }).error);
      setErr("");
      setD((old) => (old ? { ...j, notes: old.notes } : j));
      const n = j.team.unlocked;
      if (!prev.current) {
        setSel(Math.max(0, n - 1));
        if (j.event.revealed) setTab("reveal");
      } else {
        if (n > prev.current.n) {
          setSel(n - 1);
          setTab("case");
          setToast(n === 1 ? "Your case file has arrived" : `New evidence: envelope ${n - 1}`);
          navigator.vibrate?.([120, 60, 120]);
        } else if (n < prev.current.n) setSel((s) => Math.min(s, Math.max(0, n - 1)));
        if (j.event.revealed && !prev.current.revealed) {
          setTab("reveal");
          setToast("HQ has revealed the truth");
        }
      }
      prev.current = { n, revealed: j.event.revealed };
    } catch (e) {
      setErr((e as Error).message || "Lost contact with HQ. Retrying…");
    }
  }, [router]);

  useEffect(() => {
    load();
    const t = setInterval(load, 6000);
    const v = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", v);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", v);
    };
  }, [load]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  if (!d) return <div className="label flex min-h-dvh items-center justify-center px-6 text-center animate-flicker">{err || "Retrieving case file…"}</div>;
  const c = d.case;
  const cur = c.chapters[sel];
  const tabs: [Tab, string][] = [
    ["case", "Case file"],
    ["notebook", "Notebook"],
    ["verdict", "Verdict"],
    ...(d.reveal ? ([["reveal", "Reveal"]] as [Tab, string][]) : []),
  ];

  return (
    <NotesSink.Provider value={sink}>
      <div className="min-h-dvh pb-24">
        <TopBar sub={`Team ${d.team.name} · ${d.event.name}`} home="/play" right={<LogoutButton which="team" to="/join" />} />
        {toast && (
          <div className="fixed inset-x-0 top-20 z-50 flex justify-center px-4">
            <div className="animate-rise overflow-hidden rounded-lg border border-tape/60 bg-deep text-center shadow-2xl">
              <div className="tape h-1.5" />
              <div className="px-5 py-3">
                <p className="label !text-tape">Incoming from HQ</p>
                <p className="wordmark mt-1 text-base text-cream">{toast}</p>
              </div>
            </div>
          </div>
        )}
        <main className="mx-auto max-w-6xl px-4">
          <section className="animate-rise pt-6">
            <div className="flex flex-wrap items-start justify-between gap-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <DifficultyPill d={c.difficulty} />
                  <span className="label">{c.when}</span>
                </div>
                <h1 className="wordmark mt-2 text-3xl leading-none text-cream sm:text-5xl">{c.title}</h1>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-fog sm:text-base">{c.teaser}</p>
              </div>
              <div className="card flex items-center gap-4 px-4 py-3">
                <div>
                  <p className="label !text-[0.6rem]">Laps cleared</p>
                  <p className="wordmark text-2xl text-cream">{d.team.unlocked}<span className="text-fog/60">/5</span></p>
                </div>
                <LapTrack unlocked={d.team.unlocked} />
              </div>
            </div>
            {err && <p className="mt-3 text-xs text-blood">{err}</p>}
          </section>

          <nav className="sticky top-16 z-30 -mx-4 mt-6 border-b border-cream/10 bg-ink/90 px-4 backdrop-blur-md">
            <div className="flex gap-1 overflow-x-auto">
              {tabs.map(([k, l]) => (
                <button key={k} onClick={() => setTab(k)} className={`relative min-h-12 shrink-0 px-4 font-display text-sm font-extrabold uppercase italic tracking-wider ${tab === k ? "text-cream" : "text-fog/60"}`}>
                  {l}
                  {tab === k && <span className="absolute inset-x-3 bottom-0 h-0.5 bg-tape" />}
                </button>
              ))}
            </div>
          </nav>

          {tab === "case" && (
            <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
              <aside className="min-w-0 lg:sticky lg:top-32 lg:self-start">
                <ol className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 lg:mx-0 lg:flex-col lg:px-0">
                  {c.chapters.map((ch) => {
                    const on = ch.index === sel;
                    return (
                      <li key={ch.index} className="snap-start">
                        <button
                          disabled={!ch.open}
                          onClick={() => setSel(ch.index)}
                          className={`relative flex w-52 flex-col items-start gap-1 overflow-hidden rounded-lg border px-4 py-3 text-left lg:w-full ${
                            ch.open ? (on ? "border-tape bg-tape text-black" : "border-cream/20 bg-deep/70 text-cream") : "cursor-not-allowed border-dashed border-cream/15 bg-night/60 text-fog/50"
                          }`}
                        >
                          <span className={`label !text-[0.6rem] ${on ? "!text-black/70" : ""}`}>Ch. {ch.index + 1} · {ch.kicker}</span>
                          <span className="font-display text-[0.95rem] font-extrabold uppercase italic leading-tight">{ch.open ? ch.title : "Sealed"}</span>
                          {!ch.open && <span className="text-xs">Opens after lap {ch.index + 1}</span>}
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </aside>
              <section className="min-w-0">
                {!cur?.open ? <Sealed /> : <ChapterView key={cur.index} ch={cur} caseNo={c.number} suspects={cur.index === 0 ? c.suspects : []} note={d.notes[`c${cur.index}`] ?? ""} />}
              </section>
            </div>
          )}
          {tab === "notebook" && <Notebook suspects={c.suspects} notes={d.notes} />}
          {tab === "verdict" && <VerdictPanel d={d} onFiled={load} />}
          {tab === "reveal" && d.reveal && <RevealPanel r={d.reveal} myVerdict={d.verdict} />}
        </main>
      </div>
    </NotesSink.Provider>
  );
}

function Sealed() {
  return (
    <div className="card flex min-h-[45vh] flex-col items-center justify-center px-6 py-14 text-center">
      <span className="tape-label -rotate-3 px-3 py-1 text-sm">Sealed evidence</span>
      <h2 className="wordmark mt-6 text-2xl text-cream">Your case file is still sealed</h2>
      <p className="mt-3 max-w-sm text-sm text-fog">Head to the start line. When HQ releases your first chapter, this page updates by itself.</p>
    </div>
  );
}

function ChapterView({ ch, caseNo, suspects, note }: { ch: OpenCh; caseNo: string; suspects: Suspect[]; note: string }) {
  const { text, setText, state } = useAutosave(`c${ch.index}`, note);
  const [full, setFull] = useState(ch.index === 0);
  return (
    <div className="animate-rise space-y-5">
      <article className="paper px-5 py-6 sm:px-9 sm:py-8">
        <div className="relative border-b-2 border-ink-text/70 pb-3">
          <p className="font-[family-name:var(--font-stamp)] text-[0.68rem] uppercase tracking-[0.25em] text-ink-text/60">Case {caseNo} · Chapter {ch.index + 1} of 5 · {ch.kicker}</p>
          <h2 className="mt-1 font-display text-2xl font-extrabold uppercase italic leading-tight text-ink-text sm:text-3xl">{ch.title}</h2>
        </div>
        {ch.whatsNew && (
          <div className="whatsnew relative mt-4">
            <p className="font-[family-name:var(--font-stamp)] text-[0.65rem] uppercase tracking-[0.2em] text-ink-text/70">What&apos;s new · 20-second read</p>
            <p className="mt-1 text-[1.05rem] font-semibold leading-snug text-ink-text">{ch.whatsNew}</p>
          </div>
        )}
        {suspects.length > 0 && (
          <div className="relative mt-5 grid gap-2 sm:grid-cols-2">
            {suspects.map((s) => (
              <div key={s.name} className="flex items-center gap-3 rounded-md border border-ink-text/15 bg-white/40 p-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink-text font-display font-extrabold text-paper">{initials(s.name)}</span>
                <span className="min-w-0">
                  <span className="block font-display font-extrabold leading-tight text-ink-text">{s.name}, {s.age}</span>
                  <span className="block truncate text-sm text-ink-text/70">{s.role}</span>
                </span>
              </div>
            ))}
          </div>
        )}
        {full ? (
          <div className="relative mt-2">
            <Doc body={ch.body} />
          </div>
        ) : (
          <button onClick={() => setFull(true)} className="relative mt-5 w-full rounded-md border-2 border-dashed border-ink-text/40 py-4 font-display font-extrabold uppercase italic tracking-wider text-ink-text hover:bg-ink-text/5">
            Open the full envelope ↓
          </button>
        )}
        {ch.at && <p className="relative mt-6 border-t border-dashed border-ink-text/30 pt-3 font-[family-name:var(--font-stamp)] text-[0.62rem] uppercase tracking-[0.2em] text-ink-text/50">Released by HQ · {fmtTime(ch.at)}</p>}
      </article>
      <div className="card p-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="wordmark text-sm text-cream">Notes on this chapter</h3>
          <SaveBadge state={state} />
        </div>
        <textarea className="notes" value={text} onChange={(e) => setText(e.target.value)} rows={5} placeholder="What doesn't add up? Times, lies, objects… and anything that looks like an easter egg." />
      </div>
    </div>
  );
}
const initials = (n: string) => n.replace(/\(.*?\)|".*?"/g, "").trim().split(/\s+/).filter((w) => /^[A-Z]/.test(w)).slice(0, 2).map((w) => w[0]).join("");

type Mark = { status: "unknown" | "suspicious" | "prime" | "cleared"; note: string };
const STATUS: Record<Mark["status"], { l: string; c: string }> = {
  unknown: { l: "Unknown", c: "border-cream/20 text-fog" },
  suspicious: { l: "Suspicious", c: "border-tape/60 bg-tape/10 text-tape" },
  prime: { l: "Prime suspect", c: "border-blood bg-blood/25 text-cream" },
  cleared: { l: "Alibi holds", c: "border-[#4a8c5c] bg-[#4a8c5c]/20 text-[#9fd8ab]" },
};
const ORDER: Mark["status"][] = ["unknown", "suspicious", "prime", "cleared"];

function Notebook({ suspects, notes }: { suspects: Suspect[]; notes: Record<string, string> }) {
  const general = useAutosave("general", notes.general ?? "");
  const board = useAutosave("suspects", notes.suspects || "{}");
  let marks: Record<string, Mark> = {};
  try {
    marks = JSON.parse(board.text || "{}");
  } catch {}
  const upd = (n: string, p: Partial<Mark>) => board.setText(JSON.stringify({ ...marks, [n]: { ...(marks[n] ?? { status: "unknown", note: "" }), ...p } }));
  return (
    <div className="mt-6 grid animate-rise gap-6 lg:grid-cols-2">
      <section className="card p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="wordmark text-sm text-cream">Suspect board</h3>
          <SaveBadge state={board.state} />
        </div>
        {suspects.length === 0 ? (
          <p className="py-8 text-center text-sm text-fog">Suspects appear once your case file is released.</p>
        ) : (
          <ul className="space-y-3">
            {suspects.map((s) => {
              const m = marks[s.name] ?? { status: "unknown", note: "" };
              return (
                <li key={s.name} className="rounded-lg border border-cream/10 bg-night/50 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <span className="font-display font-extrabold uppercase italic text-cream">{s.name}</span>
                      <span className="block text-xs text-fog">{s.role}</span>
                    </span>
                    <button onClick={() => upd(s.name, { status: ORDER[(ORDER.indexOf(m.status) + 1) % 4] })} className={`min-h-9 rounded-full border px-3 text-[0.68rem] font-bold uppercase tracking-wider ${STATUS[m.status].c}`}>
                      {STATUS[m.status].l}
                    </button>
                  </div>
                  <input value={m.note} onChange={(e) => upd(s.name, { note: e.target.value })} placeholder="Motive, alibi, contradictions…" className="field mt-2 !min-h-10 !py-2 text-sm" />
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <section className="card p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="wordmark text-sm text-cream">Team notebook</h3>
          <SaveBadge state={general.state} />
        </div>
        <textarea className="notes !min-h-[22rem]" value={general.text} onChange={(e) => general.setText(e.target.value)} placeholder="Theories, timelines, easter eggs you've spotted…" />
      </section>
    </div>
  );
}

function blobToB64(b: Blob) {
  return new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(",")[1] ?? "");
    r.onerror = rej;
    r.readAsDataURL(b);
  });
}

function VerdictPanel({ d, onFiled }: { d: State; onFiled: () => void }) {
  const f = d.verdictForm;
  const [suspect, setSuspect] = useState("");
  const [motive, setMotive] = useState<number | null>(null);
  const [ev, setEv] = useState<string[]>([]);
  const [story, setStory] = useState("");
  const [audio, setAudio] = useState<{ blob: Blob; mime: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [armed, setArmed] = useState(false);

  if (d.verdict) {
    const v = d.verdict;
    return (
      <div className="mt-6 animate-rise">
        <article className="paper mx-auto max-w-2xl px-6 py-7">
          <div className="relative flex items-start justify-between">
            <p className="font-[family-name:var(--font-stamp)] text-xs uppercase tracking-[0.25em] text-ink-text/60">Verdict on file · {fmtTime(v.submittedAt)}</p>
            <span className="stamp text-sm text-blood">Filed</span>
          </div>
          <div className="doc relative mt-3">
            <h2>Accused: {v.suspect}</h2>
            <p><strong>Motive:</strong> {f?.motives[v.motive]}</p>
            <h3>Evidence</h3>
            <ul>{v.evidence.map((e) => <li key={e}>{e}</li>)}</ul>
            {v.hasAudio && <p>Voice note sent to HQ.</p>}
            {v.story && <p className="whitespace-pre-wrap">{v.story}</p>}
            <p className="text-sm text-ink-text/60">{d.event.revealed ? "See the Reveal tab." : "HQ reveals the truth at the finish line."}</p>
          </div>
        </article>
      </div>
    );
  }
  if (!f) {
    return (
      <div className="card mt-6 flex animate-rise flex-col items-center px-6 py-14 text-center">
        <span className="tape-label -rotate-2 px-3 py-1 text-sm">Not yet</span>
        <h2 className="wordmark mt-6 text-2xl text-cream">The verdict opens after lap 5</h2>
        <p className="mt-3 max-w-sm text-sm text-fog">When every envelope is out, you&apos;ll tap your suspect, pick a motive and the evidence, and record your theory. One shot only.</p>
        <div className="mt-8"><LapTrack unlocked={d.team.unlocked} /></div>
      </div>
    );
  }

  const ready = suspect && motive !== null && ev.length > 0 && (audio || story.trim().length >= 10);
  async function submit() {
    if (!armed) return setArmed(true);
    setBusy(true);
    setErr("");
    try {
      if (audio) {
        const r = await fetch("/api/team/audio", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mime: audio.mime, data: await blobToB64(audio.blob) }) });
        if (!r.ok) throw new Error((await r.json()).error);
      }
      const r = await fetch("/api/team/verdict", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ suspect, motive, evidence: ev, story }) });
      if (!r.ok) throw new Error((await r.json()).error);
      onFiled();
    } catch (e) {
      setErr((e as Error).message || "Couldn't file the verdict.");
      setArmed(false);
    }
    setBusy(false);
  }

  return (
    <div className="mx-auto mt-6 max-w-2xl animate-rise space-y-5">
      <Step n={1} title="Who did it?">
        <div className="grid gap-2 sm:grid-cols-2">
          {d.case.suspects.map((s) => (
            <button key={s.name} onClick={() => setSuspect(s.name)} className={`flex min-h-14 items-center gap-3 rounded-lg border p-3 text-left ${suspect === s.name ? "border-blood bg-blood/20" : "border-cream/15 bg-night/50"}`}>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cream/10 font-display text-sm font-extrabold text-cream">{initials(s.name)}</span>
              <span>
                <span className="block font-display font-extrabold uppercase italic leading-tight text-cream">{s.name}</span>
                <span className="block text-xs text-fog">{s.role}</span>
              </span>
            </button>
          ))}
        </div>
      </Step>
      <Step n={2} title="Why?">
        <div className="space-y-2">
          {f.motives.map((m, i) => (
            <button key={i} onClick={() => setMotive(i)} className={`block w-full rounded-lg border p-3 text-left text-sm ${motive === i ? "border-tape bg-tape/10 text-cream" : "border-cream/15 bg-night/50 text-bone"}`}>{m}</button>
          ))}
        </div>
      </Step>
      <Step n={3} title={`What proves it? Pick up to ${f.evidenceLimit}`}>
        <div className="flex flex-wrap gap-2">
          {f.evidence.map((e) => {
            const on = ev.includes(e);
            const full = !on && ev.length >= f.evidenceLimit;
            return (
              <button key={e} disabled={full} onClick={() => setEv(on ? ev.filter((x) => x !== e) : [...ev, e])} className={`rounded-full border px-3 py-2 text-left text-sm disabled:opacity-40 ${on ? "border-tape bg-tape text-black" : "border-cream/20 text-bone"}`}>
                {on ? "✓ " : ""}{e}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-fog">{ev.length}/{f.evidenceLimit} picked · only evidence that proves your case scores points</p>
      </Step>
      <Step n={4} title="Tell HQ what happened">
        <VoiceRecorder onChange={setAudio} />
        <textarea className="field mt-3 !min-h-24" value={story} onChange={(e) => setStory(e.target.value)} placeholder={audio ? "Anything to add? (optional)" : "No mic? Type your theory here instead."} />
        <p className="mt-2 text-xs text-fog">Spotted easter eggs? Mention them: HQ awards bonus points for each one.</p>
      </Step>
      {err && <p className="rounded-md border border-blood/50 bg-blood/15 px-3 py-2 text-sm">{err}</p>}
      <button onClick={submit} disabled={!ready || busy} className={`btn w-full !min-h-14 ${armed ? "bg-blood text-cream" : "btn-primary"}`}>
        {busy ? "Filing…" : armed ? "Tap again to lock it in. No changes after this." : "File our verdict with HQ"}
      </button>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="card p-4 sm:p-5">
      <h3 className="mb-3 flex items-center gap-3 font-display text-base font-extrabold uppercase italic text-cream">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-tape text-sm text-black">{n}</span>
        {title}
      </h3>
      {children}
    </section>
  );
}

function RevealPanel({ r, myVerdict }: { r: Reveal; myVerdict: Verdict | null }) {
  const got = myVerdict && r.mine.killer;
  return (
    <div className="mx-auto mt-6 max-w-3xl animate-rise space-y-6">
      <div className="overflow-hidden rounded-xl border border-tape/50">
        <div className="tape h-3" />
        <div className="bg-deep p-6 text-center">
          <p className="label !text-tape">The killer was</p>
          <h2 className="wordmark mt-2 text-4xl text-cream">{r.killer}</h2>
          <p className="mt-3 text-sm text-fog">{!myVerdict ? "Your team didn't file a verdict." : got ? "You got it. Case closed." : `You accused ${myVerdict.suspect}. Not this time.`}</p>
          <p className="mt-4 font-display text-5xl font-extrabold text-tape">{r.mine.total}<span className="text-lg text-fog"> pts</span></p>
        </div>
      </div>
      <article className="paper px-6 py-7">
        <div className="doc relative">
          <h2>What really happened</h2>
          <p>{r.whatHappened}</p>
          <h3>Motive</h3>
          <p>{r.motive}</p>
          <h3>The evidence that proves it</h3>
          <ul>{r.proving.map((p) => <li key={p}>{p}</li>)}</ul>
          <h3>The three easter eggs</h3>
          <Doc body={r.eggs.map((e, i) => `${i + 1}. ${e}`).join("\n")} />
        </div>
      </article>
      <section className="card p-5">
        <h3 className="wordmark text-lg text-cream">Leaderboard</h3>
        <ol className="mt-3 space-y-2">
          {r.leaderboard.map((t, i) => (
            <li key={i} className={`flex items-center gap-3 rounded-lg border px-3 py-2 ${t.me ? "border-tape bg-tape/10" : "border-cream/10"}`}>
              <span className="w-6 font-display text-lg font-extrabold italic text-tape">{i + 1}</span>
              <span className="flex-1 truncate font-display font-extrabold uppercase italic text-cream">{t.name}</span>
              <span className="font-display text-xl font-extrabold text-cream">{t.total}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
