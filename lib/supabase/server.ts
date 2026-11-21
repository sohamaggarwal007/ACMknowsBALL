import {createServerClient} from "@supabase/ssr"
import { cookies } from "next/headers"
import { SUPABASE_AUTH_COOKIE_NAME, supabaseServerUrl } from "./config"

export async function createClient(){
    const cookieStore = await cookies();

    return createServerClient(
        supabaseServerUrl(),
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        {
            cookieOptions: { name: SUPABASE_AUTH_COOKIE_NAME },
            cookies:{
                getAll(){
                    return cookieStore.getAll()
                },

                setAll(cookiesToSet){
                    try {
                        cookiesToSet.forEach(({name,value,options})=>{
                            cookieStore.set(name,value,options)
                        })
                    } catch {
                        // The `setAll` method was called from a Server Component.
                        // Ignored if middleware refreshes user sessions.
                    }
                }
            }
        }
    )
}