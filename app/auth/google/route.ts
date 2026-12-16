import {NextResponse} from "next/server";
import {configuredOrigin,dashboardRedirect,googleSignInEnabled,providerUrl} from "@/lib/auth-flow";
import {demoMode,session} from "@/lib/server";

export async function POST(request:Request){
  const origin=configuredOrigin(process.env.NEXT_PUBLIC_APP_URL);
  const fail=()=>dashboardRedirect(origin??new URL(request.url).origin,"google-failed");
  if(demoMode()||!googleSignInEnabled()||!origin||request.headers.get("origin")!==origin)return fail();
  try{
    const {data,error}=await (await session()).auth.signInWithOAuth({
      provider:"google",options:{redirectTo:new URL("/auth/callback",origin).href,skipBrowserRedirect:true}
    });
    const target=providerUrl(data.url,process.env.NEXT_PUBLIC_SUPABASE_URL);
    if(error||!target)return fail();
    return NextResponse.redirect(target,{status:303,headers:{"Cache-Control":"no-store","Referrer-Policy":"no-referrer"}});
  }catch{return fail();}
}
