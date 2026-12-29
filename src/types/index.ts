export const entityKinds = ["account", "domain", "hosting", "email", "subscription", "api"] as const;
export type EntityKind = (typeof entityKinds)[number];

export type Entity = {
  id: string;
  kind: EntityKind;
  [key: string]: string | boolean;
};

export type WorkspaceData = Record<EntityKind, Entity[]>;

export type SettingsState = {
  displayName: string;
  profileEmail: string;
  workspaceName: string;
  currency: string;
  warningThreshold: string;
  dateFormat: string;
  darkTheme: boolean;
  emailAlertsEnabled: boolean;
  renewalNotifications: boolean;
  statusNotifications: boolean;
};