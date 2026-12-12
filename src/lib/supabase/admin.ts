import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

function getServiceKey(): string | null {
  const key =
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    "";
  return key || null;
}

export function hasAdminClientEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() && getServiceKey()
  );
}

export function createAdminClient(): SupabaseClient<Database> | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = getServiceKey();
  if (!url || !serviceKey) {
    return null;
  }

  return createClient<Database>(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export function requireAdminClient(): SupabaseClient<Database> {
  const client = createAdminClient();
  if (!client) {
    throw new Error(
      "Falta configurar SUPABASE_SECRET_KEY (o SUPABASE_SERVICE_ROLE_KEY) en el entorno del servidor."
    );
  }
  return client;
}
