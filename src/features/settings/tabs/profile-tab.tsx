"use client";

import { Avatar, AvatarFallback, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Input, Label, Separator } from "@/components/ui/primitives";
import type { SettingsState } from "@/types";

/** Props for the authenticated profile settings card. */
export type ProfileTabProps = {
  settings: SettingsState;
  update: (key: keyof SettingsState, value: string | boolean) => void;
  footer?: React.ReactNode;
};

export function ProfileTab({ settings, update, footer }: ProfileTabProps) {
  const initials = settings.displayName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <Card className="shadow-none">
      <CardHeader>
        <CardTitle>Profile</CardTitle>
        <CardDescription>Your personal details for this workspace.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex items-center gap-4">
          <Avatar className="size-14">
            <AvatarFallback className="size-14 bg-blue-100 text-base text-blue-800">{initials}</AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm font-medium text-slate-800">Profile avatar</p>
            <p className="text-xs text-slate-500">Generated from your display name.</p>
          </div>
        </div>
        <Separator />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="display-name">Display name</Label>
            <Input id="display-name" value={settings.displayName} onChange={(event) => update("displayName", event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="profile-email">Verified email</Label>
            <Input id="profile-email" type="email" value={settings.profileEmail} readOnly />
          </div>
        </div>
      </CardContent>
      {footer && <CardFooter className="justify-end gap-2">{footer}</CardFooter>}
    </Card>
  );
}
