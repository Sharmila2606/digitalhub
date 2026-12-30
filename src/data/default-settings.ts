import type { SettingsState } from "@/types";

export const initialSettings: SettingsState = {
  displayName: "",
  profileEmail: "",
  workspaceName: "My Workspace",
  currency: "USD",
  warningThreshold: "30",
  dateFormat: "MMM d, yyyy",
  darkTheme: false,
  emailAlertsEnabled: true,
  renewalNotifications: true,
  statusNotifications: true,
};