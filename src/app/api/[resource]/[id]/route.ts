import { getAuthenticatedSupabase } from "@/lib/supabase/auth-context";
import { fromDatabaseRow, resourceSlugs, resourceTables, toDatabaseRow, validateResource, validateResourceReferences } from "@/lib/resource-db";
import { entityKinds, type EntityKind } from "@/types";

type RouteContext = { params: Promise<{ resource: string; id: string }> };

function parseKind(resource: string): EntityKind | null {
  return entityKinds.find((kind) => resourceSlugs[kind] === resource) ?? null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export async function PATCH(request: Request, context: RouteContext) {
  const { resource, id } = await context.params;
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

  const { data, error } = await supabase
    .from(resourceTables[kind])
    .update({ ...toDatabaseRow(kind, changes), updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("owner_id", user.id)
    .select("*")
    .single();
  if (error) return Response.json({ message: "Could not update this workspace record." }, { status: 500 });

  return Response.json(fromDatabaseRow(kind, data as Record<string, unknown>));
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { resource, id } = await context.params;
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