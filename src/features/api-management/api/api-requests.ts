import { createResourceRequests } from "@/features/resources/api/resource-requests";
import { API_URLS } from "@/lib/api-urls";
import { http } from "@/lib/http";
import type { Entity } from "@/types";

const resource = createResourceRequests("api");

export const apiRequests = {
  ...resource,
  sync: (id: string) =>
    http<Entity>(
      `${API_URLS.api}/${encodeURIComponent(id)}/sync`,
      { method: "POST" },
    ),
};