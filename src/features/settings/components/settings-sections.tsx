import { Check, Moon, Sun } from "lucide-react";
import {
  Avatar,
  AvatarFallback,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Switch,
} from "@/components/ui/primitives";
import type { SettingsState } from "@/types";

type SettingsSectionProps = {
  settings: SettingsState;
  update: (key: keyof SettingsState, value: string | boolean) => void;
};

export function ProfileSettings({ settings, update }: SettingsSectionProps) {
  return (
    <Card className="shadow-none">
      <CardHeader>
        <CardTitle>Profile</CardTitle>
        <CardDescription>
          Your personal details for this workspace.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex items-center gap-4">
          <Avatar className="size-14">
            <AvatarFallback className="size-14 bg-blue-100 text-base text-blue-800">
              {settings.displayName
                .split(" ")
                .map((part) => part[0])
                .join("")
                .slice(0, 2)}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm font-medium text-slate-800">Profile avatar</p>
            <p className="text-xs text-slate-500">
              Generated from your display name.
            </p>
          </div>
        </div>
        <Separator />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="display-name">Display name</Label>
            <Input
              id="display-name"
              value={settings.displayName}
              onChange={(event) => update("displayName", event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="profile-email">Sign-in email</Label>
            <Input
              id="profile-email"
              type="email"
              value={settings.profileEmail}
              disabled
            />
          </div>
        </div>
        <p className="text-[11px] text-slate-400">
          Display name is saved to your authenticated Supabase profile.
        </p>
      </CardContent>
    </Card>
  );
}

export function WorkspaceSettings({ settings, update }: SettingsSectionProps) {
  return (
    <Card className="shadow-none">
      <CardHeader>
        <CardTitle>Workspace</CardTitle>
        <CardDescription>
          Workspace identity and default billing display.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-1.5">
          <Label htmlFor="workspace-name">Workspace name</Label>
          <Input
            id="workspace-name"
            value={settings.workspaceName}
            onChange={(event) => update("workspaceName", event.target.value)}
          />
        </div>
        <div className="max-w-sm space-y-1.5">
          <Label>Default currency</Label>
          <Select
            value={settings.currency}
            onValueChange={(value: string) => update("currency", value)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[
                { value: "USD", label: "USD ($)" },
                { value: "INR", label: "INR (₹)" },
              ].map((currency) => (
                <SelectItem key={currency.value} value={currency.value}>
                  {currency.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-[11px] text-slate-400">
            Currencies are displayed separately. No exchange conversion is
            applied.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export function PreferencesSettings({
  settings,
  update,
}: SettingsSectionProps) {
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
        <div className="max-w-sm space-y-1.5">
          <Label>Date format</Label>
          <Select
            value={settings.dateFormat}
            onValueChange={(value: string) => update("dateFormat", value)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="MMM d, yyyy">Dec 21, 2026</SelectItem>
              <SelectItem value="MM/dd/yyyy">12/21/2026</SelectItem>
              <SelectItem value="dd/MM/yyyy">21/12/2026</SelectItem>
              <SelectItem value="yyyy-MM-dd">2026-12-21</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardContent>
    </Card>
  );
}

export function AppearanceSettings({ settings, update }: SettingsSectionProps) {
  return (
    <Card className="shadow-none">
      <CardHeader>
        <CardTitle>Appearance</CardTitle>
        <CardDescription>
          Adjust the visual theme for this browser session.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between gap-4 rounded-md border border-slate-200 p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-md bg-slate-100 text-slate-700">
              {settings.darkTheme ? (
                <Moon className="size-4" />
              ) : (
                <Sun className="size-4" />
              )}
            </span>
            <div>
              <p className="text-sm font-medium text-slate-800">Dark theme</p>
              <p className="text-xs text-slate-500">
                Apply a darker workspace palette.
              </p>
            </div>
          </div>
          <Switch
            checked={settings.darkTheme}
            onCheckedChange={(checked: boolean) => update("darkTheme", checked)}
            aria-label="Enable dark theme"
          />
        </div>
        <div className="mt-4 flex items-center gap-2 text-[11px] text-slate-400">
          <Check className="size-3.5 text-emerald-600" />
          Theme preference is applied after saving.
        </div>
      </CardContent>
    </Card>
  );
}
