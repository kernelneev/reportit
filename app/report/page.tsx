"use client";
import Link from "next/link";
import {useRef,useState} from "react";
import {ArrowLeft,ArrowRight,Camera,CheckCircle2,ImagePlus,LocateFixed,MapPin,Sparkles} from "lucide-react";
import {CivicMap} from "@/components/map";
import {api,useApp} from "@/components/shell";
import {StatusTag} from "@/components/report-card";
import {analysisSchema,categories,departments,distance,editSchema,locationSchema,type Analysis,type Location,type Report} from "@/lib/domain";
import {inServiceArea,outsideServiceArea} from "@/lib/city";
import {demoEvidence,exampleAnalysis} from "@/lib/demo";
import {asData,prepare,thumbnail} from "@/lib/photo";
export default function ReportPage(){
  const {actor,demo,reports,save}=useApp();
  const [step,setStep]=useState(1);
  const [file,setFile]=useState<File|null>(null);
  const [preview,setPreview]=useState("");
  const [point,setPoint]=useState<[number,number]>();
  const [source,setSource]=useState<Location["source"]>("manual");
  const [address,setAddress]=useState("");
  const [locality,setLocality]=useState("");
  const [category,setCategory]=useState<Analysis["category"]>("Roads");
  const [analysis,setAnalysis]=useState<Analysis|null>(null);
  const [candidates,setCandidates]=useState<Report[]>([]);
  const [related,setRelated]=useState<string[]>([]);
  const [ticket,setTicket]=useState("");
  const [privacy,setPrivacy]=useState(false);
  const [analysisConsent,setAnalysisConsent]=useState(false);
  const [context,setContext]=useState("");
  const [busy,setBusy]=useState("");
  const [error,setError]=useState("");
  const [locationError,setLocationError]=useState("");
  const [published,setPublished]=useState<Report|null>(null);
  const [alreadyPublished,setAlreadyPublished]=useState(false);
  const locationRevision=useRef(0);
  const submitting=useRef(false);
  function selectLocation([lat,lng]:[number,number],input:Location["source"]){
    setAddress("");setLocality("");setLocationError("");
    if(!inServiceArea({lat,lng})){
      setPoint(undefined);setSource("manual");setLocationError(outsideServiceArea);return;
    }
    setPoint([lat,lng]);setSource(input);setError("");
  }
  async function choose(selected:File,captured=false){
    const revision=++locationRevision.current;
    setBusy("Preparing photograph…");setError("");setLocationError("");
    try{
      const image=await prepare(selected),preview=await asData(image);
      if(revision!==locationRevision.current)return;
      setFile(image);setPreview(preview);setPoint(undefined);setAddress("");setLocality("");setSource("manual");setPrivacy(false);setAnalysisConsent(false);
      const coords=await import("exifr").then(({gps})=>gps(selected)).catch(()=>null);
      if(revision!==locationRevision.current)return;
      if(coords&&Number.isFinite(coords.latitude)&&Number.isFinite(coords.longitude)){selectLocation([coords.latitude,coords.longitude],"exif");}
      else if(captured)locate();
    }catch(e){setError((e as Error).message);}finally{setBusy("");}
  }
  function locate(){
    if(!navigator.geolocation){setError("Location is unavailable. Select a point on the map.");return;}
    const revision=++locationRevision.current;
    navigator.geolocation.getCurrentPosition(({coords})=>{
      if(revision!==locationRevision.current)return;
      selectLocation([coords.latitude,coords.longitude],"device");
    },()=>{
      if(revision===locationRevision.current)setError("Location permission is unavailable. Select a point on the map.");
    },{timeout:8000});
  }
  function confirmed(){return locationSchema.safeParse({lat:point?.[0],lng:point?.[1],address,locality,source});}
  async function analyse(){
    const p=confirmed();
    if(!p.success||!file){setError("Select a map location and fill in the address and locality.");return;}
    setBusy(demo?"Preparing an example draft…":"Gemini is reviewing your photo and preparing an advisory draft…");setError("");setRelated([]);
    try{
      if(demo){
        setAnalysis(exampleAnalysis(category,address));
        setCandidates(reports.filter(r=>r.analysis.category===category&&r.status!=="Resolved"&&distance(p.data,r.location)<220).slice(0,5));
      }else{
        const form=new FormData();form.set("photo",file);form.set("location",JSON.stringify(p.data));form.set("context",context);form.set("analysisConsent",analysisConsent?"yes":"no");
        const result=await api<{analysis:Analysis;ticket:string;nearby:Report[]}>("analyze",form);
        setAnalysis(analysisSchema.parse(result.analysis));setTicket(result.ticket);setCandidates(result.nearby);
      }
      setStep(3);
    }catch(e){setError((e as Error).message);}finally{setBusy("");}
  }
  async function publish(){
    if(submitting.current)return;
    const p=confirmed(),edits=editSchema.safeParse(analysis);
    if(!p.success||!analysis?.isCivicIssue||!edits.success||!file||!privacy){setError("Complete the draft and confirm the photo is safe to publish.");return;}
    submitting.current=true;setBusy("Publishing the report…");setError("");
    try{
      let report:Report;
      if(demo){
        const date=new Date().toISOString();
        report={id:"RI-D-"+crypto.randomUUID().slice(0,12),analysis:{...analysis,...edits.data},location:p.data,image:preview,thumb:await thumbnail(file),authority:departments[edits.data.category],status:"Reported",createdAt:date,timeline:[{date,status:"Reported",note:"Published to the local demonstration queue."}],demo:true,related};
      }else{
        const form=new FormData();form.set("photo",file);form.set("location",JSON.stringify(p.data));form.set("ticket",ticket);form.set("edits",JSON.stringify(edits.data));form.set("related",JSON.stringify(related));form.set("privacy","yes");
        const {duplicate,...saved}=await api<Report&{duplicate?:boolean}>("reports",form);
        setAlreadyPublished(duplicate===true);report=saved;
      }
      save(report,true);setPublished(report);
    }catch(e){setError((e as Error).message);}finally{submitting.current=false;setBusy("");}
  }
  if(published)return <div className="wrap narrow section"><div className="success-panel"><CheckCircle2 size={42}/><h1>{alreadyPublished?"Report already published":"Report published"}</h1><p>{published.analysis.title}</p><p>{published.id} · {published.authority} internal queue</p><StatusTag status={published.status}/><div className="actions"><Link className="button primary" href={"/?id="+published.id}>View on map <ArrowRight size={17}/></Link><Link className="button secondary" href={"/issues/"+published.id}>Share report</Link></div></div></div>;
  return <div className="wrap narrow section"><p className="city-label"><Camera size={16}/> Citizen reporting</p><h1>Report an issue</h1><p className="lead">Add evidence, confirm the location and review the draft.</p>
    {!demo&&!actor?<div className="notice">Sign in as a citizen to submit a report. <Link href="/dashboard">Open your account</Link></div>:actor?.role!=="citizen"?<div className="notice">Use a citizen session to report an issue. <Link href="/dashboard">Switch account</Link></div>:<>
    <ol className="progress-steps">{["Photograph","Location","Review"].map((label,index)=><li className={step>=index+1?"current":""} key={label}><span>{index+1}</span>{label}</li>)}</ol>
    {step===1&&<div className="form-panel"><h2>Photograph the issue</h2><p>Keep faces and vehicle registration plates outside the frame. Photos you publish will be visible to the public.</p>{preview&&<img className="upload-preview" src={preview} alt="Selected evidence"/>}<div className="upload-box"><label className="button primary upload-label"><Camera size={18}/> Take a photo<input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={e=>{const f=e.target.files?.[0];if(f)void choose(f,true);}}/></label><label className="button secondary upload-label"><ImagePlus size={18}/> Upload a photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{const f=e.target.files?.[0];if(f)void choose(f);}}/></label>{demo&&<button className="button plain" disabled={!!busy} onClick={async()=>{try{const res=await fetch(demoEvidence);if(!res.ok)throw Error("Sample photo unavailable.");await choose(new File([await res.blob()],"demo.jpg",{type:"image/jpeg"}));}catch(e){setError((e as Error).message);}}}>Use synthetic sample</button>}</div><button className="button primary" disabled={!file||!!busy} onClick={()=>{setStep(2);setError("");}}>Confirm location <ArrowRight size={17}/></button></div>}
    {step===2&&<div className="form-panel"><h2>Where is the issue?</h2><p>Click or tap the map, or use the device location if you are at the site.</p><div className="pin-map"><CivicMap pin={point} onPin={p=>{locationRevision.current++;selectLocation(p,"manual");}} compact/></div><div className="actions"><button className="button secondary" onClick={locate}><LocateFixed size={17}/> Use my location</button>{!demo&&<button className="button secondary" disabled={!point||!!busy} onClick={async()=>{if(!point)return;const revision=locationRevision.current;setBusy("Looking up the address…");setError("");try{const a=await api<{address:string;locality:string}>("geocode",{lat:point[0],lng:point[1]});if(revision===locationRevision.current){setAddress(a.address);setLocality(a.locality);}}catch(e){setError((e as Error).message);}finally{setBusy("");}}}>Find address</button>}{demo&&<button className="button secondary" onClick={()=>{locationRevision.current++;selectLocation([24.5657,73.7262],"manual");setAddress("Hiran Magri, Udaipur");setLocality("Hiran Magri");setSource("manual");}}>Use example location</button>}</div><p className="subtle"><MapPin size={15}/>{point?point.map(n=>n.toFixed(5)).join(", ")+" · "+source:"Select a point to continue"}</p><div className="form-grid"><label>Address<input value={address} onChange={e=>setAddress(e.target.value)} placeholder="Street or nearby landmark" maxLength={360}/></label><label>Locality<input value={locality} onChange={e=>setLocality(e.target.value)} placeholder="Neighbourhood" maxLength={100}/></label></div>{demo&&<label>Example classification<select value={category} onChange={e=>setCategory(e.target.value as Analysis["category"])}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>}{!demo&&<><label>Additional context (optional)<textarea maxLength={500} value={context} onChange={e=>setContext(e.target.value)} /></label><label className="check"><input type="checkbox" checked={analysisConsent} onChange={e=>setAnalysisConsent(e.target.checked)}/> Send this photo and location to Gemini for analysis. I checked for private details.</label></>}<div className="actions"><button className="button plain" onClick={()=>setStep(1)}><ArrowLeft size={17}/> Back</button><button className="button primary" disabled={!!busy||!confirmed().success||(!demo&&!analysisConsent)} onClick={()=>void analyse()}><Sparkles size={17}/>{demo?"Generate example draft":"Analyse with Gemini"}</button></div></div>}
    {step===3&&analysis&&<div className="form-panel"><h2>Review the draft</h2><p className="notice">{demo?"Example analysis. Gemini did not review the photograph.":"Gemini suggested the issue, classification, visible severity, public description, complaint and routing. Review the advisory draft before publishing."}</p>{!analysis.isCivicIssue?<><p>{analysis.description||"A civic issue wasn’t clear in this photograph. Try a wider or sharper image."}</p><button className="button secondary" onClick={()=>setStep(1)}>Replace photograph</button><button className="button secondary" onClick={()=>setStep(2)}>Add context and retry</button></>:<>
      <label>Issue title<input value={analysis.title} onChange={e=>setAnalysis({...analysis,title:e.target.value})} maxLength={120}/></label><label>Category<select value={analysis.category} onChange={e=>setAnalysis({...analysis,category:e.target.value as Analysis["category"]})}>{categories.map(c=><option key={c}>{c}</option>)}</select></label><p>{analysis.severity} visual severity · {departments[analysis.category]} internal queue</p><p className="subtle">{demo?"Example routing":"Gemini routing suggestion"} · {analysis.suggestedAuthorityType}</p><label>Public report<textarea value={analysis.publicPost} onChange={e=>setAnalysis({...analysis,publicPost:e.target.value})} maxLength={800}/></label><label>Formal complaint draft<textarea rows={6} value={analysis.formalComplaint} onChange={e=>setAnalysis({...analysis,formalComplaint:e.target.value})} maxLength={3000}/></label>
      {!!analysis.possibleLandmarks.length&&<p>Possible landmarks: {analysis.possibleLandmarks.join(", ")}. Confirm these independently.</p>}{!!candidates.length&&<fieldset><legend>Possible related reports</legend>{candidates.map(r=><label className="check" key={r.id}><input type="checkbox" checked={related.includes(r.id)} onChange={e=>setRelated(e.target.checked?[...related,r.id]:related.filter(id=>id!==r.id))}/>{r.analysis.title} ({r.location.locality})</label>)}</fieldset>}<label className="check"><input type="checkbox" checked={privacy} onChange={e=>setPrivacy(e.target.checked)}/> I checked that this photo is safe to publish.</label><p className="subtle">Publishing adds the complaint to a ReportIt queue. It does not send it to a government office.</p><div className="actions"><button className="button plain" onClick={()=>setStep(2)}><ArrowLeft size={17}/> Back</button><button className="button primary" disabled={!!busy||!privacy} onClick={()=>void publish()}>Publish report <ArrowRight size={17}/></button></div>
    </>}</div>}
    </>}{busy&&<p className="notice" role="status">{busy}</p>}{(error||locationError)&&<p className="error" role="alert">{error||locationError}</p>}</div>;
}
