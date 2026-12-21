import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { courseStripeClient, courseStripeConfigured, fulfillAnnualCheckout } from "@/lib/course/annual-access";
import { rejectUntrustedOrigin } from "@/lib/security/request";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const originError = rejectUntrustedOrigin(request);
  if (originError) return originError;
  if (!courseStripeConfigured()) return NextResponse.json({ error: "Course activation is not configured." }, { status: 503 });
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    const body = await request.json().catch(() => ({}));
    if (typeof body.session_id !== "string" || !body.session_id.startsWith("cs_")) return NextResponse.json({ error: "Invalid checkout session." }, { status: 400 });
    const expiresAt = await fulfillAnnualCheckout(courseStripeClient(), body.session_id, user.id);
    if (!expiresAt || Date.parse(expiresAt) <= Date.now()) return NextResponse.json({ error: "Payment has not been verified for active course access. If you paid, contact Susan." }, { status: 403 });
    return NextResponse.json({ activated: true, expires_at: expiresAt }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Course activation failed:", error instanceof Error ? error.message : "Unknown");
    return NextResponse.json({ error: "Unable to verify course access. If you paid, please contact Susan." }, { status: 500 });
  }
}
