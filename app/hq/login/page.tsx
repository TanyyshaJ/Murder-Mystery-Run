import { FormCard } from "@/components/FormCard";

export default function CohostLogin() {
  return (
    <FormCard
      kicker="Co-hosts"
      title="Game Master sign in"
      intro="Your host shares the event's join code and a 6-digit co-host PIN from their event page."
      endpoint="/api/hq/login"
      redirect="/hq/:id"
      submit="Open HQ"
      fields={[
        { name: "code", label: "Event code", upper: true, autoComplete: "off" },
        { name: "pin", label: "Co-host PIN", type: "password", autoComplete: "off" },
      ]}
    />
  );
}
