import { getAuthenticatedSupabase } from "@/lib/supabase/auth-context";
import type { SettingsState } from "@/types";

const allowedCurrencies = new Set(["USD", "CAD", "EUR", "GBP", "AUD"]);
const allowedDateFormats = new Set(["MMM d, yyyy", "MM/dd/yyyy", "dd/MM/yyyy", "yyyy-MM-dd"]);

export async function GET() {
  const { supabase, user } = await getAuthenticatedSupabase();
  if (!user) return Response.json({ message: "Authentication required." }, { status: 401 });

  const { data, error } = await supabase
    .from("workspace_settings")
    .select("workspace_name, default_currency, warning_threshold, date_format, dark_theme")
    .eq("owner_id", user.id)
    .maybeSingle();
  if (error) return Response.json({ message: "Could not load workspace settings." }, { status: 500 });
  if (!data) return Response.json(null);

  return Response.json({
    workspaceName: data.workspace_name,
    currency: data.default_currency,
    warningThreshold: String(data.warning_threshold),
    dateFormat: data.date_format,
    darkTheme: data.dark_theme,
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
  if (!settings.workspaceName?.trim()) return Response.json({ message: "Workspace name is required." }, { status: 422 });
  if (!allowedCurrencies.has(settings.currency)) return Response.json({ message: "Choose a supported currency." }, { status: 422 });
  if (!allowedDateFormats.has(settings.dateFormat)) return Response.json({ message: "Choose a supported date format." }, { status: 422 });
  if (!Number.isInteger(threshold) || threshold < 1 || threshold > 365) return Response.json({ message: "Renewal threshold must be between 1 and 365 days." }, { status: 422 });

  const { error: profileError } = await supabase.auth.updateUser({
    data: { display_name: settings.displayName.trim() },
  });
  if (profileError) return Response.json({ message: "Could not update your profile." }, { status: 400 });

  const { data, error } = await supabase
    .from("workspace_settings")
    .upsert({
      owner_id: user.id,
      workspace_name: settings.workspaceName.trim(),
      default_currency: settings.currency,
      warning_threshold: threshold,
      date_format: settings.dateFormat,
      dark_theme: Boolean(settings.darkTheme),
      updated_at: new Date().toISOString(),
    })
    .select("workspace_name, default_currency, warning_threshold, date_format, dark_theme")
    .single();
  if (error) return Response.json({ message: "Could not save workspace settings." }, { status: 500 });

  return Response.json({
    workspaceName: data.workspace_name,
    currency: data.default_currency,
    warningThreshold: String(data.warning_threshold),
    dateFormat: data.date_format,
    darkTheme: data.dark_theme,
  });
}