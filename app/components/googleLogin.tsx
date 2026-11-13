"use client"
import {createClient} from "@/lib/supabase/client"

const googleLogin = () => {

    const loginHandler = async ()=>{
        const supabase = createClient();
        
        const {error} = await supabase.auth.signInWithOAuth({
            provider:"google",

            options:{
                redirectTo:`${window.location.origin}/api/auth/callback`
            }
        })

        if(error){
            console.log(error.message)
        }
    }
    
    return (
        <button onClick={loginHandler}>
            Continue with Google
        </button>
    )
}

export default googleLogin
