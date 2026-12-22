import { getAuthenticatedSupabase } from "@/lib/supabase/auth-context";
import { fromDatabaseRow, resourceSlugs, resourceTables, toDatabaseRow, validateResource, validateResourceReferences } from "@/lib/resource-db";
import { entityKinds, type EntityKind } from "@/types";

type RouteContext = { params: Promise<{ resource: string }> };

function parseKind(resource: string): EntityKind | null {
  return entityKinds.find((kind) => resourceSlugs[kind] === resource) ?? null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export async function GET(_request: Request, context: RouteContext) {
  const { resource } = await context.params;
  const kind = parseKind(resource);
  if (!kind) return Response.json({ message: "Resource not found." }, { status: 404 });

  const { supabase, user } = await getAuthenticatedSupabase();
  if (!user) return Response.json({ message: "Authentication required." }, { status: 401 });

  const { data, error } = await supabase
    .from(resourceTables[kind])
    .select("*")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });
  if (error) return Response.json({ message: "Could not load workspace records." }, { status: 500 });

  return Response.json(data.map((row) => fromDatabaseRow(kind, row as Record<string, unknown>)));
}

export async function POST(request: Request, context: RouteContext) {
  const { resource } = await context.params;
  const kind = parseKind(resource);
  if (!kind) return Response.json({ message: "Resource not found." }, { status: 404 });

  const { supabase, user } = await getAuthenticatedSupabase();
  if (!user) return Response.json({ message: "Authentication required." }, { status: 401 });

  let values: unknown;
  try {
    values = await request.json();
  } catch {
    return Response.json({ message: "Request body must be valid JSON." }, { status: 400 });
  }
  if (!isRecord(values)) return Response.json({ message: "Request body must be an object." }, { status: 400 });
  const validationError = validateResource(kind, values);
  if (validationError) return Response.json({ message: validationError }, { status: 422 });
  const referenceError = await validateResourceReferences(supabase, user.id, kind, values);
  if (referenceError) return Response.json({ message: referenceError }, { status: 422 });

  const { data, error } = await supabase
    .from(resourceTables[kind])
    .insert({ ...toDatabaseRow(kind, values), owner_id: user.id })
    .select("*")
    .single();
  if (error) return Response.json({ message: "Could not save this workspace record." }, { status: 500 });

  return Response.json(fromDatabaseRow(kind, data as Record<string, unknown>), { status: 201 });
}