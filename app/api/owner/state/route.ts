import { CASE_SUMMARIES } from "@/lib/cases";
import { getPayments, listEvents, listHosts, listTeams, publicHost } from "@/lib/db";
import { razorpayEnabled } from "@/lib/razorpay";
import { fail, json, requireOwner } from "@/lib/http";
import { usingRedis } from "@/lib/kv";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await requireOwner())) return fail("Not signed in", 401);
  const [hosts, events, payments] = await Promise.all([listHosts(), listEvents(), getPayments()]);
  const teamCounts = await Promise.all(events.map(async (e) => (await listTeams(e.id)).length));
  const revenue = events.filter((e) => e.payment.state === "paid").reduce((s, e) => s + e.payment.amount, 0);
  return json({
    hosts: hosts.map(publicHost),
    events: events.map(({ cohostPinHash: _c, pendingOrder: _o, ...e }, i) => ({ ...e, teams: teamCounts[i] })),
    revenue,
    payments,
    cases: CASE_SUMMARIES,
    health: {
      storage: usingRedis ? "redis" : "local",
      production: process.env.NODE_ENV === "production",
      paymentDetails: Boolean(process.env.PAYMENT_UPI_ID) || razorpayEnabled(),
      razorpay: razorpayEnabled(),
      webhook: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),
    },
  });
}
