"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogoMark } from "./Brand";

export type Field = {
  name: string;
  label: string;
  type?: string;
  placeholder?: string;
  optional?: boolean;
  textarea?: boolean;
  autoComplete?: string;
  hint?: string;
  defaultValue?: string;
  hidden?: boolean;
  upper?: boolean;
};

/** One form for every sign-in / sign-up screen. `redirect` may contain ":id" (filled from the response). */
export function FormCard({
  kicker,
  title,
  intro,
  fields,
  submit,
  endpoint,
  redirect,
  footer,
  confirm,
  back = "/",
}: {
  kicker: string;
  title: string;
  intro?: string;
  fields: Field[];
  submit: string;
  endpoint: string;
  redirect: string;
  footer?: React.ReactNode;
  confirm?: { name: string; matches: string; label: string };
  back?: string;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (confirm && data[confirm.name] !== data[confirm.matches]) return setError("The passwords don't match.");
    setBusy(true);
    try {
      const res = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "Something went wrong. Try again.");
      router.replace(redirect.replace(":id", j.id ?? ""));
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  const all: Field[] = confirm ? [...fields, { name: confirm.name, label: confirm.label, type: "password", autoComplete: "new-password" }] : fields;

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-5 py-10">
      <div className="w-full max-w-md animate-rise">
        <Link href={back} className="label mb-6 inline-flex min-h-11 items-center hover:text-cream">← Back</Link>
        <div className="card p-6 sm:p-8">
          <div className="flex items-center gap-4">
            <LogoMark size={52} />
            <div>
              <p className="label">{kicker}</p>
              <h1 className="wordmark mt-1 text-2xl text-cream">{title}</h1>
            </div>
          </div>
          {intro && <p className="mt-5 text-sm leading-relaxed text-fog">{intro}</p>}
          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            {all.map((f) =>
              f.hidden ? (
                <input key={f.name} type="hidden" name={f.name} defaultValue={f.defaultValue} />
              ) : (
                <label key={f.name} className="block">
                  <span className="label mb-1.5 block !text-bone">
                    {f.label}
                    {f.optional && <span className="ml-1 normal-case tracking-normal text-fog/60">(optional)</span>}
                  </span>
                  {f.textarea ? (
                    <textarea name={f.name} rows={3} placeholder={f.placeholder} className="field !min-h-24" defaultValue={f.defaultValue} />
                  ) : (
                    <input
                      name={f.name}
                      type={f.type ?? "text"}
                      required={!f.optional}
                      placeholder={f.placeholder}
                      autoComplete={f.autoComplete}
                      defaultValue={f.defaultValue}
                      className={`field ${f.upper ? "uppercase tracking-[0.3em]" : ""}`}
                    />
                  )}
                  {f.hint && <span className="mt-1 block text-xs text-fog/70">{f.hint}</span>}
                </label>
              ),
            )}
            {error && <p role="alert" className="rounded-md border border-blood/50 bg-blood/15 px-3 py-2 text-sm text-cream">{error}</p>}
            <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? "Checking…" : submit}</button>
          </form>
        </div>
        {footer && <div className="mt-5 text-center text-sm text-fog">{footer}</div>}
      </div>
    </main>
  );
}
