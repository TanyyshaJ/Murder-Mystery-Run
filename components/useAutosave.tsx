"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";

/** Lets the case room keep the latest text when a notes panel unmounts (tab/chapter switch). */
export const NotesSink = createContext<(field: string, text: string) => void>(() => {});

export type SaveState = "idle" | "saving" | "saved" | "error";

/** Debounced save of a single notes field. */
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
        const res = await fetch("/api/team/notes", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ field, text }),
        });
        if (!res.ok) throw new Error();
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
  const map: Record<SaveState, string> = {
    idle: "Autosaves",
    saving: "Saving…",
    saved: "Saved to HQ vault",
    error: "Not saved — check signal",
  };
  return <span className={`label !text-[0.62rem] ${state === "error" ? "!text-blood" : ""}`}>{map[state]}</span>;
}
