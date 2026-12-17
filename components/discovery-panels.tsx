"use client";
import Link from "next/link";
import {useEffect,useRef,useState} from "react";
import {ArrowLeft,ArrowUpRight,CalendarDays,ChevronLeft,ChevronRight,MapPin,Share2,Sparkles,X} from "lucide-react";
import {breakdown,statusAppearance} from "@/lib/discovery";
import {dateLabel,type Report} from "@/lib/domain";
import {Comparison,StatusTag} from "./report-card";
import {RestorationAssessment} from "./restoration-assessment";
import {api,useApp} from "./shell";

function PanelBar({children,close}:{children:React.ReactNode;close:()=>void}){
  return <div className="discovery-panel-bar">{children}<button className="icon-button" aria-label="Close map panel" onClick={close}><X size={19}/></button></div>;
}
export function IncidentStory({report,rows,onSelect,onClose,onBack}:{report:Report;rows:Report[];onSelect:(report:Report)=>void;onClose:()=>void;onBack?:()=>void}){
  const [feedback,setFeedback]=useState("");
  const heading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{heading.current?.focus({preventScroll:true});},[report.id]);
  const gesture=useRef<{x:number;y:number}|null>(null);
  const position=rows.findIndex(row=>row.id===report.id);
  const previous=position>0?rows[position-1]:undefined;
  const next=position>=0?rows[position+1]:undefined;
  async function share(){
    const url=new URL("/issues/"+report.id,window.location.origin).href;
    if(navigator.share){
      try{await navigator.share({title:report.analysis.title,url});return;}
      catch(error){if(error instanceof Error&&error.name==="AbortError")return;}
    }
    try{await navigator.clipboard.writeText(url);setFeedback("Report link copied.");}
    catch{setFeedback("Open the full report to copy its URL.");}
  }
  return <section className="discovery-panel incident-story" aria-labelledby="story-title">
    <PanelBar close={onClose}><div className="story-bar-title">{onBack?<button className="icon-button" aria-label="Back to gallery" onClick={onBack}><ArrowLeft size={17}/></button>:<MapPin size={17}/>}<div><strong>{report.location.locality}</strong><span>{report.demo?"Illustrative incident":report.id}</span></div></div></PanelBar>
    <div className="discovery-panel-scroll" key={report.id}>
      <div className="story-image" onTouchStart={e=>{gesture.current={x:e.touches[0].clientX,y:e.touches[0].clientY};}} onTouchEnd={e=>{
        if(!gesture.current)return;
        const dx=e.changedTouches[0].clientX-gesture.current.x,dy=e.changedTouches[0].clientY-gesture.current.y;
        gesture.current=null;
        if(Math.abs(dx)<55||Math.abs(dx)<Math.abs(dy)*1.4)return;
        const row=dx<0?next:previous;if(row)onSelect(row);
      }}>
        <img src={report.image} alt={"Reported evidence: "+report.analysis.title}/>
        <div className="story-image-tags"><StatusTag status={report.status}/><span>{report.analysis.category}</span></div>
      </div>
      <div className="story-content">
        <h2 ref={heading} id="story-title" tabIndex={-1}>{report.analysis.title}</h2>
        <p>{report.analysis.publicPost}</p>
        <div className="story-facts"><span><MapPin size={16}/>{report.location.address}</span><span><CalendarDays size={16}/>{dateLabel(report.createdAt)}</span></div>
        <dl className="story-data"><div><dt>Estimated severity</dt><dd>{report.analysis.severity.toLowerCase()}</dd></div><div><dt>Assigned internal queue</dt><dd>{report.authority}</dd></div></dl>
        {!!report.analysis.recommendedAction&&<div className="story-section"><h3>Suggested action</h3><p>{report.analysis.recommendedAction}</p></div>}
        {!!report.restoration&&<div className="story-section"><h3>Restoration evidence</h3><Comparison before={report.image} after={report.restoration.image}/><p>{report.restoration.note}</p><RestorationAssessment report={report}/></div>}
        <div className="story-section"><h3>Progress timeline</h3><ol className="timeline">{report.timeline.map((entry,index)=><li key={entry.date+index}><StatusTag status={entry.status}/><small>{dateLabel(entry.date)}</small><p>{entry.note}</p></li>)}</ol></div>
        <div className="actions"><Link className="button primary" href={"/issues/"+report.id}>View full report <ArrowUpRight size={16}/></Link><button className="button secondary" onClick={()=>void share()}><Share2 size={16}/> Share</button></div>
        {feedback&&<p role="status">{feedback}</p>}
      </div>
    </div>
    <div className="story-pagination"><button className="icon-button" aria-label="Previous nearby report" disabled={!previous} onClick={()=>{setFeedback("");if(previous)onSelect(previous);}}><ChevronLeft size={20}/></button><span>{rows.length>1?(position+1)+" of "+rows.length+" nearby":"This report"}</span><button className="icon-button" aria-label="Next nearby report" disabled={!next} onClick={()=>{setFeedback("");if(next)onSelect(next);}}><ChevronRight size={20}/></button></div>
  </section>;
}
export function AreaGallery({rows,onSelect,onClose}:{rows:Report[];onSelect:(row:Report)=>void;onClose:()=>void}){
  const {demo,actor}=useApp();
  const [summary,setSummary]=useState("");
  const [busy,setBusy]=useState(false);
  const heading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{heading.current?.focus({preventScroll:true});},[]);
  const places=breakdown(rows,row=>row.location.locality);
  const categories=breakdown(rows,row=>row.analysis.category);
  const statuses=breakdown(rows,row=>statusAppearance[row.status].label);
  const open=rows.filter(row=>row.status!=="Resolved").length;
  async function summarise(){
    setBusy(true);
    try{
      const ids=rows.slice(0,30).map(row=>row.id);
      if(demo)setSummary("Example summary: "+open+" unresolved in "+places.map(([place])=>place).slice(0,3).join(", ")+". Categories: "+categories.map(([name,n])=>name+" ("+n+")").join(", ")+".");
      else if(actor){const result=await api<{summary:string}>("clusters",ids);setSummary(result.summary);}
      else setSummary("Sign in to request a Gemini summary.");
    }catch(error){setSummary((error as Error).message);}finally{setBusy(false);}
  }
  return <section className="discovery-panel area-gallery" aria-labelledby="gallery-title">
    <PanelBar close={onClose}><div className="story-bar-title"><MapPin size={17}/><div><strong>Area gallery</strong><span>{rows.length} {rows.length===1?"report":"reports"} · {open} open</span></div></div></PanelBar>
    <div className="discovery-panel-scroll area-gallery-inner">
      <h2 ref={heading} id="gallery-title" tabIndex={-1}>{places[0]?.[0]??"Nearby incidents"}</h2>
      <p>{places.length>1?"Includes "+places.slice(1,4).map(([place])=>place).join(", "):"Reports around this locality"}</p>
      <div className="area-breakdown">
        <p><strong>Categories</strong> {categories.map(([key,count])=>key+" "+count).join(" · ")}</p>
        <p><strong>Status</strong> {statuses.map(([key,count])=>key+" "+count).join(" · ")}</p>
      </div>
      <div className="gallery-grid">{rows.slice(0,60).map(row=><button className="gallery-card" key={row.id} onClick={()=>onSelect(row)}>
        <img src={row.thumb} alt="" loading="lazy"/><div><StatusTag status={row.status}/><strong>{row.analysis.title}</strong><small>{row.analysis.category} · {row.analysis.severity.toLowerCase()} severity</small><small>{row.location.locality} · {dateLabel(row.createdAt)}</small></div>
      </button>)}</div>
      {rows.length>60&&<p>Showing the first 60 photos. Zoom in or filter for a smaller area.</p>}
      {rows.length>1&&<button className="button secondary" disabled={busy} onClick={()=>void summarise()}><Sparkles size={16}/>{busy?"Summarising…":demo?"Show example summary":"Summarise with Gemini"}</button>}
      {summary&&<p className="notice" role="status">{summary}</p>}
    </div>
  </section>;
}
