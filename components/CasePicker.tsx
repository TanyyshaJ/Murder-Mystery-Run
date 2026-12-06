"use client";
import { DifficultyPill } from "./Brand";

export type CaseSummary = { id: string; number: string; title: string; difficulty: string; era: string; setting: string; teaser: string; suspectCount: number };

export function CasePicker({ cases, selected, onChange, disabled }: { cases: CaseSummary[]; selected: string[]; onChange: (ids: string[]) => void; disabled?: boolean }) {
  const toggle = (id: string) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {cases.map((c) => {
        const on = selected.includes(c.id);
        return (
          <button
            type="button"
            key={c.id}
            disabled={disabled}
            onClick={() => toggle(c.id)}
            className={`relative rounded-xl border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-60 ${
              on ? "border-tape bg-tape/10" : "border-cream/12 bg-ink/50 hover:border-cream/35"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <DifficultyPill d={c.difficulty} />
              <span className={`flex h-6 w-6 items-center justify-center rounded-md border text-sm font-bold ${on ? "border-tape bg-tape text-black" : "border-cream/30"}`}>{on ? "✓" : ""}</span>
            </div>
            <p className="mt-3 font-display text-lg font-extrabold uppercase italic leading-tight text-cream">{c.title}</p>
            <p className="label mt-1 !text-[0.6rem]">{c.era} · {c.setting} · {c.suspectCount} suspects</p>
            <p className="mt-2 text-sm text-fog">{c.teaser}</p>
          </button>
        );
      })}
    </div>
  );
}
