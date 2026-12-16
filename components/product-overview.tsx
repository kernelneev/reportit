"use client";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {ArrowRight,Camera,CheckCircle2,Layers3,MapPin,Sparkles} from "lucide-react";
import {useApp} from "@/components/shell";
import {CivicMap} from "@/components/map";
import {Comparison} from "@/components/report-card";
import {demoAfter,demoEvidence} from "@/lib/demo";
export default function Home(){
  const {reports,demo}=useApp();
  const router=useRouter();
  const resolved=reports.filter(r=>r.status==="Resolved");
  const sample=resolved.find(r=>r.restoration?.review==="approved");
  return <>
    <section className="hero"><div className="wrap hero-grid"><div className="hero-copy"><p className="city-label"><MapPin size={16}/> Udaipur, Rajasthan</p><h1>See it. Report it.<br/><span>Get it fixed.</span></h1><p className="lead">Turn a photo of a civic issue into a report your city can act on. See what neighbours have reported and follow each issue through to resolution.</p><div className="actions"><Link className="button primary" href="/map">Explore Live Map <ArrowRight size={18}/></Link><Link className="button secondary" href="/report"><Camera size={18}/> Report an Issue</Link></div><p className="subtle"><Sparkles size={14}/> Photo analysis and inspection drafts with Google Gemini</p></div>
    <div className="hero-visual"><div className="hero-image"/><div className="hero-caption"><span className="hero-caption-pin"><MapPin size={22}/></span><div><strong>Udaipur civic map</strong><small>{demo?"Illustrative city view · Demo reports":"Illustrative city view · Public reports"}</small></div><Link href="/map" className="icon-button" aria-label="Open the Udaipur map"><ArrowRight size={19}/></Link></div></div></div></section>
    <div className="stats-band"><div className="wrap stat-grid">{[[reports.length,"Published reports"],[reports.length-resolved.length,"Open issues"],[resolved.length,"Resolved issues"]].map(([n,label])=><div key={label}><strong>{n}</strong><span>{label}</span></div>)}<p>{demo?"Counts reflect the demonstration dataset.":"Counts reflect the currently loaded public reports."}</p></div></div>
    <section className="wrap section"><div className="section-head"><div><p className="city-label"><Layers3 size={16}/> City activity</p><h2>See what’s happening near you.</h2></div><Link href="/map" className="button secondary">Open the full map <ArrowRight size={16}/></Link></div><div className="home-map"><CivicMap reports={reports.slice(0,30)} compact onSelect={report=>router.push("/issues/"+report.id)}/></div></section>
    <section className="section pale"><div className="wrap"><h2>From a photo to a public record.</h2><div className="steps-grid">{[[Camera,"Capture the issue","Take a photo and confirm where the issue is."],[Sparkles,"Review the draft","Gemini identifies visible evidence and drafts a report. You can edit it before posting."],[CheckCircle2,"Follow the repair","See status updates and compare evidence after a reviewer confirms the work."]].map(([Icon,title,body],i)=>{const Glyph=Icon as typeof Camera;return <article key={String(title)}><span className="step-icon"><Glyph size={21}/></span><div><small>Step {i+1}</small><h3>{String(title)}</h3><p>{String(body)}</p></div></article>;})}</div></div></section>
    <section className="wrap section showcase"><div><h2>See what changed.</h2><p className="lead">Repair teams can document their work with a second photo. Gemini compares the evidence and a human reviewer decides whether it supports closure.</p><p className="subtle">{sample?sample.analysis.title:"Illustrative before and after"}</p><Link className="button secondary" href={sample?"/issues/"+sample.id:"/about"}>{sample?"View resolution record":"How review works"} <ArrowRight size={16}/></Link></div><Comparison before={sample?.image??demoEvidence} after={sample?.restoration?.image??demoAfter}/></section>
  </>;
}
