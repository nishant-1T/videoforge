import Razorpay from "razorpay";
import crypto from "crypto";

let _razorpay: Razorpay | undefined;

function getRazorpay(): Razorpay {
  if (!_razorpay) {
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      throw new Error("RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET must be set");
    }
    _razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }
  return _razorpay;
}

export const razorpay = new Proxy({} as Razorpay, {
  get(_, prop: string | symbol) {
    const client = getRazorpay();
    const value = (client as unknown as Record<string | symbol, unknown>)[prop];
    return typeof value === "function" ? (value as Function).bind(client) : value;
  },
});

// INR pricing in paise (1 INR = 100 paise)
const PLAN_PRICES_INR: Record<string, { monthly: number; annual: number }> = {
  starter: { monthly: 49900, annual: 39900 * 12 },
  pro: { monthly: 149900, annual: 119900 * 12 },
  business: { monthly: 499900, annual: 399900 * 12 },
};

export async function createRazorpayOrder({
  userId,
  planName,
  isAnnual,
  amountPaise,
  metadata,
}: {
  userId: string;
  planName: string;
  isAnnual: boolean;
  amountPaise?: number;
  metadata?: Record<string, unknown>;
}) {
  const amount =
    amountPaise ?? PLAN_PRICES_INR[planName]?.[isAnnual ? "annual" : "monthly"];

  if (!amount) {
    throw new Error(`No Razorpay price configured for plan: ${planName}`);
  }

  const order = await getRazorpay().orders.create({
    amount,
    currency: "INR",
    receipt: `order_${Date.now()}`,
    notes: {
      userId,
      planName,
      isAnnual: String(isAnnual),
      ...(metadata as Record<string, string>),
    },
  });

  return order;
}

export function verifyRazorpaySignature({
  orderId,
  paymentId,
  signature,
}: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  const body = `${orderId}|${paymentId}`;
  const expectedSignature = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
    .update(body)
    .digest("hex");

  return expectedSignature === signature;
}

export function verifyRazorpayWebhookSignature(
  body: string,
  signature: string
): boolean {
  const expectedSignature = crypto
    .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET!)
    .update(body)
    .digest("hex");

  return expectedSignature === signature;
}
