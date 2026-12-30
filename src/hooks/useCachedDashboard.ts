"use client";

import { useSyncExternalStore } from "react";
import type { SettingsState, WorkspaceData } from "@/types";

const cachePrefix = "dashboard_cache_";
type DashboardCache = {
  userId: string;
  data: WorkspaceData;
  settings: SettingsState;
};

let snapshot: DashboardCache | null | undefined;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

function currentUserId() {
  if (typeof window === "undefined") return null;
  try {
    const projectRef = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").hostname.split(".")[0];
    const raw = localStorage.getItem(`sb-${projectRef}-auth-token`);
    const session = raw ? (JSON.parse(raw) as { user?: { id?: unknown } }) : null;
    return typeof session?.user?.id === "string" ? session.user.id : null;
  } catch {
    return null;
  }
}

function readCache(userId: string): DashboardCache | null {
  try {
    const raw = localStorage.getItem(`${cachePrefix}${userId}`);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<DashboardCache>;
    return value.userId === userId && value.data && value.settings
      ? (value as DashboardCache)
      : null;
  } catch {
    return null;
  }
}

function getSnapshot() {
  const userId = currentUserId();
  if (!userId) return (snapshot = null);
  if (!snapshot || snapshot.userId !== userId) snapshot = readCache(userId);
  return snapshot;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key?.startsWith(cachePrefix) || event.key?.startsWith("sb-")) {
      snapshot = undefined;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useCachedDashboard() {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}

export function writeDashboardCache(
  userId: string,
  data: WorkspaceData,
  settings: SettingsState,
) {
  if (typeof window === "undefined") return;
  const value = { userId, data, settings } satisfies DashboardCache;
  try {
    localStorage.setItem(`${cachePrefix}${userId}`, JSON.stringify(value));
    if (currentUserId() === userId) snapshot = value;
    notify();
  } catch {
    // Storage can be unavailable or full; workspace loading still works.
  }
}

export function clearDashboardCaches() {
  if (typeof window === "undefined") return;
  for (let index = localStorage.length - 1; index >= 0; index -= 1) {
    const key = localStorage.key(index);
    if (key?.startsWith(cachePrefix)) localStorage.removeItem(key);
  }
  snapshot = null;
  notify();
}
