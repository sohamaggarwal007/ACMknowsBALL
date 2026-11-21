/**
 * Shared Supabase connection settings.
 *
 * Self-hosted setups can expose Supabase at one URL to browsers
 * (NEXT_PUBLIC_SUPABASE_URL, e.g. https://api.example.com) and another to the
 * app server (SUPABASE_INTERNAL_URL, e.g. http://api-gw:8000 on the Docker
 * network). supabase-js derives the auth cookie name from the URL hostname, so
 * the name is pinned here to keep browser and server sessions in sync.
 */
export const SUPABASE_AUTH_COOKIE_NAME = "sb-acm-knows-ball-auth-token";

export const supabasePublicUrl = () => process.env.NEXT_PUBLIC_SUPABASE_URL!;

/** URL for server-side calls; falls back to the public URL. */
export const supabaseServerUrl = () =>
	process.env.SUPABASE_INTERNAL_URL || process.env.NEXT_PUBLIC_SUPABASE_URL!;
