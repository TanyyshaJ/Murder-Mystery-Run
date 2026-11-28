import { AuthCard } from "@/components/AuthCard";

export const metadata = { title: "Game Master HQ — STRIDE TRIBE" };

export default function AdminLogin() {
  return (
    <AuthCard
      kicker="Restricted · Game Masters only"
      title="HQ access"
      intro="Enter your Game Master password to open the control room."
      endpoint="/api/auth/admin-login"
      redirect="/admin"
      submit="Unlock HQ"
      fields={[{ name: "password", label: "Password", type: "password", required: true, autoComplete: "current-password" }]}
    />
  );
}
