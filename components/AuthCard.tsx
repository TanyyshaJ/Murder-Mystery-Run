"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Logo } from "./Brand";

export type FieldDef = {
  name: string;
  label: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
  textarea?: boolean;
  autoComplete?: string;
  hint?: string;
};

export function AuthCard({
  kicker,
  title,
  intro,
  fields,
  submit,
  endpoint,
  redirect,
  footer,
  confirmField,
}: {
  kicker: string;
  title: string;
  intro: string;
  fields: FieldDef[];
  submit: string;
  endpoint: string;
  redirect: string;
  footer?: React.ReactNode;
  confirmField?: { name: string; matches: string; label: string };
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (confirmField && data[confirmField.name] !== data[confirmField.matches]) {
      setError("The pass keys don't match.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Something went wrong. Try again.");
      router.replace(redirect);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  const all = confirmField
    ? [...fields, { name: confirmField.name, label: confirmField.label, type: "password", required: true, autoComplete: "new-password" }]
    : fields;

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-5 py-10">
      <div className="w-full max-w-md animate-rise">
        <Link href="/" className="label mb-6 inline-flex min-h-11 items-center hover:text-cream">
          ← Back
        </Link>
        <div className="card p-6 sm:p-8">
          <div className="flex items-center gap-4">
            <Logo size={56} />
            <div>
              <p className="label">{kicker}</p>
              <h1 className="wordmark mt-1 text-2xl text-cream">{title}</h1>
            </div>
          </div>
          <p className="mt-5 text-sm leading-relaxed text-fog">{intro}</p>
          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            {all.map((f) => (
              <label key={f.name} className="block">
                <span className="label mb-1.5 block !text-bone">
                  {f.label}
                  {!f.required && <span className="ml-1 normal-case tracking-normal text-fog/60">(optional)</span>}
                </span>
                {"textarea" in f && f.textarea ? (
                  <textarea name={f.name} rows={3} placeholder={f.placeholder} className="field !min-h-24" />
                ) : (
                  <input
                    name={f.name}
                    type={f.type ?? "text"}
                    required={f.required}
                    placeholder={"placeholder" in f ? f.placeholder : undefined}
                    autoComplete={f.autoComplete}
                    className="field"
                  />
                )}
                {"hint" in f && f.hint && <span className="mt-1 block text-xs text-fog/70">{f.hint}</span>}
              </label>
            ))}
            {error && (
              <p role="alert" className="rounded-md border border-blood/50 bg-blood/15 px-3 py-2 text-sm text-cream">
                {error}
              </p>
            )}
            <button type="submit" disabled={busy} className="btn btn-primary w-full">
              {busy ? "Checking records…" : submit}
            </button>
          </form>
        </div>
        {footer && <div className="mt-5 text-center text-sm text-fog">{footer}</div>}
      </div>
    </main>
  );
}
