import { markPaidByRazorpay } from "@/lib/db";
import { body, fail, json, requireEventOwner, str } from "@/lib/http";
import { verifyCheckout } from "@/lib/razorpay";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  const r = await requireEventOwner((await params).id);
  if (!r) return fail("Not found", 404);
  const b = await body(req);
  const orderId = str(b.razorpay_order_id, 60);
  const paymentId = str(b.razorpay_payment_id, 60);
  const signature = str(b.razorpay_signature, 200);
  if (!orderId || !paymentId || !verifyCheckout(orderId, paymentId, signature)) return fail("We couldn't verify this payment. If money was taken, message us with your event code.", 400);
  const amount = r.ev.pendingOrder?.id === orderId ? r.ev.pendingOrder.amount : 0;
  const res = await markPaidByRazorpay(r.ev.id, { orderId, paymentId, amountPaise: amount, via: "checkout" });
  if (!res.ok) return fail("Payment received, but it was for an older version of your event. We'll sort it out — message us with your event code.", 409);
  return json({ ok: true });
}
