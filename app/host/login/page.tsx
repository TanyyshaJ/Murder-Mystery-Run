import Link from "next/link";
import { FormCard } from "@/components/FormCard";

export default function HostLogin() {
  return (
    <FormCard
      kicker="Hosts"
      title="Host sign in"
      endpoint="/api/host/login"
      redirect="/host"
      submit="Sign in"
      fields={[
        { name: "email", label: "Email", type: "email", autoComplete: "email" },
        { name: "password", label: "Password", type: "password", autoComplete: "current-password" },
      ]}
      footer={<>New here? <Link href="/host/signup" className="text-cream underline underline-offset-4">Create a host account</Link></>}
    />
  );
}
