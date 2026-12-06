"use client";
import { useRouter } from "next/navigation";

export function LogoutButton({ which = "gm", to = "/" }: { which?: "gm" | "team"; to?: string }) {
  const router = useRouter();
  return (
    <button
      className="btn btn-ghost btn-sm"
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ which }) });
        router.replace(to);
        router.refresh();
      }}
    >
      Sign out
    </button>
  );
}
