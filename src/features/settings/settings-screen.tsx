"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { useWorkspace } from "@/components/workspace-provider";
import { Button, Skeleton, Tabs, TabsContent } from "@/components/ui/primitives";
import { DiscardTabChangesDialog } from "@/features/settings/components/discard-tab-changes-dialog";
import { SettingsTabNavigation } from "@/features/settings/components/settings-tab-navigation";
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
  const searchParams = useSearchParams();
  const [draft, setDraft] = useState(settings);
  const [base, setBase] = useState(settings);
  const [activeTab, setActiveTab] = useState<SettingsTab | null>(null);
  const activeTabValue =
    activeTab ?? (searchParams.get("tab") === "security" ? "security" : "profile");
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

  const confirmTabChange = () => {
    if (!pendingTab) return;
    document.documentElement.classList.toggle("dark", base.darkTheme);
    window.localStorage.setItem(
      "digitalhub-theme",
      base.darkTheme ? "dark" : "light",
    );
    setDraft(base);
    setActiveTab(pendingTab);
    setPendingTab(null);
  };

  const requestTab = (nextTab: SettingsTab) => {
    if (nextTab === activeTabValue) return;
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
        value={activeTabValue}
        onValueChange={(value) => requestTab(value as SettingsTab)}
        orientation="vertical"
        className="grid grid-cols-1 gap-4 md:grid-cols-[220px_1fr] md:gap-6"
      >
        <SettingsTabNavigation />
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

      <DiscardTabChangesDialog
        open={pendingTab !== null}
        onOpenChange={(open) => !open && setPendingTab(null)}
        onDiscard={confirmTabChange}
      />
    </div>
  );
}
