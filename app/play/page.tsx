import { redirect } from "next/navigation";
import { requireTeam } from "@/lib/http";
import { CaseRoom } from "@/components/CaseRoom";

export const dynamic = "force-dynamic";

export default async function Play() {
  if (!(await requireTeam())) redirect("/join");
  return <CaseRoom />;
}
