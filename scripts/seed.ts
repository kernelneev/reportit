import { createClient } from "@supabase/supabase-js";
import { demoReports } from "../lib/demo";
import {inServiceArea} from "../lib/city";
const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
const key=process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY;
if(!url||!key||process.env.REPORTIT_ALLOW_SYNTHETIC_SEED!=="true")throw Error("Set the Supabase URL, server key, and REPORTIT_ALLOW_SYNTHETIC_SEED=true for a judge sandbox.");
const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
async function seed(){
  for(const report of demoReports.filter(report=>inServiceArea(report.location))){
    const {error}=await db.from("reports").upsert({id:report.id,data:report,status:report.status,created_at:report.createdAt,point:"SRID=4326;POINT("+report.location.lng+" "+report.location.lat+")"},{onConflict:"id",ignoreDuplicates:true});
    if(error)throw Error(error.message);
  }
  console.log("Inserted synthetic reports into the judge sandbox.");
}
void seed().catch(error=>{console.error(error);process.exitCode=1;});
