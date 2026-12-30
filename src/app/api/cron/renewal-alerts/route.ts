import { createClient } from "@supabase/supabase-js";
import {
  sendRenewalAlerts,
  type RenewalMailResult,
} from "@/lib/alerts/renewal-mailer";

export async function GET(request: Request) {
  const authorization = request.headers.get("authorization") ?? "";
  const secret = process.env.CRON_SECRET;
  if (!secret || authorization !== `Bearer ${secret}`) {
    return Response.json({ message: "Unauthorized cron request." }, { status: 401 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    return Response.json({ message: "Cron service configuration is missing." }, { status: 500 });
  }

  const supabase = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    const renewalAlerts = await sendRenewalAlerts(supabase);
    return Response.json({ renewalAlerts });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Renewal alert run failed.";
    console.error(`Renewal alert run failed: ${message}`);
    const renewalAlerts: RenewalMailResult = {
      configured: Boolean(process.env.RESEND_API_KEY && process.env.ALERT_FROM_EMAIL),
      emailsSent: 0,
      recordsAlerted: 0,
      failedUsers: 1,
      skippedUsers: 0,
      errors: [message],
    };
    return Response.json({ renewalAlerts }, { status: 500 });
  }
}