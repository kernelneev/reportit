import {NextResponse} from "next/server";
import {demoMode,session} from "@/lib/server";

export async function GET(request:Request){
  const url=new URL(request.url);
  const token=url.searchParams.get("token_hash");
  let confirmed=false;
  if(!demoMode()&&url.searchParams.get("type")==="email"&&token&&/^[a-zA-Z0-9_-]{16,256}$/.test(token)){
    try{
      const auth=(await session()).auth;
      const {error}=await auth.verifyOtp({token_hash:token,type:"email"});
      confirmed=!error;
    }catch{/* The dashboard displays one fixed message for an expired or unavailable link. */}
  }
  return NextResponse.redirect(new URL("/dashboard?confirmation="+(confirmed?"verified":"failed"),url),{
    headers:{"Cache-Control":"no-store","Referrer-Policy":"no-referrer"}
  });
}
