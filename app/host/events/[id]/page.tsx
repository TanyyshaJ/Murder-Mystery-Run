import { redirect } from "next/navigation";
import { CASE_SUMMARIES } from "@/lib/cases";
import { requireEventOwner } from "@/lib/http";
import { EventSetup } from "@/components/EventSetup";

export const dynamic = "force-dynamic";

export default async function ManageEvent({ params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id;
  const r = await requireEventOwner(id);
  if (!r) redirect("/host/login");
  return <EventSetup mode="edit" id={id} cases={CASE_SUMMARIES} isOwner={r.gm.role === "owner"} />;
}
