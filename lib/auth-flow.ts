import {NextResponse} from "next/server";

export function configuredOrigin(value?:string){
  if(!value)return null;
  try{
    const parsed=new URL(value);
    const loopback=["localhost","127.0.0.1","[::1]"].includes(parsed.hostname);
    if(parsed.username||parsed.password||(parsed.protocol!=="https:"&&!(loopback&&parsed.protocol==="http:")))return null;
    return parsed.origin;
  }catch{return null;}
}

export function googleSignInEnabled(){
  return process.env.REPORTIT_GOOGLE_SIGN_IN==="true"&&!!configuredOrigin(process.env.NEXT_PUBLIC_APP_URL);
}

export function providerUrl(value:string|null,serviceUrl?:string){
  if(!value||!serviceUrl)return null;
  try{
    const target=new URL(value);
    return !target.username&&!target.password&&target.origin===configuredOrigin(serviceUrl)&&target.pathname==="/auth/v1/authorize"&&target.searchParams.get("provider")==="google"?target:null;
  }catch{return null;}
}

export function dashboardRedirect(origin:string,outcome:"signed-in"|"link-failed"|"google-failed"){
  return NextResponse.redirect(new URL("/dashboard?confirmation="+outcome,origin),{
    status:303,headers:{"Cache-Control":"no-store","Referrer-Policy":"no-referrer"}
  });
}
