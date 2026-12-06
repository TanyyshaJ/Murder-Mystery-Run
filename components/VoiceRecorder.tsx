"use client";
import { useEffect, useRef, useState } from "react";

const MAX_SECONDS = 90;

function pickMime() {
  if (typeof MediaRecorder === "undefined") return null;
  for (const m of ["audio/webm;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg;codecs=opus"]) if (MediaRecorder.isTypeSupported(m)) return m;
  return "";
}

/** Plain recording (no transcription): the host listens to it in HQ. */
export function VoiceRecorder({ onChange }: { onChange: (rec: { blob: Blob; mime: string } | null) => void }) {
  const [state, setState] = useState<"idle" | "recording" | "done" | "unsupported" | "denied">("idle");
  const [secs, setSecs] = useState(0);
  const [url, setUrl] = useState<string | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (pickMime() === null || !navigator.mediaDevices?.getUserMedia) setState("unsupported");
    return () => {
      if (timer.current) clearInterval(timer.current);
      rec.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, []);

  async function start() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = pickMime() || "";
      const r = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : { audioBitsPerSecond: 32000 });
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const type = r.mimeType || mime || "audio/webm";
        const blob = new Blob(chunks, { type });
        setUrl(URL.createObjectURL(blob));
        setState("done");
        onChange({ blob, mime: type });
      };
      rec.current = r;
      r.start(1000);
      setSecs(0);
      setState("recording");
      timer.current = setInterval(() => {
        setSecs((s) => {
          if (s + 1 >= MAX_SECONDS) stop();
          return s + 1;
        });
      }, 1000);
    } catch {
      setState("denied");
    }
  }
  function stop() {
    if (timer.current) clearInterval(timer.current);
    if (rec.current?.state === "recording") rec.current.stop();
  }
  function reset() {
    if (url) URL.revokeObjectURL(url);
    setUrl(null);
    setSecs(0);
    setState("idle");
    onChange(null);
  }

  if (state === "unsupported") return <p className="text-sm text-fog">Voice notes aren&apos;t supported in this browser. Type your theory below instead.</p>;
  if (state === "denied") return <p className="text-sm text-fog">Microphone access was blocked. Allow it in your browser settings, or type your theory below.</p>;

  return (
    <div className="rounded-lg border border-cream/15 bg-ink/50 p-4">
      {state === "idle" && (
        <button type="button" onClick={start} className="btn btn-primary w-full !min-h-14">
          <span className="inline-block h-3 w-3 rounded-full bg-blood" /> Record your theory (up to 90 s)
        </button>
      )}
      {state === "recording" && (
        <button type="button" onClick={stop} className="btn w-full !min-h-14 bg-blood text-cream">
          <span className="inline-block h-3 w-3 animate-pulse rounded-sm bg-cream" /> Stop · 0:{String(secs).padStart(2, "0")} / 1:30
        </button>
      )}
      {state === "done" && url && (
        <div className="space-y-3">
          <audio controls src={url} className="w-full" />
          <button type="button" onClick={reset} className="btn btn-ghost btn-sm">Record again</button>
        </div>
      )}
    </div>
  );
}
