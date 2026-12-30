"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Switch,
} from "@/components/ui/primitives";
import type { SettingsState } from "@/types";

/** Props for renewal and notification preferences. */
export type PreferencesTabProps = {
  settings: SettingsState;
  update: (key: keyof SettingsState, value: string | boolean) => void;
  footer?: React.ReactNode;
};

export function PreferencesTab({
  settings,
  update,
  footer,
}: PreferencesTabProps) {
  return (
    <Card className="shadow-none">
      <CardHeader>
        <CardTitle>Preferences</CardTitle>
        <CardDescription>
          Choose how DigitalHub surfaces service reminders.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="max-w-sm space-y-1.5">
          <Label htmlFor="renewal-threshold">Renewal warning threshold</Label>
          <div className="flex items-center gap-2">
            <Input
              id="renewal-threshold"
              type="number"
              min="1"
              max="365"
              value={settings.warningThreshold}
              onChange={(event) =>
                update("warningThreshold", event.target.value)
              }
            />
            <span className="shrink-0 text-sm text-slate-500">
              days before renewal
            </span>
          </div>
        </div>
        <div className="divide-y divide-slate-100 rounded-md border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
          <div className="flex items-center justify-between gap-4 p-4">
            <div>
              <p className="text-sm font-medium text-slate-800">
                Email renewal alerts
              </p>
              <p className="text-xs text-slate-500">
                Send one daily summary of upcoming renewals at 9:00 AM UTC.
              </p>
            </div>
            <Switch
              checked={settings.emailAlertsEnabled}
              onCheckedChange={(checked) =>
                update("emailAlertsEnabled", checked)
              }
              aria-label="Enable email renewal alerts"
            />
          </div>
          <div className="flex items-center justify-between gap-4 p-4">
            <div>
              <p className="text-sm font-medium text-slate-800">
                Renewal reminders
              </p>
              <p className="text-xs text-slate-500">
                Notify before services renew.
              </p>
            </div>
            <Switch
              checked={settings.renewalNotifications}
              onCheckedChange={(checked) =>
                update("renewalNotifications", checked)
              }
              aria-label="Enable renewal reminders"
            />
          </div>
          <div className="flex items-center justify-between gap-4 p-4">
            <div>
              <p className="text-sm font-medium text-slate-800">
                Status notifications
              </p>
              <p className="text-xs text-slate-500">
                Surface provider and account status changes.
              </p>
            </div>
            <Switch
              checked={settings.statusNotifications}
              onCheckedChange={(checked) =>
                update("statusNotifications", checked)
              }
              aria-label="Enable status notifications"
            />
          </div>
        </div>
      </CardContent>
      {footer && (
        <CardFooter className="justify-end gap-2">{footer}</CardFooter>
      )}
    </Card>
  );
}
