import { getGM } from "@/lib/auth";
import { FormCard } from "@/components/FormCard";
import { OwnerConsole } from "@/components/OwnerConsole";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default async function Owner() {
  const gm = await getGM();
  if (gm?.role === "owner") return <OwnerConsole />;
  return (
    <FormCard
      kicker="Private"
      title="Owner access"
      endpoint="/api/owner/login"
      redirect="/owner"
      submit="Enter"
      fields={[{ name: "password", label: "Password", type: "password", autoComplete: "current-password" }]}
    />
  );
}
