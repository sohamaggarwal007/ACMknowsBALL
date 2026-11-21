import { createClient } from "@supabase/supabase-js";
import { supabaseServerUrl } from "./config";

/**
 * Admin Supabase Client.
 * Uses the secret/service role key to bypass RLS for server-side operations.
 * MUST ONLY be used on the server in Route Handlers or Server Actions.
 */
export function createAdminClient() {
  if (typeof window !== "undefined") {
    throw new Error("createAdminClient must only be called on the server!");
  }

  const supabaseUrl = supabaseServerUrl();
  const secretKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SECRET_KEY;

  if (!supabaseUrl || !secretKey) {
    return null;
  }

  return createClient(supabaseUrl, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
