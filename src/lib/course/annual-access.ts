import "server-only";
import Stripe from "stripe";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";

export const COURSE_PRODUCT = "purity-course-annual";
export const COURSE_PRICE_CENTS = 20000;
export const COURSE_CURRENCY = "usd";
export const COURSE_ACCESS_MONTHS = 12;

type AnnualAccess = {
  stripe_session_id: string;
  stripe_payment_intent_id: string | null;
  status: string;
  expires_at: string;
  last_verified_at: string | null;
};

export function courseStripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

// Never accept payments unless access activation is also configured.
export function courseCheckoutConfigured() {
  const key = process.env.STRIPE_SECRET_KEY || "";
  if (!process.env.STRIPE_WEBHOOK_SECRET || !process.env.SUPABASE_SECRET_KEY || !key) return false;
  if (process.env.VERCEL_ENV === "production") return process.env.COURSE_CHECKOUT_ENABLED === "true" && /^(sk|rk)_live_/.test(key);
  return /^(sk|rk)_test_/.test(key);
}

export function courseStripeClient() {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error("Stripe is not configured.");
  return new Stripe(process.env.STRIPE_SECRET_KEY);
}

// The webhook and authenticated return page share this exact fulfillment path.
export async function fulfillAnnualCheckout(stripe: Stripe, sessionId: string, expectedUserId?: string): Promise<string | null> {
  const session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ["payment_intent.latest_charge"] });
  const userId = session.client_reference_id;
  if (session.metadata?.access_product !== COURSE_PRODUCT || session.mode !== "payment" ||
      !userId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId) ||
      session.metadata.supabase_user_id !== userId || (expectedUserId && expectedUserId !== userId) ||
      session.amount_total !== COURSE_PRICE_CENTS || session.currency?.toLowerCase() !== COURSE_CURRENCY) {
    throw new Error("Course checkout ownership or amount verification failed.");
  }
  if (session.payment_status !== "paid") return null;
  const payment = typeof session.payment_intent === "string" ? null : session.payment_intent;
  const charge = payment && typeof payment.latest_charge !== "string" ? payment.latest_charge : null;
  if (!payment || !charge || payment.status !== "succeeded" || !charge.paid || !charge.captured) throw new Error("Course charge not verified.");
  if (charge.disputed || charge.refunded || charge.amount_refunded >= COURSE_PRICE_CENTS) return null;
  const { data, error } = await createAdminClient().rpc("fulfill_verified_annual_course", {
    p_user_id: userId, p_session_id: session.id, p_payment_id: payment.id,
    p_paid_at: new Date(charge.created * 1000).toISOString(), p_amount: COURSE_PRICE_CENTS, p_currency: COURSE_CURRENCY,
  });
  if (error) throw error;
  return typeof data === "string" ? data : null;
}

export async function revokeAnnualPayment(paymentId: string) {
  const { error } = await createAdminClient().rpc("revoke_verified_annual_course", { p_payment_id: paymentId });
  if (error) throw error;
}

export async function getAnnualCourseAccess(supabase: SupabaseClient, userId: string): Promise<AnnualAccess | null> {
  const { data, error } = await supabase
    .from("annual_course_access")
    .select("stripe_session_id, stripe_payment_intent_id, status, expires_at, last_verified_at")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    console.error("Unable to read annual course access.", error.message);
    return null;
  }

  return (data as AnnualAccess | null) ?? null;
}

export function annualAccessIsActive(access: AnnualAccess | null | undefined) {
  if (!access || access.status !== "active") return false;
  const expires = Date.parse(access.expires_at);
  return Number.isFinite(expires) && expires > Date.now();
}

export async function reconcileAnnualCourseAccess(
  supabase: SupabaseClient,
  userId: string,
): Promise<void> {
  if (!courseStripeConfigured()) return;

  const access = await getAnnualCourseAccess(supabase, userId);
  if (!annualAccessIsActive(access) || !access) return;

  const lastVerified = access.last_verified_at ? Date.parse(access.last_verified_at) : 0;
  if (Number.isFinite(lastVerified) && Date.now() - lastVerified < 12 * 60 * 60 * 1000) return;

  try {
    const stripe = courseStripeClient();
    const session = await stripe.checkout.sessions.retrieve(access.stripe_session_id, {
      expand: ["payment_intent.latest_charge"],
    });

    const payment = typeof session.payment_intent === "string" ? null : session.payment_intent;
    const charge = payment && typeof payment.latest_charge !== "string" ? payment.latest_charge : null;
    const revoked =
      session.payment_status !== "paid" ||
      Boolean(charge?.disputed) ||
      Boolean(charge?.refunded) ||
      (typeof charge?.amount_refunded === "number" && charge.amount_refunded >= COURSE_PRICE_CENTS);

    if (revoked && access.stripe_payment_intent_id) {
      await revokeAnnualPayment(access.stripe_payment_intent_id);
      return;
    }
    if (!charge || !payment || payment.status !== "succeeded") return;
    const { error } = await createAdminClient().from("annual_course_access")
      .update({ last_verified_at: new Date().toISOString() })
      .eq("user_id", userId).eq("stripe_session_id", access.stripe_session_id).eq("status", "active");
    if (error) console.error("Course access reconciliation failed.", error.message);
  } catch (error) {
    console.error("Stripe course access verification failed.", error instanceof Error ? error.message : "Unknown");
  }
}
