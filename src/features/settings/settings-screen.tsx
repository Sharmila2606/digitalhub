"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  BellRing,
  Building2,
  Palette,
  Save,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useWorkspace } from "@/components/workspace-provider";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/primitives";
import { ProfileTab } from "@/features/settings/tabs/profile-tab";
import { WorkspaceTab } from "@/features/settings/tabs/workspace-tab";
import { PreferencesTab } from "@/features/settings/tabs/preferences-tab";
import { AppearanceTab } from "@/features/settings/tabs/appearance-tab";
import { SecurityTab } from "@/features/settings/tabs/security-tab";
import type { SettingsState } from "@/types";

type SettingsTab =
  | "profile"
  | "workspace"
  | "preferences"
  | "security"
  | "appearance";

export default function SettingsScreen() {
  const workspace = useWorkspace();
  if (workspace.loading) {
    return (
      <div className="mx-auto max-w-4xl">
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
  const [base, setBase] = useState(settings);
  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");
  const [pendingTab, setPendingTab] = useState<SettingsTab | null>(null);
  const [saving, setSaving] = useState(false);
  const isDirty = JSON.stringify(draft) !== JSON.stringify(base);

  const update = (key: keyof SettingsState, value: string | boolean) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const save = async () => {
    setSaving(true);
    try {
      await saveSettings(draft);
      setBase(draft);
      toast.success("Workspace preferences saved");
    } catch (reason) {
      toast.error("Could not save workspace preferences", {
        description:
          reason instanceof Error ? reason.message : "Please try again.",
      });
    } finally {
      setSaving(false);
    }
  };

  const discard = () => {
    document.documentElement.classList.toggle("dark", base.darkTheme);
    window.localStorage.setItem(
      "digitalhub-theme",
      base.darkTheme ? "dark" : "light",
    );
    setDraft(base);
  };

  const requestTab = (nextTab: SettingsTab) => {
    if (nextTab === activeTab) return;
    if (isDirty) {
      setPendingTab(nextTab);
      return;
    }
    setActiveTab(nextTab);
  };

  const footer = (
    <>
      <Button variant="outline" disabled={!isDirty || saving} onClick={discard}>
        Discard
      </Button>
      <Button disabled={!isDirty || saving} onClick={() => void save()}>
        <Save className="size-4" /> {saving ? "Saving..." : "Save changes"}
      </Button>
    </>
  );

  return (
    <div className="mx-auto max-w-[1060px] space-y-5">
      {settingsError && (
        <div
          role="alert"
          className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900"
        >
          Could not load saved preferences: {settingsError}
        </div>
      )}
      <Tabs
        value={activeTab}
        onValueChange={(value) => requestTab(value as SettingsTab)}
        orientation="vertical"
        className="grid grid-cols-1 gap-4 md:grid-cols-[220px_1fr] md:gap-6"
      >
        <TabsList className="grid h-auto w-full grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2 shadow-sm dark:border-slate-700 dark:bg-slate-900 md:flex md:flex-col md:items-stretch md:justify-start md:gap-1 md:overflow-visible md:rounded-md md:border-0 md:bg-transparent md:p-0 md:shadow-none">
          <TabsTrigger
            value="profile"
            className="min-h-11 w-full justify-start gap-2 rounded-md border border-transparent px-3 py-2 text-left text-sm text-slate-600 hover:bg-white hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-blue-600 data-[state=active]:border-blue-700 data-[state=active]:bg-blue-700 data-[state=active]:text-white data-[state=active]:shadow-sm dark:text-slate-300 dark:hover:bg-slate-800 dark:data-[state=active]:border-blue-500 dark:data-[state=active]:bg-blue-600 md:min-h-10 md:border-0 md:bg-transparent md:data-[state=active]:bg-white md:data-[state=active]:text-slate-900 md:data-[state=active]:shadow-sm md:dark:data-[state=active]:bg-slate-800 md:dark:data-[state=active]:text-white"
          >
            <UserRound className="size-4 shrink-0" />
            Profile
          </TabsTrigger>
          <TabsTrigger
            value="workspace"
            className="min-h-11 w-full justify-start gap-2 rounded-md border border-transparent px-3 py-2 text-left text-sm text-slate-600 hover:bg-white hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-blue-600 data-[state=active]:border-blue-700 data-[state=active]:bg-blue-700 data-[state=active]:text-white data-[state=active]:shadow-sm dark:text-slate-300 dark:hover:bg-slate-800 dark:data-[state=active]:border-blue-500 dark:data-[state=active]:bg-blue-600 md:min-h-10 md:border-0 md:bg-transparent md:data-[state=active]:bg-white md:data-[state=active]:text-slate-900 md:data-[state=active]:shadow-sm md:dark:data-[state=active]:bg-slate-800 md:dark:data-[state=active]:text-white"
          >
            <Building2 className="size-4 shrink-0" />
            Workspace
          </TabsTrigger>
          <TabsTrigger
            value="preferences"
            className="min-h-11 w-full justify-start gap-2 rounded-md border border-transparent px-3 py-2 text-left text-sm text-slate-600 hover:bg-white hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-blue-600 data-[state=active]:border-blue-700 data-[state=active]:bg-blue-700 data-[state=active]:text-white data-[state=active]:shadow-sm dark:text-slate-300 dark:hover:bg-slate-800 dark:data-[state=active]:border-blue-500 dark:data-[state=active]:bg-blue-600 md:min-h-10 md:border-0 md:bg-transparent md:data-[state=active]:bg-white md:data-[state=active]:text-slate-900 md:data-[state=active]:shadow-sm md:dark:data-[state=active]:bg-slate-800 md:dark:data-[state=active]:text-white"
          >
            <BellRing className="size-4 shrink-0" />
            Preferences
          </TabsTrigger>
          <TabsTrigger
            value="security"
            className="min-h-11 w-full justify-start gap-2 rounded-md border border-transparent px-3 py-2 text-left text-sm text-slate-600 hover:bg-white hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-blue-600 data-[state=active]:border-blue-700 data-[state=active]:bg-blue-700 data-[state=active]:text-white data-[state=active]:shadow-sm dark:text-slate-300 dark:hover:bg-slate-800 dark:data-[state=active]:border-blue-500 dark:data-[state=active]:bg-blue-600 md:min-h-10 md:border-0 md:bg-transparent md:data-[state=active]:bg-white md:data-[state=active]:text-slate-900 md:data-[state=active]:shadow-sm md:dark:data-[state=active]:bg-slate-800 md:dark:data-[state=active]:text-white"
          >
            <ShieldCheck className="size-4 shrink-0" />
            Security
          </TabsTrigger>
          <TabsTrigger
            value="appearance"
            className="min-h-11 w-full justify-start gap-2 rounded-md border border-transparent px-3 py-2 text-left text-sm text-slate-600 hover:bg-white hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-blue-600 data-[state=active]:border-blue-700 data-[state=active]:bg-blue-700 data-[state=active]:text-white data-[state=active]:shadow-sm dark:text-slate-300 dark:hover:bg-slate-800 dark:data-[state=active]:border-blue-500 dark:data-[state=active]:bg-blue-600 md:min-h-10 md:border-0 md:bg-transparent md:data-[state=active]:bg-white md:data-[state=active]:text-slate-900 md:data-[state=active]:shadow-sm md:dark:data-[state=active]:bg-slate-800 md:dark:data-[state=active]:text-white"
          >
            <Palette className="size-4 shrink-0" />
            Appearance
          </TabsTrigger>
        </TabsList>
        <div className="min-w-0">
          <TabsContent value="profile" className="mt-0">
            <ProfileTab settings={draft} update={update} footer={footer} />
          </TabsContent>
          <TabsContent value="workspace" className="mt-0">
            <WorkspaceTab settings={draft} update={update} footer={footer} />
          </TabsContent>
          <TabsContent value="preferences" className="mt-0">
            <PreferencesTab settings={draft} update={update} footer={footer} />
          </TabsContent>
          <TabsContent value="security" className="mt-0">
            <SecurityTab profileEmail={draft.profileEmail} />
          </TabsContent>
          <TabsContent value="appearance" className="mt-0">
            <AppearanceTab settings={draft} update={update} footer={footer} />
          </TabsContent>
        </div>
      </Tabs>

      <AlertDialog
        open={pendingTab !== null}
        onOpenChange={(open) => !open && setPendingTab(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard unsaved changes?</AlertDialogTitle>
            <AlertDialogDescription>
              Your changes to this settings tab will be lost if you continue.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex justify-end gap-2">
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (pendingTab) {
                  document.documentElement.classList.toggle(
                    "dark",
                    base.darkTheme,
                  );
                  window.localStorage.setItem(
                    "digitalhub-theme",
                    base.darkTheme ? "dark" : "light",
                  );
                  setDraft(base);
                  setActiveTab(pendingTab);
                  setPendingTab(null);
                }
              }}
            >
              Discard & switch
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
