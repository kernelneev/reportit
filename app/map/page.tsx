"use client";
import Link from "next/link";
import {useDeferredValue,useEffect,useMemo,useState} from "react";
import {Camera,ChevronLeft,ChevronRight,Filter,MapPin,Search,X} from "lucide-react";
import {CivicMap} from "@/components/map";
import {api,useApp} from "@/components/shell";
import {ReportCard} from "@/components/report-card";
import {categories,departments,distance,severities,statuses,type Report} from "@/lib/domain";
export default function MapPage(){
  const {reports,demo,loading,error,actor}=useApp();
  const [search,setSearch]=useState("");
  const query=useDeferredValue(search.trim().toLowerCase());
  const [filters,setFilters]=useState({category:"",status:"",severity:"",authority:"",date:""});
  const [filterOpen,setFilterOpen]=useState(false);
  const [hidden,setHidden]=useState(false);
  const [initial,setInitial]=useState("");
  useEffect(()=>{const t=setTimeout(()=>setInitial(new URLSearchParams(window.location.search).get("id")??""),0);return()=>clearTimeout(t);},[]);
  const [selectedId,setSelectedId]=useState<string|null>(null);
  const [cluster,setCluster]=useState<Report[]>([]);
  const [point,setPoint]=useState<{lat:number;lng:number}|null>(null);
  const [note,setNote]=useState("");
  const [summary,setSummary]=useState("");
  const [summaryBusy,setSummaryBusy]=useState(false);
  const filtered=useMemo(()=>reports.filter(r=>{
    const a=r.analysis;
    return (!query||[r.id,a.title,a.category,r.location.address,r.location.locality].join(" ").toLowerCase().includes(query))
      &&(!filters.category||a.category===filters.category)&&(!filters.severity||a.severity===filters.severity)
      &&(!filters.status||(filters.status==="Open" ? r.status!=="Resolved":r.status===filters.status))
      &&(!filters.authority||r.authority===filters.authority)&&(!filters.date||r.createdAt.slice(0,10)>=filters.date)
      &&(!point||distance(point,r.location)<=2000);
  }),[reports,query,filters,point]);
  const selected=filtered.find(r=>r.id===(selectedId??initial));
  function reset(){setSearch("");setFilters({category:"",status:"",severity:"",authority:"",date:""});setPoint(null);setNote("");}
  return <div className="map-workspace"><aside className={"map-sidebar"+(hidden?" collapsed":"")}><div className="sidebar-head"><p className="city-label"><MapPin size={15}/> Udaipur, Rajasthan</p><h1>City field log</h1><p>{demo?"Demonstration reports": "Public incident reports"}</p><div className="searchbox"><Search size={17}/><input aria-label="Search incidents" placeholder="Locality, issue or report ID" value={search} onChange={e=>setSearch(e.target.value)}/></div><div className="actions"><button className="button secondary" aria-expanded={filterOpen} onClick={()=>setFilterOpen(!filterOpen)}><Filter size={15}/> Filters</button><button className="button plain" onClick={reset}>Reset</button></div>
    {filterOpen&&<div className="filter-grid">{([["category",categories],["status",["Open",...statuses]],["severity",severities],["authority",[...new Set(Object.values(departments))]]] as const).map(([key,options])=><label key={key}>{key}<select value={filters[key]} onChange={e=>setFilters({...filters,[key]:e.target.value})}><option value="">Any</option>{options.map(option=><option key={option}>{option}</option>)}</select></label>)}<label>Reported since<input type="date" value={filters.date} onChange={e=>setFilters({...filters,date:e.target.value})}/></label><button className="button secondary" onClick={()=>{if(!navigator.geolocation){setNote("Device location is unavailable.");return;}navigator.geolocation.getCurrentPosition(({coords})=>{setPoint({lat:coords.latitude,lng:coords.longitude});setNote("Showing reports within 2 km.");},()=>setNote("Device location is unavailable."),{timeout:8000});}}>Within 2 km of me</button></div>}
    {note&&<p role="status">{note}</p>}</div><div className="map-list"><p className="list-count" role="status">{loading?"Loading reports…":filtered.length+" reports"}{error&&" · "+error}</p>{filtered.map(r=><ReportCard key={r.id} report={r} selected={r.id===selected?.id} onSelect={()=>{setSelectedId(r.id);setCluster([]);}}/>)}{!loading&&!filtered.length&&<p className="empty">No reports match. Try changing your filters.</p>}</div></aside>
    <div className="map-stage"><CivicMap reports={filtered} selected={selected} onSelect={r=>{setSelectedId(r.id);setCluster([]);}} onCluster={rows=>{setCluster(rows);setSelectedId("");setSummary("");}}/><button className="icon-button sidebar-toggle" aria-label={hidden?"Show report list":"Hide report list"} onClick={()=>setHidden(!hidden)}>{hidden?<ChevronRight size={19}/>:<ChevronLeft size={19}/>}</button><div className="map-mode"><i/>{demo?"Demo data":"Public reports"}</div><div className="legend"><span><i className="red"/> Reported</span><span><i className="amber"/> Active</span><span><i className="green"/> Resolved</span></div>
    {selected&&<div className="map-detail"><button className="icon-button close" aria-label="Close incident preview" onClick={()=>setSelectedId("")}><X size={18}/></button><ReportCard report={selected}/><Link className="button primary" href={"/issues/"+selected.id}>View details</Link></div>}
    {!!cluster.length&&<div className="map-detail cluster-gallery"><button className="icon-button close" aria-label="Close cluster gallery" onClick={()=>setCluster([])}><X size={18}/></button><h3>{cluster.length} nearby reports</h3><p>{cluster.filter(r=>r.status!=="Resolved").length} still open</p>{cluster.map(r=><ReportCard key={r.id} report={r}/>)}<button className="button secondary" disabled={summaryBusy} onClick={async()=>{setSummaryBusy(true);try{setSummary(demo?("Demo summary: "+[...new Set(cluster.map(r=>r.analysis.category))].join(", ")+" across "+cluster.length+" reports."):actor?(await api<{summary:string}>("clusters",cluster.slice(0,30).map(r=>r.id))).summary:"Sign in to request a Gemini summary.");}catch(e){setSummary((e as Error).message);}finally{setSummaryBusy(false);}}}>{summaryBusy?"Summarising…":"Summarise cluster"}</button>{summary&&<p role="status">{summary}</p>}</div>}
    <Link className="button primary map-report" href="/report"><Camera size={17}/> Report an issue</Link></div>
  </div>;
}
