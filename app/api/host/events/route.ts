import { PLANS, type PlanId } from "@/lib/config";
import { createEvent, listHostEvents, listTeams, validCaseIds } from "@/lib/db";
import { body, fail, json, requireHost, str, validDate } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  const host = await requireHost();
  if (!host) return fail("Not signed in", 401);
  const events = await listHostEvents(host.id);
  const counts = await Promise.all(events.map(async (e) => (await listTeams(e.id)).length));
  return json({
    host: { name: host.name, email: host.email, club: host.club },
    events: events.map(({ cohostPinHash, ...e }, i) => ({ ...e, hasCohostPin: !!cohostPinHash, teams: counts[i] })),
  });
}

export async function POST(req: Request) {
  const host = await requireHost();
  if (!host) return fail("Not signed in", 401);
  const b = await body(req);
  const name = str(b.name, 80).trim();
  const date = str(b.date, 10);
  const plan = (str(b.plan, 10) in PLANS ? str(b.plan, 10) : "small") as PlanId;
  const caseIds = validCaseIds(b.caseIds);
  if (name.length < 3) return fail("Give your event a name.");
  if (!validDate(date)) return fail("Pick the event date.");
  if (caseIds.length < 1) return fail("Pick at least one case.");
  const ev = await createEvent({ hostId: host.id, name, date, plan, caseIds });
  return json({ id: ev.id });
}
