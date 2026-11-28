import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <span className="stamp text-blood">Missing</span>
      <h1 className="wordmark mt-6 text-3xl text-cream">This page went cold</h1>
      <p className="mt-2 text-sm text-fog">No trace of it in the files.</p>
      <Link href="/" className="btn btn-ghost mt-8">Back to the start line</Link>
    </main>
  );
}
