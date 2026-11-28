import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { HQ } from "@/components/HQ";

export const dynamic = "force-dynamic";
export const metadata = { title: "Game Master HQ — STRIDE TRIBE" };

export default async function AdminPage() {
  const s = await getSession();
  if (s?.role !== "admin") redirect("/admin/login");
  return <HQ />;
}
