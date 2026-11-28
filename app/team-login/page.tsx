import Link from "next/link";
import { AuthCard } from "@/components/AuthCard";

export const metadata = { title: "Team sign in — STRIDE TRIBE" };

export default function TeamLogin() {
  return (
    <AuthCard
      kicker="Team leader"
      title="Sign in"
      intro="Use the team name and pass key you registered with."
      endpoint="/api/auth/team-login"
      redirect="/case"
      submit="Enter the case room"
      fields={[
        { name: "name", label: "Team name", required: true, autoComplete: "username" },
        { name: "password", label: "Pass key", type: "password", required: true, autoComplete: "current-password" },
      ]}
      footer={
        <>
          New team?{" "}
          <Link href="/register" className="text-cream underline underline-offset-4">
            Register here
          </Link>
          <br />
          <span className="mt-2 inline-block text-xs text-fog/70">Forgot your pass key? Find a Game Master at HQ.</span>
        </>
      }
    />
  );
}
