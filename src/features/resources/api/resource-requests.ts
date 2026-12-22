import { API_URLS } from "@/lib/api-urls";
import { http } from "@/lib/http";
import type { Entity, EntityKind } from "@/types";

export function createResourceRequests(kind: EntityKind) {
  const url = API_URLS[kind];
  return {
    list: () => http<Entity[]>(url),
    create: (values: Record<string, string | boolean>) => http<Entity>(url, { method: "POST", body: values }),
    update: (id: string, values: Record<string, string | boolean>) => http<Entity>(`${url}/${encodeURIComponent(id)}`, { method: "PATCH", body: values }),
    remove: (id: string) => http<void>(`${url}/${encodeURIComponent(id)}`, { method: "DELETE" }),
  };
}