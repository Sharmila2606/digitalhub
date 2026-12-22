"use client";

import { useState } from "react";
import { toast } from "sonner";
import { BellRing, Building2, Palette, Save, UserRound } from "lucide-react";
import { useWorkspace } from "@/components/workspace-provider";
import {
  Button,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Skeleton,
} from "@/components/ui/primitives";
import {
  AppearanceSettings,
  PreferencesSettings,
  ProfileSettings,
  WorkspaceSettings,
} from "@/features/settings/components/settings-sections";
import type { SettingsState } from "@/types";

export default function SettingsScreen() {
  const workspace = useWorkspace();
  if (workspace.loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-[25px] font-semibold tracking-tight text-slate-900">
            Settings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Loading your workspace preferences.
          </p>
        </div>
        <Skeleton className="h-72 w-full rounded-lg" />
      </div>
    );
  }
  return (
    <SettingsForm
      settings={workspace.settings}
      settingsError={workspace.settingsError}
      saveSettings={workspace.saveSettings}
    />
  );
}

function SettingsForm({
  settings,
  settingsError,
  saveSettings,
}: {
  settings: SettingsState;
  settingsError: string | null;
  saveSettings: (settings: SettingsState) => Promise<void>;
}) {
  const [draft, setDraft] = useState(settings);
  const update = (key: keyof SettingsState, value: string | boolean) =>
    setDraft((current) => ({ ...current, [key]: value }));
  const save = async () => {
    try {
      await saveSettings(draft);
      toast.success("Workspace preferences saved");
    } catch (reason) {
      toast.error("Could not save workspace preferences", {
        description:
          reason instanceof Error ? reason.message : "Please try again.",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-[25px] font-semibold tracking-tight text-slate-900">
            Settings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your workspace and preferences.
          </p>
        </div>
        <Button onClick={save}>
          <Save className="size-4" />
          Save changes
        </Button>
      </div>
      {settingsError && (
        <div
          role="alert"
          className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900"
        >
          Could not load saved preferences: {settingsError}
        </div>
      )}
      <Tabs
        defaultValue="profile"
        orientation="vertical"
        className="grid gap-6 md:grid-cols-[190px_1fr]"
      >
        <TabsList className="h-auto w-full flex-row justify-start gap-1 overflow-x-auto bg-transparent p-0 md:flex-col md:items-stretch">
          <TabsTrigger value="profile" className="justify-start">
            <UserRound className="mr-2 size-4" />
            Profile
          </TabsTrigger>
          <TabsTrigger value="workspace" className="justify-start">
            <Building2 className="mr-2 size-4" />
            Workspace
          </TabsTrigger>
          <TabsTrigger value="preferences" className="justify-start">
            <BellRing className="mr-2 size-4" />
            Preferences
          </TabsTrigger>
          <TabsTrigger value="appearance" className="justify-start">
            <Palette className="mr-2 size-4" />
            Appearance
          </TabsTrigger>
        </TabsList>
        <div className="space-y-5">
          <TabsContent value="profile" className="mt-0">
            <ProfileSettings settings={draft} update={update} />
          </TabsContent>
          <TabsContent value="workspace" className="mt-0">
            <WorkspaceSettings settings={draft} update={update} />
          </TabsContent>
          <TabsContent value="preferences" className="mt-0">
            <PreferencesSettings settings={draft} update={update} />
          </TabsContent>
          <TabsContent value="appearance" className="mt-0">
            <AppearanceSettings settings={draft} update={update} />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
