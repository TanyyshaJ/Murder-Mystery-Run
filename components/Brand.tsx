import Link from "next/link";
import { BRAND } from "@/lib/config";

/** Magnifying glass over two footprints: running + detective work. */
export function LogoMark({ size = 40, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden>
      <rect width="64" height="64" rx="14" fill="#111316" stroke="rgba(238,230,211,.15)" />
      <circle cx="27" cy="27" r="14" fill="none" stroke="#f2c230" strokeWidth="5" />
      <path d="M37 37l12 12" stroke="#f2c230" strokeWidth="7" strokeLinecap="round" />
      <ellipse cx="24" cy="24" rx="3" ry="4.5" fill="#eee6d3" />
      <ellipse cx="30.5" cy="31" rx="3" ry="4.5" fill="#eee6d3" />
    </svg>
  );
}

export function TopBar({ right, sub, home = "/" }: { right?: React.ReactNode; sub?: string; home?: string }) {
  return (
    <header className="sticky top-0 z-40 border-b border-cream/10 bg-ink/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link href={home} className="flex min-w-0 items-center gap-3">
          <LogoMark size={36} />
          <div className="min-w-0 leading-tight">
            <div className="wordmark truncate text-sm text-cream">{BRAND.name}</div>
            {sub && <div className="label truncate !text-[0.6rem]">{sub}</div>}
          </div>
        </Link>
        <div className="flex shrink-0 items-center gap-2">{right}</div>
      </div>
    </header>
  );
}

export function LapTrack({ unlocked, total = 5, compact = false }: { unlocked: number; total?: number; compact?: boolean }) {
  return (
    <div className="flex items-center gap-1.5" aria-label={`${unlocked} of ${total} chapters released`}>
      {Array.from({ length: total }, (_, i) => {
        const done = i < unlocked;
        const next = i === unlocked;
        return (
          <div
            key={i}
            className={`flex items-center justify-center rounded-full border font-display text-[0.7rem] font-extrabold italic ${
              compact ? "h-6 w-6" : "h-9 w-9"
            } ${done ? "border-tape bg-tape text-black" : next ? "animate-pulse-ring border-cream/60 text-cream" : "border-cream/15 text-cream/30"}`}
          >
            {i + 1}
          </div>
        );
      })}
    </div>
  );
}

export function DifficultyPill({ d }: { d: string }) {
  return <span className={`pill pill-${d.toLowerCase()}`}>{d}</span>;
}
