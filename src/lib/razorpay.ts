"use client";

import { post } from "./api";

export interface CheckoutOrder {
  transactionId: string;
  orderId: string;
  amount: number;
  currency: string;
  keyId: string | null;
  name: string;
  description: string;
}

declare global {
  interface Window {
    Razorpay?: new (opts: Record<string, unknown>) => { open: () => void; on: (ev: string, cb: (r: any) => void) => void };
  }
}

let loader: Promise<void> | null = null;
function loadScript() {
  if (window.Razorpay) return Promise.resolve();
  loader ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      loader = null;
      reject(new Error("Could not load the payment window. Check your connection and try again."));
    };
    document.body.appendChild(s);
  });
  return loader;
}

/**
 * Opens Razorpay Checkout for a server-created order. The success callback only forwards the
 * signed response to the backend, which verifies the signature; the webhook is the source of truth.
 */
export async function payWithRazorpay(order: CheckoutOrder, prefill: { email?: string; name?: string }) {
  if (!order.keyId) throw new Error("Online payments are not configured yet. Please contact support.");
  await loadScript();
  return new Promise<{ verified: boolean }>((resolve, reject) => {
    const rz = new window.Razorpay!({
      key: order.keyId,
      order_id: order.orderId,
      amount: order.amount,
      currency: order.currency,
      name: "KickOff Arena",
      description: order.description,
      prefill,
      theme: { color: "#2bf07f" },
      modal: { ondismiss: () => reject(new Error("Payment cancelled")) },
      handler: async (r: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
        try {
          await post("/payments/verify", { orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature });
          resolve({ verified: true });
        } catch (err) {
          reject(err);
        }
      },
    });
    rz.on("payment.failed", (r: { error?: { description?: string } }) => reject(new Error(r.error?.description ?? "Payment failed")));
    rz.open();
  });
}
