import { markPaidByRazorpay, recordPayment } from "@/lib/db";
import { verifyWebhook } from "@/lib/razorpay";

/** Backup path: activates the event even if the host closed the tab before checkout finished. */
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifyWebhook(raw, req.headers.get("x-razorpay-signature") || "")) return new Response("bad signature", { status: 400 });
  type Notes = Record<string, string> | unknown[] | undefined;
  let evt: {
    event?: string;
    payload?: {
      payment?: { entity?: { id: string; order_id: string; amount: number; notes?: Notes } };
      order?: { entity?: { id: string; notes?: Notes } };
    };
  };
  try {
    evt = JSON.parse(raw);
  } catch {
    return new Response("bad json", { status: 400 });
  }
  const p = evt.payload?.payment?.entity;
  if ((evt.event === "payment.captured" || evt.event === "order.paid") && p?.order_id) {
    const pick = (n: Notes) => (n && !Array.isArray(n) ? (n as Record<string, string>).eventId : undefined);
    const eventId = pick(p.notes) || pick(evt.payload?.order?.entity?.notes);
    if (eventId) await markPaidByRazorpay(eventId, { orderId: p.order_id, paymentId: p.id, amountPaise: p.amount, via: "webhook" });
    else await recordPayment({ at: Date.now(), eventId: "", eventName: "(unknown)", hostId: "", amount: p.amount / 100, orderId: p.order_id, paymentId: p.id, via: "webhook", ok: false, note: "Payment without an event id" });
  }
  return new Response("ok");
}
