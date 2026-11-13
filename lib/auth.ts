import { createClient } from "./supabase/server";

const getAuthenticatedUser = async ()=>{
    const supabase = await createClient();
    const {data:{user}, error} = await supabase.auth.getUser();

    if(error || !user){
        return{
            supabase,
            user:null
        }
    }

    return {
        supabase,
        user
    }
}

export default getAuthenticatedUser