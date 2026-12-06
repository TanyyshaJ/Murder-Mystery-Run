import "server-only";
import raw from "./content/cases.json";

export type Difficulty = "Easy" | "Medium" | "Hard";
export type Chapter = { title: string; kicker: string; whatsNew: string; body: string };
export type Suspect = { name: string; age: number; role: string };
export type AnswerKey = {
  killer: string;
  whatHappened: string;
  motives: string[];
  correctMotive: number;
  proving: string[];
  decoys: string[];
  redHerrings: string;
  eggs: string[];
};
export type CaseFile = {
  id: string;
  number: string;
  title: string;
  difficulty: Difficulty;
  era: string;
  setting: string;
  place: string;
  when: string;
  teaser: string;
  suspects: Suspect[];
  chapters: Chapter[];
  key: AnswerKey;
};

export const CASES = raw as CaseFile[];
export const getCase = (id: string | null | undefined) => CASES.find((c) => c.id === id) ?? null;

/** Safe to show anyone: no chapter text, no answers. */
export const caseSummary = (c: CaseFile) => ({
  id: c.id,
  number: c.number,
  title: c.title,
  difficulty: c.difficulty,
  era: c.era,
  setting: c.setting,
  teaser: c.teaser,
  suspectCount: c.suspects.length,
});
export type CaseSummary = ReturnType<typeof caseSummary>;
export const CASE_SUMMARIES = CASES.map(caseSummary);

/** Deterministic shuffle so every team sees the same order for a case. */
function seeded<T>(arr: T[], seed: string) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
export const evidenceOptions = (c: CaseFile) => seeded([...c.key.proving, ...c.key.decoys], c.id);
