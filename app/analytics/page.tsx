"use client";
import {useEffect,useState} from "react";
import {Bar,BarChart,CartesianGrid,Line,LineChart,ResponsiveContainer,Tooltip,XAxis,YAxis} from "recharts";
import {ChartNoAxesCombined} from "lucide-react";
import {api,useApp} from "@/components/shell";
import {type Report} from "@/lib/domain";
const counts=(rows:Report[],key:(r:Report)=>string)=>Object.entries(rows.reduce<Record<string,number>>((acc,r)=>{const name=key(r);acc[name]=(acc[name]??0)+1;return acc;},{})).map(([name,total])=>({name,total})).sort((a,b)=>b.total-a.total);
function Bars({title,data}:{title:string;data:{name:string;total:number}[]}){return <section className="form-panel"><h2>{title}</h2>{data.length?<><div className="chart"><ResponsiveContainer width="100%" height="100%" minWidth={0}><BarChart data={data.slice(0,10)} layout="vertical" margin={{left:5,right:18}}><CartesianGrid strokeDasharray="3 3"/><XAxis type="number" allowDecimals={false}/><YAxis type="category" dataKey="name" width={105} tick={{fontSize:11}}/><Tooltip/><Bar dataKey="total" name="Reports" fill="#2563eb" radius={[0,5,5,0]}/></BarChart></ResponsiveContainer></div><details><summary>View counts</summary><ul>{data.map(r=><li key={r.name}>{r.name}: {r.total}</li>)}</ul></details></>:<p>No reports in this group.</p>}</section>;}
export default function Analytics(){
  const {reports,demo,loading,error}=useApp();
  const [remote,setRemote]=useState<{lat:number;lng:number;total:number}[]|null>(null);
  useEffect(()=>{
    if(demo)return;
    let current=true;
    const pending=setTimeout(()=>void api<{lat:number;lng:number;total:number}[]>("hotspots").then(value=>{if(current)setRemote(value);}).catch(()=>{if(current)setRemote(null);}),300);
    return()=>{current=false;clearTimeout(pending);};
  },[demo,reports]);
  const resolved=reports.filter(r=>r.status==="Resolved");
  const illustrative=reports.filter(r=>r.demo).length;
  const active=reports.filter(r=>r.status!=="Resolved");
  const durations=resolved.flatMap(r=>r.resolvedAt?[Math.max(0,Date.parse(r.resolvedAt)-Date.parse(r.createdAt))/86400000]:[]);
  const average=durations.length?((durations.reduce((a,b)=>a+b,0)/durations.length).toFixed(1)+" days"):"—";
  const months=new Map<string,{name:string;reported:number;resolved:number}>();
  for(const r of reports){const name=r.createdAt.slice(0,7);if(!months.has(name))months.set(name,{name,reported:0,resolved:0});months.get(name)!.reported++;if(r.resolvedAt){const key=r.resolvedAt.slice(0,7);if(!months.has(key))months.set(key,{name:key,reported:0,resolved:0});months.get(key)!.resolved++;}}
  const trend=[...months.values()].sort((a,b)=>a.name.localeCompare(b.name));
  return <div className="wrap section"><p className="city-label"><ChartNoAxesCombined size={17}/> Civic intelligence</p><h1>Udaipur insights</h1><p className="lead">Resolution progress and where issues are concentrated.</p><p className="notice">{demo?"Demonstration metrics calculated from the sample records in your browser.":"Metrics calculated from the public incident feed."}{!demo&&illustrative>0?" Includes "+illustrative+" illustrative "+(illustrative===1?"record.":"records."):""}</p>{loading&&<p role="status">Loading report data…</p>}{error&&<p role="alert">{error}</p>}
  <div className="dashboard-metrics" aria-busy={loading}>{[[reports.length,"Published"],[active.length,"Open"],[resolved.length,"Resolved"],[reports.length?Math.round(resolved.length/reports.length*100)+"%":"—","Resolution rate"],[average,"Mean time to resolution"]].map(([n,l])=><div key={l}><strong>{loading?"—":n}</strong><span>{l}</span></div>)}</div>
  {!loading&&<div className="analytics-grid"><Bars title="Reports by category" data={counts(reports,r=>r.analysis.category)}/><Bars title="Visual severity" data={counts(reports,r=>r.analysis.severity)}/><Bars title="Reports by locality" data={counts(reports,r=>r.location.locality)}/><Bars title="Open workload by queue" data={counts(active,r=>r.authority)}/><Bars title="Open report hotspots" data={remote?remote.map(r=>({name:r.lat+", "+r.lng,total:r.total})):counts(active,r=>r.location.lat.toFixed(2)+", "+r.location.lng.toFixed(2))}/>
  <section className="form-panel"><h2>Reports and resolutions over time</h2>{trend.length?<><div className="chart"><ResponsiveContainer width="100%" height="100%" minWidth={0}><LineChart data={trend}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="name"/><YAxis allowDecimals={false}/><Tooltip/><Line dataKey="reported" stroke="#2563eb"/><Line dataKey="resolved" stroke="#15803d"/></LineChart></ResponsiveContainer></div><details><summary>View monthly totals</summary>{trend.map(r=><p key={r.name}>{r.name}: {r.reported} published, {r.resolved} resolved</p>)}</details></>:<p>No report dates available.</p>}</section></div>}</div>;
}
