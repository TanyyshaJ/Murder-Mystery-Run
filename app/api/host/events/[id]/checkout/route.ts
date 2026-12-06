import { BRAND, eventPrice } from "@/lib/config";
import { getHost, saveEvent } from "@/lib/db";
import { fail, json, requireEventOwner } from "@/lib/http";
import { createOrder, razorpayEnabled, razorpayKeyId } from "@/lib/razorpay";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(_: Request, { params }: Ctx) {
  const r = await requireEventOwner((await params).id);
  if (!r) return fail("Not found", 404);
  if (!razorpayEnabled()) return fail("Online payments aren't switched on yet.", 503);
  const ev = r.ev;
  if (ev.payment.state !== "unpaid") return fail("This event is already active.", 409);
  const amount = eventPrice(ev.plan, ev.caseIds.length) * 100;
  // Reuse the open order if nothing changed, so a retried checkout doesn't create duplicates.
  let orderId = ev.pendingOrder?.amount === amount ? ev.pendingOrder.id : "";
  if (!orderId) {
    let order;
    try {
      order = await createOrder(amount, `ev_${ev.code}_${Date.now().toString(36)}`, { eventId: ev.id, code: ev.code });
    } catch (e) {
      return fail((e as Error).message || "Couldn't reach the payment provider. Try again in a minute.", 502);
    }
    orderId = order.id;
    ev.pendingOrder = { id: order.id, amount, createdAt: Date.now() };
    await saveEvent(ev);
  }
  const host = r.gm.role === "host" ? await getHost(r.gm.hostId) : null;
  return json({
    key: razorpayKeyId(),
    orderId,
    amount,
    name: BRAND.name,
    description: `${ev.name} · ${ev.caseIds.length} cases`,
    prefill: { name: host?.name ?? "", email: host?.email ?? "" },
  });
}
