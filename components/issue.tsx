"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {ArrowLeft,Copy,Download,Flag,MapPin,Share2} from "lucide-react";
import {Comparison,StatusTag} from "./report-card";
import {api,useApp} from "./shell";
import {CivicMap} from "./map";
import {dateLabel,hasGeminiAssessment,type Report} from "@/lib/domain";
import {asData,prepare} from "@/lib/photo";
export function Issue({id}:{id:string}){
  const {reports,demo,actor,mine,save,loading}=useApp();
  const [single,setSingle]=useState<Report>();
  const [notFound,setNotFound]=useState(false);
  const [message,setMessage]=useState("");
  const [panel,setPanel]=useState<"flag"|"evidence"|null>(null);
  const [reason,setReason]=useState("");
  const [photo,setPhoto]=useState<File>();
  const [privacy,setPrivacy]=useState(false);
  const [busy,setBusy]=useState(false);
  const [matches,setMatches]=useState<string[]|null>(null);
  const feedReport=reports.find(r=>r.id===id);
  useEffect(()=>{if(demo||feedReport)return;let live=true;void api<Report>("reports/"+encodeURIComponent(id)).then(r=>{if(live)setSingle(r);}).catch(()=>{if(live){setSingle(undefined);setNotFound(true);}});return()=>{live=false;};},[demo,id,feedReport]);
  const r=feedReport??(single?.id===id?single:undefined);
  if(!r)return <div className="wrap section"><h1>{demo||notFound?"Report unavailable":"Loading report…"}</h1><p>{demo?"Reports you create in demo mode are only available in this browser.":loading?"Loading public records.":"The report may have been removed or the service may be unavailable."}</p><Link href="/map">Return to map</Link></div>;
  async function copy(text:string){try{await navigator.clipboard.writeText(text);setMessage("Copied.");}catch{setMessage("Clipboard unavailable. Select and copy the text directly.");}}
  async function poster(report:Report){
    try{
      const img=new Image();img.src=report.image;await img.decode();
      const canvas=document.createElement("canvas");canvas.width=1000;canvas.height=940;const ctx=canvas.getContext("2d");if(!ctx)throw Error();
      ctx.fillStyle="#f8fafc";ctx.fillRect(0,0,1000,940);ctx.fillStyle="#2563eb";ctx.font="bold 48px sans-serif";ctx.fillText("ReportIt",48,78);ctx.fillStyle="#0f172a";ctx.font="24px sans-serif";ctx.fillText(report.id,48,120,900);
      const scale=Math.max(904/img.width,505/img.height);ctx.save();ctx.beginPath();ctx.rect(48,155,904,505);ctx.clip();ctx.drawImage(img,48+(904-img.width*scale)/2,155+(505-img.height*scale)/2,img.width*scale,img.height*scale);ctx.restore();
      ctx.font="bold 38px sans-serif";ctx.fillText(report.analysis.title,48,724,904);ctx.font="25px sans-serif";ctx.fillText(report.location.address,48,770,904);ctx.fillText(report.status+" · "+report.analysis.category+" · "+report.analysis.severity+" visual severity",48,810,904);ctx.fillText(report.authority+" internal queue · "+dateLabel(report.createdAt),48,850,904);ctx.fillText(report.demo?"Synthetic demo record":"ReportIt public incident record",48,898,904);
      const a=document.createElement("a");a.href=canvas.toDataURL("image/png");a.download=report.id+".png";a.click();
    }catch{setMessage("The poster could not be generated from this photograph.");}
  }
  async function submit(){
    if(!r)return;
    setBusy(true);setMessage("");
    try{
      if(panel==="flag"){
        if(reason.trim().length<5)throw Error("Add a short reason for the flag.");
        if(demo){const flags=JSON.parse(localStorage.getItem("reportit-demo-flags")??"{}");flags[r.id]=reason;localStorage.setItem("reportit-demo-flags",JSON.stringify(flags));}else await api("reports/"+r.id+"/flag",{reason});
        setMessage(demo?"Flag recorded on this device.":"Flag submitted for moderation.");
      }else{
        if(!photo||!privacy)throw Error("Select a photo and confirm that it is safe to publish.");
        const file=await prepare(photo);
        if(demo){if((r.additions?.length??0)>=4)throw Error("You can add up to four photos.");save({...r,additions:[...r.additions??[],await asData(file)],timeline:[...r.timeline,{date:new Date().toISOString(),status:r.status,note:"Reporter added evidence."}]});}
        else{const f=new FormData();f.set("photo",file);f.set("privacy","yes");f.set("note","Reporter added evidence.");save(await api<Report>("reports/"+r.id+"/evidence",f));}
        setMessage("Evidence added.");
      }
      setPanel(null);
    }catch(e){setMessage((e as Error).message);}finally{setBusy(false);}
  }
  return <article className="wrap section"><Link className="back-link" href="/map"><ArrowLeft size={16}/> Back to map</Link><div className="issue-grid"><div><p className="city-label">{r.id} {r.demo&&" · Synthetic demo"}</p><h1>{r.analysis.title}</h1><div className="actions"><StatusTag status={r.status}/><span>{r.analysis.category} · {r.analysis.severity.toLowerCase()} visual severity</span></div><img className="issue-photo" src={r.image} alt={"Original evidence: "+r.analysis.title}/><div className="actions"><button className="button secondary" onClick={()=>void copy(location.href)}><Copy size={16}/> Copy link</button><button className="button secondary" onClick={async()=>{if(navigator.share){try{await navigator.share({title:r.analysis.title,url:location.href});}catch{}}else await copy(location.href);}}><Share2 size={16}/> Share</button><button className="button secondary" onClick={()=>void poster(r)}><Download size={16}/> Download poster</button></div>
    <h2>What was reported</h2><p>{r.analysis.publicPost}</p><p>{r.analysis.recommendedAction}</p><details><summary>Visible evidence and limitations</summary><ul>{[...r.analysis.visibleEvidence,...r.analysis.limitations].map((s,i)=><li key={i}>{s}</li>)}</ul><p>{r.analysis.severityReason}</p>{r.analysis.hindiSummary&&<p lang="hi">{r.analysis.hindiSummary}</p>}</details>
    {r.restoration&&<section className="issue-section"><h2>Restoration evidence</h2><Comparison before={r.image} after={r.restoration.image}/><p>{r.restoration.note}</p><p>Human review: {r.restoration.review}. {hasGeminiAssessment(r)?"Gemini advisory assessment":"Example assessment"}: {r.restoration.assessment.assessment.replaceAll("_"," ").toLowerCase()}.</p>{r.resolvedAt&&<p>Resolved {dateLabel(r.resolvedAt)} · {r.authority} internal queue</p>}</section>}
    {!!r.additions?.length&&<div className="photo-strip">{r.additions.map((src,i)=><img key={src} src={src} alt={"Additional evidence "+(i+1)}/>)}</div>}
    {!!r.related.length&&<div><h3>Related reports</h3>{r.related.map(id=><p key={id}><Link href={"/issues/"+id}>{id}</Link></p>)}</div>}
    {!demo&&actor&&<div className="issue-section"><button className="button secondary" disabled={busy} onClick={async()=>{setBusy(true);setMessage("");try{setMatches((await api<{matches:string[]}>("reports/"+r.id+"/duplicates",{})).matches);}catch(e){setMessage((e as Error).message);}finally{setBusy(false);}}}>Check for similar reports with Gemini</button>{matches&&(matches.length?<ul>{matches.map(id=><li key={id}><Link href={"/issues/"+id}>{id}</Link></li>)}</ul>:<p role="status">No suggested matches nearby.</p>)}</div>}
    </div><aside className="issue-aside"><div className="form-panel"><h2>Incident details</h2><p><MapPin size={17}/> {r.location.address}</p><div className="mini-map"><CivicMap pin={[r.location.lat,r.location.lng]} compact/></div><dl><dt>Reported</dt><dd>{dateLabel(r.createdAt)}</dd><dt>Assigned internal queue</dt><dd>{r.authority}</dd></dl><details><summary>Formal complaint draft</summary><pre>{r.analysis.formalComplaint}</pre><button className="button secondary" onClick={()=>void copy(r.analysis.formalComplaint)}>Copy complaint</button><p>Stored inside ReportIt. No government delivery.</p></details></div><div className="form-panel"><h2>Activity</h2><ol className="timeline">{r.timeline.map((item,i)=><li key={i}><StatusTag status={item.status}/><small>{dateLabel(item.date)}</small><p>{item.note}</p></li>)}</ol></div><div className="actions">{actor&&<button className="button plain" onClick={()=>setPanel("flag")}><Flag size={16}/> Flag a concern</button>}{actor?.role==="citizen"&&mine.includes(r.id)&&r.status!=="Resolved"&&<button className="button secondary" onClick={()=>setPanel("evidence")}>Add evidence</button>}</div>
    {panel&&<div className="form-panel">{panel==="flag"?<label>What should we review?<textarea value={reason} maxLength={500} onChange={e=>setReason(e.target.value)}/></label>:<><label>Additional photograph<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setPhoto(e.target.files?.[0])}/></label><label className="check"><input type="checkbox" checked={privacy} onChange={e=>setPrivacy(e.target.checked)}/> Safe to publish</label></>}<button className="button primary" disabled={busy} onClick={()=>void submit()}>{panel==="flag"?"Submit flag":"Publish evidence"}</button> <button className="button plain" onClick={()=>setPanel(null)}>Cancel</button></div>}{message&&<p className="notice" role="status">{message}</p>}</aside></div></article>;
}
