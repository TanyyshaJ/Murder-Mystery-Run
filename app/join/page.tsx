"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogoMark } from "@/components/Brand";

export default function Join() {
  const router = useRouter();
  const [code, setCode] = useState("");
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-5">
      <div className="w-full max-w-sm animate-rise text-center">
        <LogoMark size={64} className="mx-auto" />
        <h1 className="wordmark mt-6 text-3xl text-cream">Join a game</h1>
        <p className="mt-2 text-sm text-fog">Enter the 6-character code your host shared.</p>
        <form
          className="mt-6 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (code.trim().length === 6) router.push(`/e/${code.trim().toUpperCase()}`);
          }}
        >
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/[^a-z0-9]/gi, "").slice(0, 6))}
            className="field text-center font-display text-2xl font-extrabold uppercase tracking-[0.4em]"
            placeholder="ABC123"
            autoCapitalize="characters"
            autoComplete="off"
            inputMode="text"
          />
          <button className="btn btn-primary w-full" disabled={code.length !== 6}>Find my event</button>
        </form>
        <Link href="/" className="label mt-8 inline-block hover:text-cream">← Home</Link>
      </div>
    </main>
  );
}
