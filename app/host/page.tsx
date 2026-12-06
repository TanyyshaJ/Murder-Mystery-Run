import { redirect } from "next/navigation";
import { getGM } from "@/lib/auth";
import { HostDashboard } from "@/components/HostDashboard";

export const dynamic = "force-dynamic";

export default async function HostHome() {
  const gm = await getGM();
  if (gm?.role === "owner") redirect("/owner");
  if (gm?.role !== "host") redirect("/host/login");
  return <HostDashboard />;
}
