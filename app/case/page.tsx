import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getTeam } from "@/lib/game";
import { CaseRoom } from "@/components/CaseRoom";

export const dynamic = "force-dynamic";
export const metadata = { title: "Case room — STRIDE TRIBE" };

export default async function CasePage() {
  const s = await getSession();
  if (s?.role === "admin") redirect("/admin");
  if (s?.role !== "team" || !(await getTeam(s.teamId))) redirect("/team-login");
  return <CaseRoom />;
}
