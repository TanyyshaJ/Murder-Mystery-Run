import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

const keyId = () => process.env.RAZORPAY_KEY_ID || "";
const keySecret = () => process.env.RAZORPAY_KEY_SECRET || "";
export const razorpayEnabled = () => Boolean(keyId() && keySecret());
export const razorpayKeyId = keyId;

function safeEq(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Creates an order on Razorpay. Amount is in paise. */
export async function createOrder(amountPaise: number, receipt: string, notes: Record<string, string>) {
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Basic " + Buffer.from(`${keyId()}:${keySecret()}`).toString("base64"),
    },
    body: JSON.stringify({ amount: amountPaise, currency: "INR", receipt: receipt.slice(0, 40), notes }),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || !j.id) throw new Error(j?.error?.description || "Couldn't start the payment. Try again.");
  return j as { id: string; amount: number; currency: string };
}

/** Signature sent back to the browser after a successful checkout. */
export function verifyCheckout(orderId: string, paymentId: string, signature: string) {
  const expected = createHmac("sha256", keySecret()).update(`${orderId}|${paymentId}`).digest("hex");
  return safeEq(expected, signature);
}

/** Signature on Razorpay's server-to-server webhook. */
export function verifyWebhook(rawBody: string, signature: string) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET || "";
  if (!secret) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  return safeEq(expected, signature);
}
