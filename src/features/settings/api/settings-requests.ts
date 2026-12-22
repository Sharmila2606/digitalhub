import { http } from "@/lib/http";
import { SETTINGS_API_URL } from "@/lib/api-urls";
import type { SettingsState } from "@/types";

export const settingsRequests = {
  get: () => http<Partial<SettingsState> | null>(SETTINGS_API_URL),
  save: (settings: SettingsState) => http<Partial<SettingsState>>(SETTINGS_API_URL, { method: "PUT", body: settings }),
};