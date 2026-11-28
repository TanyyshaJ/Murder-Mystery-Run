import Link from "next/link";
import Image from "next/image";

export function Logo({ size = 96, className = "" }: { size?: number; className?: string }) {
  return (
    <Image
      src="/stride-tribe-logo.jpg"
      alt="STRIDE TRIBE logo"
      width={size}
      height={size}
      priority
      className={`rounded-xl border border-cream/15 object-cover shadow-[0_20px_50px_-15px_rgba(0,0,0,0.8)] ${className}`}
    />
  );
}

export function TopBar({ right, sub }: { right?: React.ReactNode; sub?: string }) {
  return (
    <header className="sticky top-0 z-40 border-b border-cream/10 bg-ink/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link href="/" className="flex min-w-0 items-center gap-3">
          <Logo size={36} className="!rounded-md" />
          <div className="min-w-0 leading-tight">
            <div className="wordmark truncate text-sm text-cream">Stride Tribe</div>
            {sub && <div className="label truncate !text-[0.6rem]">{sub}</div>}
          </div>
        </Link>
        <div className="flex shrink-0 items-center gap-2">{right}</div>
      </div>
    </header>
  );
}

/** The five-lap track. Each lap releases one chapter. */
export function LapTrack({ unlocked, total = 5, compact = false }: { unlocked: number; total?: number; compact?: boolean }) {
  return (
    <div className="flex items-center gap-1.5" aria-label={`${unlocked} of ${total} chapters released`}>
      {Array.from({ length: total }, (_, i) => {
        const done = i < unlocked;
        const next = i === unlocked;
        return (
          <div
            key={i}
            className={`relative flex items-center justify-center rounded-full border font-display text-[0.7rem] font-extrabold italic transition-colors ${
              compact ? "h-6 w-6" : "h-9 w-9"
            } ${
              done
                ? "border-cream bg-cream text-navy"
                : next
                  ? "border-cream/60 text-cream animate-pulse-ring"
                  : "border-cream/15 text-cream/30"
            }`}
          >
            {i + 1}
          </div>
        );
      })}
    </div>
  );
}
