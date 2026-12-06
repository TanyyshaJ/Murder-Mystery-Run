import { redirect } from "next/navigation";
import { requireGM } from "@/lib/http";
import { HQ } from "@/components/HQ";

export const dynamic = "force-dynamic";

export default async function HQPage({ params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id;
  const r = await requireGM(id);
  if (!r) redirect(`/hq/login`);
  return <HQ id={id} />;
}
