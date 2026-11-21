import {createBrowserClient} from "@supabase/ssr"
import { SUPABASE_AUTH_COOKIE_NAME, supabasePublicUrl } from "./config"

export function createClient(){
    return createBrowserClient(
        supabasePublicUrl(),
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        { cookieOptions: { name: SUPABASE_AUTH_COOKIE_NAME } }
    )
}
