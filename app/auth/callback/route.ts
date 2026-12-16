import {configuredOrigin,dashboardRedirect} from "@/lib/auth-flow";
import {demoMode,session} from "@/lib/server";

export async function GET(request:Request){
  const url=new URL(request.url);
  const origin=configuredOrigin(process.env.NEXT_PUBLIC_APP_URL);
  const code=url.searchParams.get("code");
  let confirmed=false;
  if(!demoMode()&&origin&&url.origin===origin&&code&&/^[a-zA-Z0-9._~-]{8,500}$/.test(code)){
    try{
      const {error}=await (await session()).auth.exchangeCodeForSession(code);
      confirmed=!error;
    }catch{/* Keep provider internals and authorization codes out of the response. */}
  }
  return dashboardRedirect(origin??url.origin,confirmed?"signed-in":"link-failed");
}
