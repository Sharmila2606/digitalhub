import { getAuthenticatedSupabase } from "@/lib/supabase/auth-context";
import { fromDatabaseRow, resourceSlugs, resourceTables, toDatabaseRow, validateResource, validateResourceReferences } from "@/lib/resource-db";
import { prepareProviderAccountCredentialWrite } from "@/lib/provider-account-credentials";
import { encryptProviderCredential } from "@/lib/provider-credentials";
import { entityKinds, type EntityKind } from "@/types";

type RouteContext = { params: Promise<{ resource: string; id: string }> };

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function parseKind(resource: string): EntityKind | null {
  return entityKinds.find((kind) => resourceSlugs[kind] === resource) ?? null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export async function PATCH(request: Request, context: RouteContext) {
  const { resource, id } = await context.params;
  if (!uuidPattern.test(id)) return Response.json({ message: "Invalid record ID." }, { status: 400 });
  const kind = parseKind(resource);
  if (!kind) return Response.json({ message: "Resource not found." }, { status: 404 });

  const { supabase, user } = await getAuthenticatedSupabase();
  if (!user) return Response.json({ message: "Authentication required." }, { status: 401 });

  let changes: unknown;
  try {
    changes = await request.json();
  } catch {
    return Response.json({ message: "Request body must be valid JSON." }, { status: 400 });
  }
  if (!isRecord(changes)) return Response.json({ message: "Request body must be an object." }, { status: 400 });

  const existing = await supabase
    .from(resourceTables[kind])
    .select("*")
    .eq("id", id)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (existing.error) return Response.json({ message: "Could not load this workspace record." }, { status: 500 });
  if (!existing.data) return Response.json({ message: "Record not found." }, { status: 404 });

  const current = fromDatabaseRow(kind, existing.data as Record<string, unknown>);
  const validationError = validateResource(kind, { ...current, ...changes });
  if (validationError) return Response.json({ message: validationError }, { status: 422 });
  const referenceError = await validateResourceReferences(supabase, user.id, kind, { ...current, ...changes });
  if (referenceError) return Response.json({ message: referenceError }, { status: 422 });

  let credentialWrite = null;
  let apiCredentialWrite: Record<string, unknown> | null = null;
  let syncStatusUpdate: Record<string, unknown> = {};
  if (kind === "api") {
    try {
      const rawKey = typeof changes.apiKey === "string" ? changes.apiKey.trim() : "";
      const provider = String(changes.provider ?? existing.data.provider).toLowerCase();
      const supportsLiveSync = ["openrouter", "openai", "chatgpt", "anthropic", "claude"].includes(provider);
      if (rawKey) {
        apiCredentialWrite = {
          api_key: encryptProviderCredential(rawKey),
          sync_status: supportsLiveSync ? "idle" : "manual",
        };
      } else if (!supportsLiveSync) {
        apiCredentialWrite = { sync_status: "manual", last_synced_at: null };
      } else if (String(changes.provider ?? existing.data.provider).toLowerCase() !== provider || !existing.data.api_key) {
        apiCredentialWrite = { sync_status: "idle" };
      }
    } catch {
      return Response.json({ message: "Provider credential encryption is not configured." }, { status: 500 });
    }
  }
  if (kind === "account") {
    try {
      const prepared = prepareProviderAccountCredentialWrite(changes, existing.data as Record<string, unknown>);
      if (prepared.message) return Response.json({ message: prepared.message }, { status: 422 });
      if (!prepared.data) {
        return Response.json({ message: "Provider connection details are invalid." }, { status: 422 });
      }
      credentialWrite = prepared.data;

      const connectionChanged =
        String(existing.data.connection_type).toLowerCase() !==
        String(prepared.data.connectionType).toLowerCase();
      const providerChanged =
        String(existing.data.provider).toLowerCase() !==
        String(changes.provider ?? existing.data.provider).toLowerCase();
      const credentialChanged =
        typeof changes.apiToken === "string" && changes.apiToken.trim() !== "" ||
        typeof changes.apiKey === "string" && changes.apiKey.trim() !== "" ||
        typeof changes.apiSecret === "string" && changes.apiSecret.trim() !== "";

      if (prepared.data.connectionType === "Manual") {
        syncStatusUpdate = { sync_status: "manual", last_synced_at: null };
      } else if (connectionChanged || providerChanged || credentialChanged) {
        syncStatusUpdate = { sync_status: "idle" };
      }
    } catch {
      return Response.json({ message: "Provider credential encryption is not configured." }, { status: 500 });
    }
  }

  const { data, error } = await supabase
    .from(resourceTables[kind])
    .update({
      ...toDatabaseRow(kind, changes),
      ...(credentialWrite
        ? {
            connection_type: credentialWrite.connectionType,
            api_token: credentialWrite.api_token,
            api_key: credentialWrite.api_key,
            api_secret: credentialWrite.api_secret,
            ...syncStatusUpdate,
          }
        : apiCredentialWrite ?? {}),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("owner_id", user.id)
    .select("*")
    .single();
  if (error) {
    console.error(`PATCH /api/${resource}/${id} failed`, {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    });
    const recordType = kind === "api" ? "API configuration" : "workspace record";
    return Response.json(
      { message: `Could not update ${recordType}: ${error.message} (${error.code}).` },
      { status: 500 },
    );
  }

  return Response.json(fromDatabaseRow(kind, data as Record<string, unknown>));
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { resource, id } = await context.params;
  if (!uuidPattern.test(id)) return Response.json({ message: "Invalid record ID." }, { status: 400 });
  const kind = parseKind(resource);
  if (!kind) return Response.json({ message: "Resource not found." }, { status: 404 });

  const { supabase, user } = await getAuthenticatedSupabase();
  if (!user) return Response.json({ message: "Authentication required." }, { status: 401 });

  const { data, error } = await supabase
    .from(resourceTables[kind])
    .delete()
    .eq("id", id)
    .eq("owner_id", user.id)
    .select("id")
    .maybeSingle();
  if (error) return Response.json({ message: "Could not delete this workspace record." }, { status: 500 });
  if (!data) return Response.json({ message: "Record not found." }, { status: 404 });

  return new Response(null, { status: 204 });
}