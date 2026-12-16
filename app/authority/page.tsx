"use client";
import Link from "next/link";
import {useState} from "react";
import {ShieldCheck,Upload} from "lucide-react";
import {api,useApp} from "@/components/shell";
import {Comparison,ReportCard,StatusTag} from "@/components/report-card";
import {Moderation} from "@/components/moderation";
import {canModerate,canMove,canPostProgress,hasGeminiAssessment,statuses,type Report,type Status} from "@/lib/domain";
import {statusAppearance} from "@/lib/discovery";
import {demoAfter,exampleAssessment} from "@/lib/demo";
import {asData,prepare} from "@/lib/photo";
export default function Authority(){
  const {actor,demo,role,reports,save}=useApp();
  const [id,setId]=useState("");
  const [stage,setStage]=useState("");
  const [search,setSearch]=useState("");
  const [note,setNote]=useState("");
  const [proof,setProof]=useState<File|null>(null);
  const [sample,setSample]=useState(false);
  const [privacy,setPrivacy]=useState(false);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const rows=actor?.role==="reviewer"?reports:actor?.role==="authority"?reports.filter(r=>actor.authority==="*"||actor.authority===r.authority):[];
  const query=search.trim().toLowerCase();
  const filtered=rows.filter(r=>(!stage||r.status===stage)&&[r.id,r.analysis.title,r.analysis.category,r.location.address].join(" ").toLowerCase().includes(query));
  const current=rows.find(r=>r.id===id);
  async function update(target:Status){
    if(!actor||!current)return;
    setBusy(true);setMessage("");
    try{
      let report:Report;
      if(target==="Review pending"&&(!privacy||(!proof&&!sample)))throw Error("Select a restoration photo and confirm it’s safe to publish.");
      if(target!=="Review pending"&&note.trim().length<3)throw Error("Add a short public note before updating the report.");
      if(demo){
        if(!canMove(current,target,actor,target==="Review pending"))throw Error("This update is unavailable to your current role.");
        const date=new Date().toISOString();
        report={...current,status:target,resolvedAt:target==="Resolved"?date:undefined,timeline:[...current.timeline,{date,status:target,note:note.trim()||"Example restoration submitted for review."}]};
        if(target==="Review pending")report.restoration={image:sample?demoAfter:await asData(await prepare(proof!)),note,assessment:exampleAssessment,review:"pending"};
        if(current.status==="Review pending"&&report.restoration)report.restoration={...report.restoration,review:target==="Resolved"?"approved":"rejected"};
      }else if(target==="Review pending"){
        const form=new FormData();form.set("photo",await prepare(proof!));form.set("privacy","yes");form.set("note",note);
        report=await api<Report>("reports/"+current.id+"/restore",form);
      }else report=await api<Report>("reports/"+current.id+"/update",{status:target,note});
      save(report);setNote("");setPrivacy(false);setProof(null);setSample(false);setMessage("Updated: "+target);
    }catch(e){setMessage((e as Error).message);}finally{setBusy(false);}
  }
  async function postNote(){
    if(!actor||!current||!canPostProgress(current,actor))return;
    const text=note.trim();
    if(text.length<3){setMessage("Add a short public note before publishing.");return;}
    setBusy(true);setMessage("");
    try{
      const entry={date:new Date().toISOString(),status:current.status,note:text};
      const report=demo?{...current,timeline:[...current.timeline,entry]}:await api<Report>("reports/"+current.id+"/note",{note:text});
      save(report);setNote("");setMessage("Progress note published.");
    }catch(error){setMessage((error as Error).message);}finally{setBusy(false);}
  }
  return <div className="wrap section"><p className="city-label"><ShieldCheck size={16}/> Internal operations</p><div className="section-head"><div><h1>Authority desk</h1><p className="lead">Triage reports, record work and submit photographic evidence for review.</p></div>{demo&&<label>Demonstration role<select value={actor?.role??"citizen"} onChange={e=>{role(e.target.value as "citizen"|"authority"|"reviewer");setMessage("");}}><option value="citizen">Demo citizen</option><option value="authority">Demo authority</option><option value="reviewer">Demo reviewer</option></select></label>}</div><p className="notice">This is a ReportIt internal queue. Updates here do not represent actions taken by a government body.</p>
    {actor?.demonstration&&<p className="notice">Demonstration staff account. Actions are logged inside ReportIt.</p>}{actor?.role==="administrator"?null:!actor||actor.role==="citizen"?<div className="empty">{demo?"Select Demo authority to work an issue, or Demo reviewer to review evidence.":<Link href="/dashboard">Sign in with an authorised ReportIt staff account.</Link>}</div>:<div className="desk-grid"><aside className="form-panel"><label>Search queue<input value={search} placeholder="Issue, address or report ID" onChange={e=>setSearch(e.target.value)}/></label><label>Queue status<select value={stage} onChange={e=>setStage(e.target.value)}><option value="">All statuses</option>{statuses.map(s=><option key={s} value={s}>{statusAppearance[s].label}</option>)}</select></label>{filtered.length?filtered.map(r=><ReportCard key={r.id} report={r} selected={id===r.id} onSelect={()=>{if(busy)return;setId(r.id);setNote("");setMessage("");setProof(null);setSample(false);setPrivacy(false);}}/>):<p>No reports match this queue.</p>}</aside>
    <section className="form-panel">{current?<><StatusTag status={current.status}/><h2>{current.analysis.title}</h2><p>{current.location.address} · {current.authority}</p><Link href={"/issues/"+current.id}>View public record</Link><details><summary>Formal complaint draft</summary><pre>{current.analysis.formalComplaint}</pre></details>
    {current.restoration&&<><Comparison before={current.image} after={current.restoration.image}/><div className="notice"><strong>{hasGeminiAssessment(current)?"Gemini advisory assessment":"Example assessment"}</strong><p>{current.restoration.assessment.assessment.replaceAll("_"," ").toLowerCase()} · {Math.round(current.restoration.assessment.confidence*100)}% model confidence</p><p>{current.restoration.assessment.recommendedReviewAction}</p><p>{current.restoration.assessment.limitations.join(" ")}</p></div></>}
    <label>Public note<textarea disabled={busy} maxLength={500} value={note} onChange={e=>setNote(e.target.value)} placeholder="Describe the action or explain your review decision."/></label>
    {canPostProgress(current,actor)&&<div><button className="button secondary" disabled={busy} onClick={()=>void postNote()}>Publish progress note</button></div>}
    {canMove(current,"Review pending",actor,true)&&<div className="upload-box"><label><Upload size={18}/> Restoration photograph<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{setProof(e.target.files?.[0]??null);setSample(false);}}/></label>{demo&&<button className="button secondary" onClick={()=>setSample(true)}>{sample?"Sample selected":"Use example restoration"}</button>}<label className="check"><input type="checkbox" checked={privacy} onChange={e=>setPrivacy(e.target.checked)}/> I checked that the restoration photo is safe to publish.</label></div>}
    <div className="actions">{statuses.filter(s=>canMove(current,s,actor,s==="Review pending")).map(s=><button key={s} className="button primary" disabled={busy} onClick={()=>void update(s)}>{{Acknowledged:"Acknowledge","In progress":current.status==="Review pending"?"Reject evidence":"Start work","Review pending":"Submit restoration",Resolved:"Confirm resolution",Reopened:"Reopen report"}[s as Exclude<Status,"Reported">]}</button>)}</div>{busy&&<p role="status">{demo?"Saving the update…":"Processing the update and any supplied evidence…"}</p>}{message&&<p className="notice" role="status">{message}</p>}</>:<div className="empty">Select a report to see its complaint and available actions.</div>}</section></div>}
    {!demo&&actor&&canModerate(actor)&&<Moderation/>}
  </div>;
}
