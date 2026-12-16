"use client";
import Link from "next/link";
import {useState} from "react";
import {ArrowUpRight,MapPin} from "lucide-react";
import {dateLabel,type Report,type Status} from "@/lib/domain";
import {statusAppearance} from "@/lib/discovery";
export function StatusTag({status}:{status:Status}){const {key,label}=statusAppearance[status];return <span className={"status-tag status-"+key}><i/>{label}</span>;}
export function ReportCard({report:r,onSelect,selected}:{report:Report;onSelect?:()=>void;selected?:boolean}){
  const content=<><img src={r.thumb} loading="lazy" alt=""/><span className="report-text"><span className="report-title">{r.analysis.title}</span><span className="report-location"><MapPin size={13}/>{r.location.locality} · {dateLabel(r.createdAt)}</span><span className="report-meta"><StatusTag status={r.status}/><small>{r.analysis.severity.toLowerCase()} severity</small></span></span></>;
  return onSelect?<button className={"report-card"+(selected?" selected":"")} onClick={onSelect} aria-pressed={!!selected}>{content}</button>:<Link className="report-card" href={"/issues/"+r.id}>{content}<ArrowUpRight className="card-arrow" size={16}/></Link>;
}
export function Comparison({before,after}:{before:string;after:string}){
  const [position,setPosition]=useState(52);
  const [side,setSide]=useState(false);
  return <div className="comparison">{side?<div className="side-by-side"><figure><img src={before} alt="Original evidence"/><figcaption>Before</figcaption></figure><figure><img src={after} alt="Restoration evidence"/><figcaption>After</figcaption></figure></div>:<><div className="compare-image"><img src={after} alt="Restoration evidence"/><img src={before} alt="Original evidence" style={{clipPath:"inset(0 "+(100-position)+"% 0 0)"}}/><div className="compare-divider" style={{left:position+"%"}}/><span className="before-label">Before</span><span className="after-label">After</span></div><label className="range-label">Reveal restoration evidence<input type="range" aria-label="Before and after comparison" min="0" max="100" value={position} onChange={e=>setPosition(Number(e.target.value))}/></label></>}<button className="button plain" onClick={()=>setSide(!side)}>{side?"Show comparison slider":"Show side by side"}</button></div>;
}
