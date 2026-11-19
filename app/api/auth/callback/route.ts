import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
	const { searchParams, origin } = new URL(request.url);

	const code = searchParams.get("code");
	const nextParam = searchParams.get("next") ?? "/dashboard";
	const next = nextParam.startsWith("/") ? nextParam : "/dashboard";

	const forwardedHost = request.headers.get("x-forwarded-host");
	const isLocalEnv = process.env.NODE_ENV === "development";

	const baseUrl = isLocalEnv
		? origin
		: forwardedHost
			? `https://${forwardedHost}`
			: "https://mewtwo.acmthapar.in";

	if (code) {
		const supabase = await createClient();
		const { error } = await supabase.auth.exchangeCodeForSession(code);

		if (!error) {
			return NextResponse.redirect(`${baseUrl}${next}`);
		}
	}

	return NextResponse.redirect(`${baseUrl}/?error=auth`);
}
