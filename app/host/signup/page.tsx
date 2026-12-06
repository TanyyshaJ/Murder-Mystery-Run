import Link from "next/link";
import { FormCard } from "@/components/FormCard";

export default function HostSignup() {
  return (
    <FormCard
      kicker="Host a game"
      title="Create your host account"
      intro="You'll be the Game Master: you create events, pick cases and release the evidence lap by lap."
      endpoint="/api/host/signup"
      redirect="/host/new"
      submit="Create account"
      fields={[
        { name: "name", label: "Your name", autoComplete: "name" },
        { name: "club", label: "Club or community", optional: true, placeholder: "e.g. Sunrise Runners Pune" },
        { name: "email", label: "Email", type: "email", autoComplete: "email" },
        { name: "password", label: "Password", type: "password", autoComplete: "new-password", hint: "At least 8 characters." },
      ]}
      confirm={{ name: "confirm", matches: "password", label: "Confirm password" }}
      footer={<>Already have an account? <Link href="/host/login" className="text-cream underline underline-offset-4">Sign in</Link></>}
    />
  );
}
