import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

type ConsultationNotice = { id: string; name: string; email: string; businessName: string; topic: string; preferredDate: string; preferredTime: string };
const recipient = "purityofheartsllc@gmail.com";
const dashboard = "https://gettothef.com/dashboard/admin/consultations";

// Send a transactional notification only after the inquiry is stored.
// Full private messages, phone numbers and other details stay in the protected dashboard.
export async function notifySusan(input: ConsultationNotice): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.CONSULTATION_NOTIFICATION_FROM;
  if (!key || !from || process.env.VERCEL_ENV !== "production") return false;
  const admin = createAdminClient();
  const oneHour = new Date(Date.now() - 3600000).toISOString();
  const oneDay = new Date(Date.now() - 86400000).toISOString();
  // Public inquiries remain saved even if traffic would overwhelm the notification inbox.
  const [hour, day, sender] = await Promise.all([
    admin.from("consultation_requests").select("id", { count:"exact", head:true }).gte("created_at",oneHour),
    admin.from("consultation_requests").select("id", { count:"exact", head:true }).gte("created_at",oneDay),
    admin.from("consultation_requests").select("id", { count:"exact", head:true }).eq("email",input.email).gte("created_at",oneHour),
  ]);
  if (hour.error || day.error || sender.error || (hour.count ?? 31)>30 || (day.count ?? 91)>90 || (sender.count ?? 4)>3) {
    console.warn("Consultation notification rate limited or unavailable", input.id);
    return false;
  }
  const payload = JSON.stringify({
    from, to:[recipient], subject:"New consultation inquiry — Purity of Hearts",
    text: [
      "A new consultation inquiry has been received.",
      "Name: "+input.name, "Business: "+(input.businessName || "Not provided"),
      "Focus: "+input.topic, "Preferred date: "+(input.preferredDate || "Not specified"),
      "Preferred time: "+(input.preferredTime || "Not specified"),
      "Open the protected admin dashboard to review contact information and the full inquiry: "+dashboard,
    ].join("\n\n"),
  });
  for (let attempt=0; attempt<2; attempt++) {
    try {
      const response = await fetch("https://api.resend.com/emails",{
        method:"POST", headers:{ Authorization:"Bearer "+key, "Content-Type":"application/json", "Idempotency-Key":"consultation/"+input.id },
        body:payload, signal:AbortSignal.timeout(4500),
      });
      if (response.ok) return true;
      if (response.status!==429 && response.status<500) {
        console.warn("Consultation notification rejected", input.id, response.status);
        return false;
      }
    } catch {
      // Retrying with the same key prevents duplicate emails after a network timeout.
    }
    if (attempt===0) await new Promise(resolve=>setTimeout(resolve,300));
  }
  console.warn("Consultation notification not sent; request remains saved", input.id);
  return false;
}
