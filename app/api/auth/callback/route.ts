import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
	const { searchParams, origin } = new URL(request.url);

	const code = searchParams.get("code");

	if (code) {
		const supabase = await createClient();
		const { error } = await supabase.auth.exchangeCodeForSession(code);

		if (!error) {
			const nextParam = searchParams.get("next") ?? "/dashboard";
			const next = nextParam.startsWith("/")
				? new URL(`${origin}${nextParam}`).href.slice(origin.length)
				: "/dashboard";

			return new Response(null, {
				status: 307,
				headers: { Location: next.startsWith("//") ? "/dashboard" : next },
			});
		}
	}

	return new Response(null, {
		status: 307,
		headers: { Location: "/?error=auth" },
	});
}
