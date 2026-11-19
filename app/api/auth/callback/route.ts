import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
	const { searchParams, origin } = new URL(request.url);

	const code = searchParams.get("code");
	const next = searchParams.get("next") ?? "/dashboard";

	// Never redirect to 0.0.0.0 (browsers cannot navigate to 0.0.0.0)
	const safeOrigin = origin.replace("0.0.0.0", "localhost");

	if (code) {
		const supabase = await createClient();

		const { error } = await supabase.auth.exchangeCodeForSession(code);

		if (!error) {
			return NextResponse.redirect(`${safeOrigin}${next}`);
		}
	}

	return NextResponse.redirect(`${safeOrigin}/?error=auth`);
}
