import type { SettingsState } from "@/types";

export const initialSettings: SettingsState = {
  displayName: "Workspace member",
  profileEmail: "",
  workspaceName: "My Workspace",
  currency: "USD",
  warningThreshold: "30",
  dateFormat: "MMM d, yyyy",
  darkTheme: false,
  renewalNotifications: true,
  statusNotifications: true,
};