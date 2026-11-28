import Link from "next/link";
import { AuthCard } from "@/components/AuthCard";

export const metadata = { title: "Register your team — STRIDE TRIBE" };

export default function Register() {
  return (
    <AuthCard
      kicker="New investigation team"
      title="Register your team"
      intro="Pick a team name and a pass key. Your team leader signs in with these on race day to open each new piece of evidence."
      endpoint="/api/auth/register"
      redirect="/case"
      submit="Open our case file"
      fields={[
        { name: "name", label: "Team name", required: true, placeholder: "e.g. The Night Striders", autoComplete: "off" },
        { name: "leader", label: "Team leader", required: true, placeholder: "Full name", autoComplete: "name" },
        { name: "members", label: "Team members", textarea: true, placeholder: "Names of everyone running with you" },
        {
          name: "password",
          label: "Pass key",
          type: "password",
          required: true,
          autoComplete: "new-password",
          hint: "At least 4 characters. Share it only with your team.",
        },
      ]}
      confirmField={{ name: "confirm", matches: "password", label: "Confirm pass key" }}
      footer={
        <>
          Already registered?{" "}
          <Link href="/team-login" className="text-cream underline underline-offset-4">
            Sign in
          </Link>
        </>
      }
    />
  );
}
