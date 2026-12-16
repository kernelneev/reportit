import {createClient} from "@supabase/supabase-js";
import {z} from "zod";

const roles=["CITIZEN","AUTHORITY","REVIEWER","ADMINISTRATOR"] as const;
const vars=process.env;
const url=vars.NEXT_PUBLIC_SUPABASE_URL;
const key=vars.SUPABASE_SECRET_KEY||vars.SUPABASE_SERVICE_ROLE_KEY;
if(!url||!key||!vars.REPORTIT_JUDGE_PROJECT_REF||new URL(url).hostname!==vars.REPORTIT_JUDGE_PROJECT_REF+".supabase.co"){
  throw Error("Specify the exact judge project through REPORTIT_JUDGE_PROJECT_REF.");
}
const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
const credentials=roles.map(role=>({
  role:role.toLowerCase(),
  email:z.email().parse(vars["REPORTIT_TEST_"+role+"_EMAIL"]),
  password:z.string().min(20).max(128).parse(vars["REPORTIT_TEST_"+role+"_PASSWORD"])
}));
if(new Set(credentials.map(account=>account.email.toLowerCase())).size!==credentials.length)throw Error("Use separate addresses for the four judge accounts.");

async function existingAccount(email:string){
  for(let page=1;page<=20;page++){
    const response=await db.auth.admin.listUsers({page,perPage:100});
    if(response.error)throw Error("Could not confirm whether a judge account already exists.");
    const match=response.data.users.find(user=>user.email?.toLowerCase()===email.toLowerCase());
    if(match)return match;
    if(response.data.users.length<100)return null;
  }
  throw Error("This project has too many users to provision judge fixtures safely.");
}
async function provision(){
  for(const account of credentials){
    let user=await existingAccount(account.email);
    if(user&&(user.app_metadata.reportit_fixture!=="judge"||user.app_metadata.reportit_fixture_role!==account.role)){
      throw Error("Refused to change an existing account that does not match the judge fixture.");
    }
    if(!user){
      const created=await db.auth.admin.createUser({email:account.email,password:account.password,email_confirm:true,
        app_metadata:{reportit_fixture:"judge",reportit_fixture_role:account.role},user_metadata:{full_name:"ReportIt Judge "+account.role}});
      if(created.error||!created.data.user)throw Error("Could not create a configured judge account.");
      user=created.data.user;
    }
    const role=await db.from("staff").select("role,authority,is_demo").eq("uid",user.id).maybeSingle();
    if(role.error)throw Error("Check the ReportIt staff migration.");
    const department=account.role==="authority"?"Road maintenance":null;
    if(role.data&&(role.data.role!==account.role||role.data.authority!==department||!role.data.is_demo)){
      throw Error("Refused to overwrite existing staff permissions.");
    }
    if(account.role!=="citizen"&&!role.data){
      const assignment=await db.from("staff").insert({uid:user.id,role:account.role,authority:department,is_demo:true});
      if(assignment.error)throw Error("Could not assign the configured demonstration role.");
    }
    console.log("Verified judge fixture: "+account.role);
  }
}
provision().catch(error=>{console.error((error as Error).message);process.exitCode=1;});
