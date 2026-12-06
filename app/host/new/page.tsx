import { redirect } from "next/navigation";
import { getGM } from "@/lib/auth";
import { CASE_SUMMARIES } from "@/lib/cases";
import { EventSetup } from "@/components/EventSetup";

export default async function NewEvent() {
  const gm = await getGM();
  if (gm?.role !== "host" && gm?.role !== "owner") redirect("/host/login");
  return <EventSetup mode={gm.role === "owner" ? "owner" : "create"} cases={CASE_SUMMARIES} />;
}
