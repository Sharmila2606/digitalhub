import type { EntityKind } from "@/types";
import { resourceSlugs } from "@/lib/resource-db";

export const API_URLS: Record<EntityKind, string> = Object.fromEntries(
  Object.entries(resourceSlugs).map(([kind, slug]) => [kind, `/api/${slug}`]),
) as Record<EntityKind, string>;

export const SETTINGS_API_URL = "/api/settings";