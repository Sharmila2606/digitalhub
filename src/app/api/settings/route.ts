import { getAuthenticatedSupabase } from "@/lib/supabase/auth-context";
import type { SettingsState } from "@/types";

const allowedCurrencies = new Set(["USD", "INR"]);
const allowedDateFormats = new Set(["MMM d, yyyy", "MM/dd/yyyy", "dd/MM/yyyy", "yyyy-MM-dd"]);
const settingsColumns = "workspace_name, default_currency, warning_threshold, date_format, dark_theme";
const notificationColumns = "renewal_notifications, status_notifications, email_alerts_enabled";

export async function GET() {
  const { supabase, user } = await getAuthenticatedSupabase();
  if (!user) return Response.json({ message: "Authentication required." }, { status: 401 });

  const { data, error } = await supabase
    .from("workspace_settings")
    .select(settingsColumns)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (error) {
    return Response.json({ message: error.message || "Could not load workspace settings." }, { status: 500 });
  }
  let settings = data;
  let optionalSettings: Record<string, unknown> | null = null;
  if (settings) {
    const optionalResult = await supabase
      .from("workspace_settings")
      .select(notificationColumns)
      .eq("owner_id", user.id)
      .maybeSingle();
    if (!optionalResult.error) optionalSettings = optionalResult.data;
  }
  if (!settings) {
    const { data: inserted, error: insertError } = await supabase
      .from("workspace_settings")
      .insert({
        owner_id: user.id,
        workspace_name: "My Workspace",
        default_currency: "USD",
        warning_threshold: 30,
        date_format: "MMM d, yyyy",
        dark_theme: false,
      })
      .select(settingsColumns)
      .single();

    if (insertError?.code === "23505") {
      const { data: existing, error: reloadError } = await supabase
        .from("workspace_settings")
        .select(settingsColumns)
        .eq("owner_id", user.id)
        .maybeSingle();
      if (reloadError || !existing) {
        return Response.json({ message: reloadError?.message || "Could not initialize workspace settings." }, { status: 500 });
      }
      settings = existing;
    } else if (insertError || !inserted) {
      return Response.json({ message: insertError?.message || "Could not initialize workspace settings." }, { status: 500 });
    } else {
      settings = inserted;
    }
  }

  return Response.json({
    workspaceName: settings.workspace_name || "My Workspace",
    currency: allowedCurrencies.has(settings.default_currency)
      ? settings.default_currency
      : "USD",
    warningThreshold: String(settings.warning_threshold ?? 30),
    dateFormat: settings.date_format || "MMM d, yyyy",
    darkTheme: settings.dark_theme === true,
    emailAlertsEnabled: optionalSettings?.email_alerts_enabled !== false,
    renewalNotifications: optionalSettings?.renewal_notifications !== false,
    statusNotifications: optionalSettings?.status_notifications !== false,
  });
}

export async function PUT(request: Request) {
  const { supabase, user } = await getAuthenticatedSupabase();
  if (!user) return Response.json({ message: "Authentication required." }, { status: 401 });

  let settings: SettingsState;
  try {
    settings = await request.json() as SettingsState;
  } catch {
    return Response.json({ message: "Request body must be valid JSON." }, { status: 400 });
  }
  const threshold = Number(settings.warningThreshold);
  const currency = settings.currency || "USD";
  if (!settings.workspaceName?.trim()) return Response.json({ message: "Workspace name is required." }, { status: 422 });
  if (!allowedCurrencies.has(currency)) return Response.json({ message: "Choose a supported currency." }, { status: 422 });
  if (!allowedDateFormats.has(settings.dateFormat)) return Response.json({ message: "Choose a supported date format." }, { status: 422 });
  if (!Number.isInteger(threshold) || threshold < 1 || threshold > 365) return Response.json({ message: "Renewal threshold must be between 1 and 365 days." }, { status: 422 });

  const displayName =
    typeof settings.displayName === "string" ? settings.displayName.trim() : "";
  const { error: profileError } = await supabase.auth.updateUser({
    data: { display_name: displayName },
  });
  if (profileError) return Response.json({ message: profileError.message || "Could not update your profile." }, { status: 400 });

  const { data, error } = await supabase
    .from("workspace_settings")
    .upsert({
      owner_id: user.id,
      workspace_name: settings.workspaceName.trim(),
      default_currency: currency,
      warning_threshold: threshold,
      date_format: settings.dateFormat,
      dark_theme: Boolean(settings.darkTheme),
      updated_at: new Date().toISOString(),
    })
    .select(settingsColumns)
    .single();
  if (error) return Response.json({ message: error.message || "Could not save workspace settings." }, { status: 500 });

  await supabase
    .from("workspace_settings")
    .update({
      renewal_notifications: Boolean(settings.renewalNotifications),
      status_notifications: Boolean(settings.statusNotifications),
      email_alerts_enabled: settings.emailAlertsEnabled !== false,
    })
    .eq("owner_id", user.id);

  return Response.json({
    workspaceName: data.workspace_name || "My Workspace",
    currency: allowedCurrencies.has(data.default_currency)
      ? data.default_currency
      : "USD",
    warningThreshold: String(data.warning_threshold ?? 30),
    dateFormat: data.date_format || "MMM d, yyyy",
    darkTheme: data.dark_theme === true,
    emailAlertsEnabled: settings.emailAlertsEnabled !== false,
    renewalNotifications: Boolean(settings.renewalNotifications),
    statusNotifications: Boolean(settings.statusNotifications),
  });
}