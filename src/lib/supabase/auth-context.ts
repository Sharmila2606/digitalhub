import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function getAuthenticatedSupabase(): Promise<
  | { supabase: SupabaseClient; user: User }
  | { supabase: SupabaseClient; user: null }
> {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}