"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => undefined;
const getSnapshot = () => new Date().toISOString().slice(0, 10);
const getServerSnapshot = () => "";

export function useToday() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}