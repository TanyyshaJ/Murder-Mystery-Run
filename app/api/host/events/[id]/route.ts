import { PLANS, type PlanId } from "@/lib/config";
import { CASE_SUMMARIES } from "@/lib/cases";
import { deleteEvent, eventStarted, listTeams, saveEvent, setCohostPin, validCaseIds } from "@/lib/db";
import { body, fail, json, requireEventOwner, str, validDate } from "@/lib/http";
import { razorpayEnabled } from "@/lib/razorpay";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Ctx) {
  const r = await requireEventOwner((await params).id);
  if (!r) return fail("Not found", 404);
  const { cohostPinHash, ...ev } = r.ev;
  return json({
    event: { ...ev, hasCohostPin: !!cohostPinHash },
    teams: (await listTeams(ev.id)).length,
    started: await eventStarted(r.ev),
    cases: CASE_SUMMARIES,
    payTo: { upi: process.env.PAYMENT_UPI_ID || "", whatsapp: process.env.CONTACT_WHATSAPP || "", razorpay: razorpayEnabled() },
  });
}

export async function PATCH(req: Request, { params }: Ctx) {
  const r = await requireEventOwner((await params).id);
  if (!r) return fail("Not found", 404);
  const ev = r.ev;
  const b = await body(req);
  if (b.newPin === true) return json({ pin: await setCohostPin(ev) });
  if (typeof b.name === "string" && b.name.trim().length >= 3) ev.name = str(b.name, 80).trim();
  if (typeof b.date === "string" && validDate(b.date)) ev.date = b.date;
  const paid = ev.payment.state !== "unpaid";
  const before = `${ev.plan}|${ev.caseIds.join(",")}`;
  // Plan and cases change the price, so they're locked once paid (owner can still change them).
  if (!paid || r.gm.role === "owner") {
    if (typeof b.plan === "string" && b.plan in PLANS) ev.plan = b.plan as PlanId;
    if (Array.isArray(b.caseIds)) {
      const ids = validCaseIds(b.caseIds);
      if (!ids.length) return fail("Keep at least one case.");
      if (await eventStarted(ev)) return fail("Cases are locked once the first chapter has gone out.");
      ev.caseIds = ids;
      if (ev.assignment !== "auto" && !ids.includes(ev.assignment)) ev.assignment = "auto";
    }
  } else if (b.plan !== undefined || b.caseIds !== undefined) {
    return fail("This event is paid for. Message us to change its plan or cases.", 403);
  }
  // A changed price invalidates any checkout that was already started.
  if (`${ev.plan}|${ev.caseIds.join(",")}` !== before) ev.pendingOrder = null;
  await saveEvent(ev);
  return json({ ok: true });
}

export async function DELETE(_: Request, { params }: Ctx) {
  const r = await requireEventOwner((await params).id);
  if (!r) return fail("Not found", 404);
  if (r.gm.role !== "owner" && r.ev.payment.state !== "unpaid") return fail("Paid events can't be deleted. Message us.", 403);
  await deleteEvent(r.ev);
  return json({ ok: true });
}
