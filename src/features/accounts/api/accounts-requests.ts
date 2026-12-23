import { createResourceRequests } from "@/features/resources/api/resource-requests";
import { API_URLS } from "@/lib/api-urls";
import { http } from "@/lib/http";

const resource = createResourceRequests("account");

export const accountsRequests = {
  ...resource,
  sync: (id: string) =>
    http<{ syncedCount: number; domains: unknown[] }>(
      `${API_URLS.account}/${encodeURIComponent(id)}/sync`,
      { method: "POST" },
    ),
};