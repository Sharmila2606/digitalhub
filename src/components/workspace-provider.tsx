"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { initialSettings } from "@/data/default-settings";
import { resourceRequests } from "@/features/resources/api";
import { settingsRequests } from "@/features/settings/api/settings-requests";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { useCachedDashboard, writeDashboardCache } from "@/hooks/useCachedDashboard";
import type { Entity, EntityKind, SettingsState, WorkspaceData } from "@/types";

const emptyData: WorkspaceData = {
  account: [],
  domain: [],
  hosting: [],
  email: [],
  subscription: [],
  api: [],
};

type WorkspaceContextValue = {
  data: WorkspaceData;
  settings: SettingsState;
  loading: boolean;
  loadErrors: Partial<Record<EntityKind, string>>;
  settingsError: string | null;
  reload: () => void;
  saveSettings: (settings: SettingsState) => Promise<void>;
  addEntity: (
    kind: EntityKind,
    values: Record<string, string | boolean>,
  ) => Promise<Entity>;
  updateEntity: (
    kind: EntityKind,
    id: string,
    values: Record<string, string | boolean>,
  ) => Promise<void>;
  deleteEntity: (kind: EntityKind, id: string) => Promise<void>;
};

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const cachedDashboard = useCachedDashboard();
  const [workspaceData, setWorkspaceData] = useState(emptyData);
  const [workspaceSettings, setWorkspaceSettings] = useState(initialSettings);
  const [freshLoaded, setFreshLoaded] = useState(false);
  const [userId, setUserId] = useState("");
  const data = freshLoaded ? workspaceData : cachedDashboard?.data ?? workspaceData;
  const settings = freshLoaded
    ? workspaceSettings
    : cachedDashboard?.settings ?? workspaceSettings;
  const [loading, setLoading] = useState(true);
  const [loadErrors, setLoadErrors] = useState<
    Partial<Record<EntityKind, string>>
  >({});
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    const loadWorkspace = async () => {
      const results = await Promise.all(
        (Object.keys(emptyData) as EntityKind[]).map(async (kind) => {
          try {
            return {
              kind,
              records: await resourceRequests[kind].list(),
              error: null,
            };
          } catch (reason) {
            return {
              kind,
              records: [],
              error:
                reason instanceof Error
                  ? reason.message
                  : "Unable to load records.",
            };
          }
        }),
      );
      const [authResult, savedSettingsResult] = await Promise.all([
        getSupabaseBrowserClient().auth.getUser(),
        settingsRequests
          .get()
          .then((settings) => ({ settings, error: null }))
          .catch((error: unknown) => ({
            settings: null,
            error:
              error instanceof Error
                ? error.message
                : "Unable to load workspace settings.",
          })),
      ]);
      const user = authResult.data.user;
      if (!active) return;

      const nextData = { ...emptyData };
      const nextErrors: Partial<Record<EntityKind, string>> = {};
      for (const result of results) {
        nextData[result.kind] = result.records;
        if (result.error) nextErrors[result.kind] = result.error;
      }
      setWorkspaceData(nextData);
      setLoadErrors(nextErrors);
      setSettingsError(savedSettingsResult.error);
      if (user) {
        setUserId(user.id);
        const savedSettings = savedSettingsResult.settings;
        if (savedSettings) {
          const isDark = savedSettings.darkTheme === true;
          document.documentElement.classList.toggle("dark", isDark);
          window.localStorage.setItem("digitalhub-theme", isDark ? "dark" : "light");
        }
        const displayName =
          user.user_metadata?.display_name || user.email?.split("@")[0];
        setWorkspaceSettings({
          ...initialSettings,
          ...(savedSettingsResult.settings ?? {}),
          ...(displayName ? { displayName: String(displayName) } : {}),
          ...(user.email ? { profileEmail: user.email } : {}),
        });
      } else {
        setUserId("");
        setWorkspaceData(emptyData);
        setWorkspaceSettings(initialSettings);
      }
      setFreshLoaded(true);
      setLoading(false);
    };

    void loadWorkspace();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  useEffect(() => {
    if (userId && freshLoaded) writeDashboardCache(userId, workspaceData, workspaceSettings);
  }, [userId, freshLoaded, workspaceData, workspaceSettings]);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      data,
      settings,
      loading: loading && !cachedDashboard && !freshLoaded,
      loadErrors,
      settingsError,
      reload: () => {
        setLoading(true);
        setLoadErrors({});
        setReloadKey((current) => current + 1);
      },
      saveSettings: async (nextSettings) => {
        const saved = await settingsRequests.save(nextSettings);
        const isDark = saved.darkTheme === true;
        document.documentElement.classList.toggle("dark", isDark);
        window.localStorage.setItem("digitalhub-theme", isDark ? "dark" : "light");
        setWorkspaceSettings((current) => {
          const base = freshLoaded ? current : cachedDashboard?.settings ?? current;
          return {
            ...base,
            ...saved,
            displayName: nextSettings.displayName,
            profileEmail: nextSettings.profileEmail,
          };
        });
        setFreshLoaded(true);
        setSettingsError(null);
      },
      addEntity: async (kind, values) => {
        const entity = await resourceRequests[kind].create(values);
        setWorkspaceData((current) => {
          const base = freshLoaded ? current : cachedDashboard?.data ?? current;
          return { ...base, [kind]: [entity, ...base[kind]] };
        });
        setFreshLoaded(true);
        return entity;
      },
      updateEntity: async (kind, id, values) => {
        const updated = await resourceRequests[kind].update(id, values);
        setWorkspaceData((current) => {
          const base = freshLoaded ? current : cachedDashboard?.data ?? current;
          return { ...base, [kind]: base[kind].map((entity) =>
            entity.id === id ? updated : entity,
          ) };
        });
        setFreshLoaded(true);
      },
      deleteEntity: async (kind, id) => {
        await resourceRequests[kind].remove(id);
        setWorkspaceData((current) => {
          const base = freshLoaded ? current : cachedDashboard?.data ?? current;
          return { ...base, [kind]: base[kind].filter((entity) => entity.id !== id) };
        });
        setFreshLoaded(true);
      },
    }),
    [
      data,
      settings,
      loading,
      loadErrors,
      settingsError,
      cachedDashboard,
      freshLoaded,
    ],
  );
  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context)
    throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return context;
}
