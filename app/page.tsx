import Link from "next/link";
import { Logo } from "@/components/Brand";

export default function Home() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-5 py-12">
      <div className="w-full max-w-md animate-rise text-center">
        <Logo size={112} className="mx-auto" />
        <p className="label mt-7">Case file 001 · Open investigation</p>
        <h1 className="wordmark mt-3 animate-flicker text-[2.6rem] leading-[0.95] text-cream sm:text-6xl">
          Murder
          <br />
          Mystery Run
        </h1>
        <p className="mx-auto mt-5 max-w-sm text-[0.95rem] leading-relaxed text-fog">
          Five chapters. Five laps. HQ releases the next piece of evidence only when your team crosses the line.
        </p>

        <div className="mt-9 space-y-3">
          <Link href="/register" className="btn btn-primary w-full !min-h-14 text-base">
            Register your team
          </Link>
          <Link href="/team-login" className="btn btn-ghost w-full !min-h-14 text-base">
            Team leader sign in
          </Link>
          <Link href="/admin/login" className="label inline-flex min-h-11 items-center justify-center hover:text-cream">
            Game master HQ →
          </Link>
        </div>

        <div className="mt-10 flex items-center justify-center gap-3 text-fog/50">
          <span className="h-px w-10 bg-current" />
          <span className="label !text-[0.6rem]">Run together · Solve together</span>
          <span className="h-px w-10 bg-current" />
        </div>
      </div>
    </main>
  );
}
