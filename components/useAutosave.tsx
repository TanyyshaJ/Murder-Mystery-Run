"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";

/** Keeps the latest note text in the parent when a panel unmounts. */
export const NotesSink = createContext<(field: string, text: string) => void>(() => {});
export type SaveState = "idle" | "saving" | "saved" | "error";

export function useAutosave(field: string, initial: string) {
  const [text, setText] = useState(initial);
  const [state, setState] = useState<SaveState>("idle");
  const last = useRef(initial);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sink = useContext(NotesSink);
  useEffect(() => {
    if (text === last.current) return;
    sink(field, text);
    setState("saving");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        const r = await fetch("/api/team/notes", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ field, text }) });
        if (!r.ok) throw new Error();
        last.current = text;
        setState("saved");
      } catch {
        setState("error");
      }
    }, 700);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [text, field, sink]);
  return { text, setText, state };
}

export function SaveBadge({ state }: { state: SaveState }) {
  const m = { idle: "Autosaves", saving: "Saving…", saved: "Saved", error: "Not saved — check signal" };
  return <span className={`label !text-[0.62rem] ${state === "error" ? "!text-blood" : ""}`}>{m[state]}</span>;
}
