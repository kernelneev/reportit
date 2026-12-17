import {randomUUID} from "node:crypto";
import {NextResponse as Response} from "next/server";
import {z} from "zod";
import {configuredOrigin} from "@/lib/auth-flow";
import {outsideServiceArea} from "@/lib/city";
import {actor,actorProfile,cache,dbResult,demoMode,digest,download,gemini,photograph,Problem,rowFor,service,session,slot,upload} from "@/lib/server";
import {analysisSchema,assessmentSchema,canModerate,canMove,canPostProgress,departments,editSchema,idSchema,locationSchema,statuses,type Report} from "@/lib/domain";
export const runtime="nodejs";
export const maxDuration=60;
type Context={params:Promise<{segments:string[]}>};
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
function fail(error:unknown){
  if(error instanceof Problem) return json({error:error.message},error.status);
  if(error instanceof z.ZodError||error instanceof SyntaxError) return json({error:"Check the submitted fields and try again."},400);
  console.error("ReportIt request failed",error instanceof Error?error.name:"unknown");
  return json({error:"ReportIt could not finish this request."},500);
}
const media=(id:string,name:string)=>"/api/media/"+id+"/"+name;
async function requireServiceArea({lat,lng}:{lat:number;lng:number}){
  const covered=dbResult(await service().rpc("service_area_covers",{p_lat:lat,p_lng:lng}));
  if(!covered)throw new Problem(422,outsideServiceArea);
}
async function nearest(location:{lat:number;lng:number},radius=220){
  return (dbResult(await service().rpc("nearby_reports",{p_lat:location.lat,p_lng:location.lng,p_radius:radius})) as {data:Report}[]).map(r=>r.data);
}
const findPhoto=(report:Report)=>report.image.startsWith("/api/media/")?download(report.id+"/"+report.image.split("/").at(-1)):Promise.resolve(undefined);
async function ownDuplicate(owner:string,signature:string,location:z.infer<typeof locationSchema>){
  const existing=dbResult(await service().from("report_private").select("id").eq("owner",owner).eq("digest",signature).maybeSingle());
  if(!existing)return null;
  const found=dbResult(await service().from("reports").select("data").eq("id",existing.id).eq("visible",true).eq("in_service_area",true).maybeSingle());
  const report=found?.data as Report|undefined;
  if(!report||report.location.lat!==location.lat||report.location.lng!==location.lng)
    throw new Problem(409,"This photograph has already been used for a report. Choose a new photo for a different incident.");
  return report;
}
export async function GET(req:Request,{params}:Context){
  try{
    if(demoMode()) throw new Problem(404,"This endpoint is available in connected mode.");
    const [action,id,name]= (await params).segments;
    if(action==="session"){
      try{return json(await actor());}
      catch(error){
        if(new URL(req.url).searchParams.get("optional")==="true"&&error instanceof Problem&&error.status===401)return json(null);
        throw error;
      }
    }
    if(action==="moderation"){
      if(!canModerate(await actor()))throw new Problem(403,"Moderation access is required.");
      return json(dbResult(await service().from("flags").select("id,report_id,reason,created_at,reports!inner(in_service_area)").eq("reports.in_service_area",true).order("created_at",{ascending:false}).limit(100))?.map(({id,report_id,reason,created_at})=>({id,report_id,reason,created_at})));
    }
    if(action==="reports"&&id) return json((await rowFor(idSchema.parse(id))).report);
    if(action==="media"){
      idSchema.parse(id);z.string().regex(/^[a-z0-9-]+\.jpg$/).parse(name);
      const {report}=await rowFor(id);
      const path=media(id,name);
      if(![report.image,report.thumb,report.restoration?.image,...(report.additions??[])].includes(path)) throw new Problem(404,"Photograph not found.");
      return new Response(new Uint8Array(await download(id+"/"+name)),{headers:{"Content-Type":"image/jpeg","Cache-Control":"public, max-age=300","X-Content-Type-Options":"nosniff"}});
    }
    if(action==="reports"||action==="mine"){
      const db=service();
      const page=z.coerce.number().int().min(0).max(1000).parse(new URL(req.url).searchParams.get("page")??0);
      let query=db.from("reports").select("data").eq("visible",true).eq("in_service_area",true);
      if(action==="mine"){
        const user=await actor();
        const own=dbResult(await db.from("report_private").select("id").eq("owner",user.id).range(page*150,page*150+149));
        if(!own?.length)return json([]);
        query=query.in("id",own.map(r=>r.id));
      }
      return json(dbResult(await query.order("created_at",{ascending:false}).order("id",{ascending:false}).range(action==="mine"?0:page*150,action==="mine"?149:page*150+149))?.map(r=>r.data)??[]);
    }
    if(action==="hotspots")return json(dbResult(await service().rpc("hotspot_cells")));
    throw new Problem(404,"Endpoint not found.");
  }catch(error){return fail(error);}
}
export async function POST(req:Request,{params}:Context){
  try{
    if(demoMode()) throw new Problem(404,"This endpoint is available in connected mode.");
    const url=new URL(req.url);
    const origins=[url.origin,process.env.NEXT_PUBLIC_APP_URL?new URL(process.env.NEXT_PUBLIC_APP_URL).origin:null];
    if(req.headers.has("origin")&&!origins.includes(req.headers.get("origin"))) throw new Problem(403,"Cross-site requests are blocked.");
    const size=Number(req.headers.get("content-length")??0);
    if(size>3500000)throw new Problem(413,"This request exceeds the upload limit.");
    const [action,rawId,operation]=(await params).segments;
    if(action==="auth"){
      const auth=(await session()).auth;
      if(rawId==="signout"){const {error}=await auth.signOut();if(error)throw new Problem(503,"Sign-out did not finish. Try again.");return json({});}
      if(rawId!=="signup"&&rawId!=="signin")throw new Problem(404,"Unknown authentication action.");
      if(rawId==="signup"&&process.env.REPORTIT_PUBLIC_SIGNUP!=="true")throw new Problem(403,"This workspace uses accounts provisioned by its administrator.");
      const credentials=z.object({email:z.email().max(254),password:z.string().min(8).max(128)}).parse(await req.json());
      const emailKey=digest(credentials.email.trim().toLowerCase());
      await slot("auth:"+rawId+":"+emailKey,12,900);
      const site=configuredOrigin(process.env.NEXT_PUBLIC_APP_URL);
      const result=rawId==="signup"?await auth.signUp({...credentials,options:site?{emailRedirectTo:new URL("/auth/callback",site).href}:undefined}):await auth.signInWithPassword(credentials);
      if(result.error)throw new Problem(result.error.status===429?429:400,result.error.status===429?"Authentication is rate limited. Try again later.":rawId==="signin"?"Sign-in failed. Check your credentials and email confirmation.":"We could not create this account. Check the details and try again.");
      const signedIn=result.data.session&&result.data.user?await actorProfile(result.data.user):null;
      return json({confirmation:!result.data.session,actor:signedIn});
    }
    const user=await actor();
    await slot("writes:"+user.id,55,3600);
    const db=service();
    if(action==="moderation"){
      if(!canModerate(user))throw new Problem(403,"Moderation access is required.");
      const {flag,hide}=z.object({flag:z.number().int().positive(),hide:z.boolean()}).parse(await req.json());
      dbResult(await db.rpc("review_flag",{p_flag:flag,p_hide:hide}));
      return json({});
    }
    if(action==="geocode"){
      const p=locationSchema.pick({lat:true,lng:true}).parse(await req.json());
      await requireServiceArea(p);
      const contact=process.env.NOMINATIM_CONTACT;
      if(!contact)throw new Problem(503,"Address lookup is disabled. Enter the address manually.");
      const lat=p.lat.toFixed(5),lon=p.lng.toFixed(5);
      return json(await cache("geo:"+lat+":"+lon,2592000,async()=>{
        await slot("nominatim-global",1,2);
        const upstream=new URL(process.env.NOMINATIM_URL??"https://nominatim.openstreetmap.org/reverse");
        upstream.search=new URLSearchParams({lat,lon,format:"jsonv2",email:contact}).toString();
        const reply=await fetch(upstream,{headers:{"User-Agent":"ReportIt civic demo ("+contact+")","Accept-Language":"en"},signal:AbortSignal.timeout(4500)});
        if(!reply.ok)throw new Problem(502,"Address lookup is unavailable. Enter the address manually.");
        const d=await reply.json();
        if(!d.display_name)throw new Problem(404,"No address found. Enter it manually.");
        return {address:String(d.display_name).slice(0,360),locality:String(d.address?.suburb??d.address?.neighbourhood??d.address?.city??"Udaipur").slice(0,100)};
      }));
    }
    if(action==="clusters"){
      const ids=z.array(idSchema).min(2).max(30).parse(await req.json());
      const records=dbResult(await db.from("reports").select("data").eq("visible",true).eq("in_service_area",true).in("id",ids).order("id"))??[];
      if(records.length<2)throw new Problem(400,"Select at least two published reports.");
      return json(await gemini("cluster",z.object({summary:z.string().max(600)}),records.map(r=>({title:r.data.analysis.title,category:r.data.analysis.category,status:r.data.status})),[],user.id));
    }
    if(action==="analyze"||(action==="reports"&&!rawId)){
      if(user.role!=="citizen")throw new Problem(403,"Use a citizen account to publish a report.");
      const form=await req.formData();
      const location=locationSchema.parse(JSON.parse(String(form.get("location"))));
      await requireServiceArea(location);
      const {image,thumb}=await photograph(form.get("photo"));
      const signature=digest(image);
      if(action==="analyze"){
        if(form.get("analysisConsent")!=="yes")throw new Problem(400,"Confirm that this photograph can be sent to Gemini.");
        const context=z.string().trim().max(500).parse(String(form.get("context")??""));
        const analysis=await gemini("analyze",analysisSchema,{confirmedLocation:location,reporterContext:context},[image],user.id);
        const ticket=randomUUID();
        dbResult(await db.from("service_cache").insert({key:"ticket:"+ticket,expires:new Date(Date.now()+3600000).toISOString(),value:{analysis,signature,location,user:user.id}}));
        const nearby=analysis.isCivicIssue?(await nearest(location)).filter(r=>r.analysis.category===analysis.category&&r.status!=="Resolved"&&Date.now()-Date.parse(r.createdAt)<45*86400000).slice(0,5):[];
        return json({analysis,ticket,nearby});
      }
      if(form.get("privacy")!=="yes")throw new Problem(400,"Confirm the photo is safe to publish.");
      const key="ticket:"+z.uuid().parse(form.get("ticket"));
      const record=dbResult(await db.from("service_cache").select("value").eq("key",key).gt("expires",new Date().toISOString()).maybeSingle())?.value;
      if(!record||record.signature!==signature||record.user!==user.id||JSON.stringify(locationSchema.parse(record.location))!==JSON.stringify(location)||!record.analysis.isCivicIssue) throw new Problem(400,"Analyse this photo and location again before publishing.");
      const analysis={...analysisSchema.parse(record.analysis),...editSchema.parse(JSON.parse(String(form.get("edits"))))};
      const existing=await ownDuplicate(user.id,signature,location);
      if(existing)return json({...existing,duplicate:true});
      const relatedIds=z.array(idSchema).max(5).parse(JSON.parse(String(form.get("related")??"[]")));
      const related=relatedIds.length?(await nearest(location)).filter(r=>relatedIds.includes(r.id)).map(r=>r.id):[];
      const id="RI-"+randomUUID();
      const date=new Date().toISOString();
      const report:Report={id,analysis,location,related,demo:user.demonstration===true,aiSource:"gemini",image:media(id,"original.jpg"),thumb:media(id,"thumb.jpg"),status:"Reported",authority:departments[analysis.category],createdAt:date,timeline:[{date,status:"Reported",note:"Published and assigned to an internal ReportIt queue."}]};
      const paths=[id+"/original.jpg",id+"/thumb.jpg"];
      try{
        await upload(paths[0],image); await upload(paths[1],thumb);
      }catch(error){await db.storage.from("reportit-evidence").remove(paths);throw error;}
      const result=await db.rpc("publish_report",{p_data:report,p_owner:user.id,p_digest:signature});
      if(result.error?.code==="23505"){
        await db.storage.from("reportit-evidence").remove(paths);
        const duplicate=await ownDuplicate(user.id,signature,location);
        if(duplicate)return json({...duplicate,duplicate:true});
      }
      if(result.error){
        // A lost database response can follow a committed transaction. Keep the
        // evidence unless the database confirms this request did not publish it.
        const committed=await db.from("reports").select("id").eq("id",id).maybeSingle();
        if(!committed.error&&committed.data)return json(report,201);
        if(!committed.error)await db.storage.from("reportit-evidence").remove(paths);
        dbResult(result);
      }
      return json(report,201);
    }
    if(action!=="reports"||!rawId)throw new Problem(404,"Endpoint not found.");
    const id=idSchema.parse(rawId);
    const {report,version}=await rowFor(id);
    if(operation==="flag"){
      const reason=z.string().trim().min(5).max(500).parse((await req.json()).reason);
      dbResult(await db.from("flags").upsert({report_id:id,reporter:user.id,reason},{onConflict:"report_id,reporter"}));
      return json({});
    }
    if(operation==="duplicates"){
      const candidates=(await nearest(report.location)).filter(r=>r.id!==id&&r.analysis.category===report.analysis.category).slice(0,3);
      if(candidates.length===0)return json({matches:[]});
      const photos=await Promise.all([report,...candidates].map(findPhoto));
      const available=photos.flatMap(image=>image?[image]:[]);
      const result=await gemini("duplicates",z.object({matches:z.array(idSchema).max(3)}),[report,...candidates].map((r,i)=>({id:r.id,date:r.createdAt,title:r.analysis.title,description:r.analysis.publicPost,location:r.location,photo:photos[i]?photos.slice(0,i+1).filter(Boolean).length:null})),available,user.id);
      return json({matches:result.matches.filter(match=>candidates.some(r=>r.id===match))});
    }
    const date=new Date().toISOString();
    let newPath:string|undefined;
    let newImage:Buffer|undefined;
    if(operation==="restore"||operation==="evidence"){
      if(operation==="restore"&&!canMove(report,"Review pending",user,true))throw new Problem(403,"Only the assigned authority can submit restoration from In progress.");
      if(operation==="evidence"){
        const owner=dbResult(await db.from("report_private").select("owner").eq("id",id).maybeSingle())?.owner;
        if(owner!==user.id||report.status==="Resolved"||(report.additions?.length??0)>=4)throw new Problem(403,"Only the reporter can add up to four photos while the report is open.");
      }
      const form=await req.formData();
      if(form.get("privacy")!=="yes")throw new Problem(400,"Confirm this photo is safe to publish.");
      const note=z.string().trim().max(500).parse(String(form.get("note")??""));
      const {image}=await photograph(form.get("photo"));
      const name=randomUUID()+".jpg";
      newPath=id+"/"+name;
      newImage=image;
      if(operation==="restore"){
        const original=await findPhoto(report);
        if(!original)throw new Problem(409,"This report has no original upload for comparison.");
        const assessment=await gemini("restore",assessmentSchema,{title:report.analysis.title,address:report.location.address},[original,image],user.id);
        report.restoration={image:media(id,name),assessment,note,review:"pending"};
        report.status="Review pending";
      }else{report.additions=[...report.additions??[],media(id,name)];}
      report.timeline.push({date,status:report.status,note:note||(operation==="restore"?"Restoration evidence is awaiting human review.":"Reporter added a photograph.")});
    }else if(operation==="note"){
      if(!canPostProgress(report,user))throw new Problem(403,"Only the assigned authority can add a note while work is active.");
      const {note}=z.object({note:z.string().trim().min(3).max(500)}).parse(await req.json());
      report.timeline.push({date,status:report.status,note});
    }else if(operation==="update"){
      const {status,note}=z.object({status:z.enum(statuses),note:z.string().trim().min(3).max(500)}).parse(await req.json());
      if(!canMove(report,status,user))throw new Problem(403,"Your role, or this report’s current status, does not allow that update.");
      if(report.status==="Review pending"&&report.restoration)report.restoration.review=status==="Resolved"?"approved":"rejected";
      report.status=status;
      if(status==="Resolved")report.resolvedAt=date;
      else delete report.resolvedAt;
      report.timeline.push({date,status,note});
    }else throw new Problem(404,"Endpoint not found.");
    try{
      if(newPath&&newImage)await upload(newPath,newImage);
      const updated=dbResult(await db.from("reports").update({data:report,status:report.status,version:version+1}).eq("id",id).eq("version",version).eq("visible",true).select("id").maybeSingle());
      if(!updated)throw new Problem(409,"Someone updated this report. Review the latest entry and try again.");
    }catch(error){if(newPath)await db.storage.from("reportit-evidence").remove([newPath]);throw error;}
    return json(report);
  }catch(error){return fail(error);}
}
