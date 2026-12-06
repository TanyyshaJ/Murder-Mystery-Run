import "server-only";
import { POINTS } from "./config";
import type { CaseFile } from "./cases";

export type Verdict = {
  suspect: string;
  motive: number;
  evidence: string[];
  story: string;
  hasAudio: boolean;
  submittedAt: number;
};

export function score(c: CaseFile | null, v: Verdict | null, eggs: number) {
  if (!c || !v) return { total: 0, killer: false, motive: false, evidence: 0, eggs: 0 };
  const killer = v.suspect === c.key.killer;
  const motive = v.motive === c.key.correctMotive;
  const evidence = v.evidence.filter((e) => c.key.proving.includes(e)).length;
  const e = Math.max(0, Math.min(3, eggs || 0));
  return {
    total: (killer ? POINTS.killer : 0) + (motive ? POINTS.motive : 0) + evidence * POINTS.evidence + e * POINTS.egg,
    killer,
    motive,
    evidence,
    eggs: e,
  };
}
