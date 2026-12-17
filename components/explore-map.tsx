"use client";
import Link from "next/link";
import {useSearchParams} from "next/navigation";
import {useCallback,useEffect,useMemo,useState} from "react";
import {ArrowUpRight,Camera,ChartNoAxesCombined,ChevronDown,Flame,ListFilter,LocateFixed,MapPin,Search,SlidersHorizontal,Sparkles,UserRound,X} from "lucide-react";
import {CivicMap} from "./map";
import {Brand,useApp} from "./shell";
import {ReportCard} from "./report-card";
import {AreaGallery,IncidentStory} from "./discovery-panels";
import {categories,departments,severities,statuses,type Report} from "@/lib/domain";
import {city,inServiceArea,outsideServiceArea} from "@/lib/city";
import {emptyFilters,matchReports,nearbyStories,overviewStats,showActivity,statusAppearance,neighbourhoodZoom,type MapLayer} from "@/lib/discovery";

const filterOptions=[
  {key:"category",label:"Category",options:categories},
  {key:"status",label:"Status",options:["Open",...statuses]},
  {key:"severity",label:"Severity",options:severities},
  {key:"authority",label:"Authority",options:[...new Set(Object.values(departments))]},
] as const;

export function ExploreMap(){
  const {reports,actor,error,loading,demo,live}=useApp();
  const query=useSearchParams();
  const [selection,setSelection]=useState<string|null>(null);
  const [focusId,setFocusId]=useState("");
  const [clusterIds,setClusterIds]=useState<string[]>([]);
  const [storyIds,setStoryIds]=useState<string[]>([]);
  const [search,setSearch]=useState("");
  const [debounced,setDebounced]=useState("");
  const [filters,setFilters]=useState(emptyFilters);
  const [tray,setTray]=useState<"filters"|"results"|null>(null);
  const [point,setPoint]=useState<{lat:number;lng:number}|null>(null);
  const [locationNote,setLocationNote]=useState("");
  const [zoom,setZoom]=useState(neighbourhoodZoom);
  const [layer,setLayer]=useState<MapLayer>("photos");
  const [overviewRequest,setOverviewRequest]=useState(0);
  const [statsOpen,setStatsOpen]=useState(false);
  const [legendOpen,setLegendOpen]=useState(false);

  useEffect(()=>{const timer=setTimeout(()=>setDebounced(search),160);return()=>clearTimeout(timer);},[search]);
  const filtered=useMemo(()=>matchReports(reports,debounced,filters,point),[reports,debounced,filters,point]);
  const rowsById=useMemo(()=>new Map(filtered.map(row=>[row.id,row])),[filtered]);
  const cluster=useMemo(()=>clusterIds.flatMap(id=>rowsById.get(id)??[]),[clusterIds,rowsById]);
  const deepId=query.get("id")??"";
  const selected=rowsById.get(selection??deepId);
  const focusSource=rowsById.get(focusId||(selection===null?deepId:""));
  // Pan only when the selected target changes, never when its public status updates.
  const focusReport=useMemo(()=>focusSource,[focusSource?.id,focusSource?.location.lat,focusSource?.location.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  const stats=useMemo(()=>overviewStats(reports),[reports]);
  const heat=showActivity(layer,zoom);
  const sampleOnly=filtered.length>0&&filtered.every(report=>report.demo);
  const story=useMemo(()=>selected?(storyIds.length?storyIds.flatMap(id=>rowsById.get(id)??[]):nearbyStories(selected,filtered)):[],[selected,storyIds,rowsById,filtered]);
  const applied=Object.values(filters).filter(Boolean).length+Number(!!point);
  const closePanel=useCallback(()=>{setSelection("");setFocusId("");setClusterIds([]);setStoryIds([]);},[]);
  useEffect(()=>{
    const escape=(event:KeyboardEvent)=>{
      if(event.key==="Escape"){closePanel();setTray(null);setLegendOpen(false);}
    };
    window.addEventListener("keydown",escape);return()=>window.removeEventListener("keydown",escape);
  },[closePanel]);
  const openMarker=useCallback((report:Report)=>{
    setSelection(report.id);setFocusId("");setClusterIds([]);setTray(null);
    setStoryIds(nearbyStories(report,filtered).map(row=>row.id));
  },[filtered]);
  const openArea=useCallback((rows:Report[])=>{
    const ids=[...rows].sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).map(row=>row.id);
    setSelection("");setFocusId("");setClusterIds(ids);setStoryIds(ids);setTray(null);
  },[]);
  function openFromList(report:Report,keepGallery=false){
    if(!keepGallery)setClusterIds([]);
    setStoryIds((keepGallery?cluster:nearbyStories(report,filtered)).map(row=>row.id));
    setSelection(report.id);setFocusId(report.id);setTray(null);
    if(layer==="activity")setLayer("auto");
  }
  function stepTo(report:Report){
    setSelection(report.id);setFocusId(report.id);
    if(layer==="activity")setLayer("auto");
  }
  function overview(){
    closePanel();setTray(null);setLayer("photos");setOverviewRequest(request=>request+1);
  }
  function reset(){
    setSearch("");setDebounced("");setFilters(emptyFilters);setPoint(null);setLocationNote("");
  }
  function nearby(){
    if(!navigator.geolocation){setLocationNote("Device location is unavailable.");return;}
    navigator.geolocation.getCurrentPosition(({coords})=>{
      const location={lat:coords.latitude,lng:coords.longitude};
      if(!inServiceArea(location)){setPoint(null);setLocationNote(outsideServiceArea);return;}
      setPoint(location);setLocationNote("Showing reports within 2 km.");
    },()=>setLocationNote("Device location is unavailable."),{timeout:8000});
  }
  return <div className="discovery" data-demo={demo} data-live={live}>
    <h1 className="sr-only">Udaipur civic map</h1>
    <div className="discovery-map"><CivicMap explorer reports={filtered} selected={selected} focusReport={focusReport} onSelect={openMarker} onCluster={openArea} layer={layer} onLayer={setLayer} onZoom={setZoom} overviewRequest={overviewRequest}/></div>
    <div className="discovery-top">
      <div className="discovery-find">
        <div className="discovery-searchbar"><Brand/><label className="discovery-search"><Search size={19}/><span className="sr-only">Search incidents</span><input placeholder="Search Udaipur" value={search} onChange={e=>{setSearch(e.target.value);setTray("results");}} onKeyDown={e=>{if(e.key==="Enter")setTray("results");}}/>{search&&<button aria-label="Clear search" className="search-clear" onClick={()=>{setSearch("");setDebounced("");}}><X size={15}/></button>}</label>
          <button className="icon-button search-filter" aria-label="Filters" aria-expanded={tray==="filters"} onClick={()=>setTray(tray==="filters"?null:"filters")}><SlidersHorizontal size={18}/>{applied>0&&<b>{applied}</b>}</button>
        </div>
        <div className="discovery-chips">
          <button onClick={overview}><MapPin size={15}/> {city.name} City View</button>
          <button className={heat?"active":""} onClick={()=>setLayer(heat?"photos":"activity")} aria-pressed={heat}><Flame size={15}/> Activity</button>
          <button aria-expanded={tray==="results"} onClick={()=>setTray(tray==="results"?null:"results")}><ListFilter size={15}/> {loading?"Reports":filtered.length+" "+(filtered.length===1?"report":"reports")}</button>
        </div>
        {tray&&<section className="discovery-tray" aria-label={tray==="filters"?"Filter incidents":"Incident results"}>
          <div className="tray-heading"><strong>{tray==="filters"?"Filter incidents":"Matching reports"}</strong><button className="icon-button" aria-label="Close search panel" onClick={()=>setTray(null)}><X size={16}/></button></div>
          {tray==="filters"?<>
            <div className="filter-grid">{filterOptions.map(({key,label,options})=><label key={key}>{label}<select aria-label={label} value={filters[key]} onChange={e=>setFilters({...filters,[key]:e.target.value})}><option value="">Any</option>{options.map(option=><option key={option} value={option}>{option==="Open"?"Unresolved":key==="status"?statusAppearance[option as typeof statuses[number]].label:option}</option>)}</select></label>)}
            <label>Reported since<input type="date" value={filters.date} onChange={e=>setFilters({...filters,date:e.target.value})}/></label><button className="button secondary" onClick={nearby}><LocateFixed size={16}/> Within 2 km</button></div>
            {locationNote&&<p role="status">{locationNote}</p>}
            <div className="tray-actions"><button className="button plain" onClick={reset}>Reset filters</button><button className="button primary" onClick={()=>setTray("results")}>See {filtered.length} {filtered.length===1?"report":"reports"}</button></div>
          </>:<div className="discovery-results"><p role="status">{loading?"Loading reports…":filtered.length+" "+(filtered.length===1?"report":"reports")}</p>
            {filtered.slice(0,60).map(row=><ReportCard key={row.id} report={row} onSelect={()=>openFromList(row)}/>)}
            {!loading&&!filtered.length&&<p className="empty">No matching reports. Try another search or reset filters.</p>}
            {filtered.length>60&&<p>Showing the first 60 matches. Narrow the search to see more.</p>}
          </div>}
        </section>}
      </div>
      <div className="discovery-account"><span className="discovery-live"><i/>{demo?"Demo data":error?"Feed unavailable":loading?"Connecting":live?"Live map":"Public map"}</span>
        {!demo&&<Link className="map-gemini" href="/about"><Sparkles size={13}/> Powered by Google Gemini</Link>}<nav aria-label="Map navigation"><Link href="/analytics"><ChartNoAxesCombined size={17}/><span>Insights</span></Link><details><summary aria-label="Account and dashboards"><UserRound size={19}/><ChevronDown size={13}/></summary><div className="account-menu"><Link href="/dashboard">{demo||actor?"Citizen dashboard":"Sign in"}</Link><Link href="/authority">Authority desk</Link><Link href="/about">About ReportIt <ArrowUpRight size={14}/></Link></div></details></nav>
      </div>
    </div>
    {error&&<p className="map-feed-notice" role="alert">{error}</p>}
    {selected?<IncidentStory key={selected.id} report={selected} rows={story.length?story:[selected]} onSelect={stepTo} onClose={closePanel} onBack={cluster.length?()=>{setSelection("");setFocusId("");}:undefined}/>:cluster.length>0&&<AreaGallery key={clusterIds.join(",")} rows={cluster} onSelect={row=>openFromList(row,true)} onClose={closePanel}/>}
    <div className="discovery-bottom">
      <div className="civic-summary">
        <button type="button" className="stats-toggle" aria-label="City pulse statistics" aria-expanded={statsOpen} aria-controls="city-stats" onClick={()=>setStatsOpen(!statsOpen)}><span className="stats-icon"><ChartNoAxesCombined size={18}/></span><span><strong>City pulse</strong><small>{stats.open} open · {stats.resolved} resolved</small></span><ChevronDown size={16}/></button>
        {statsOpen&&<div className="stats-body" id="city-stats"><dl>{[[stats.total,"Total"],[stats.open,"Open"],[stats.resolved,"Resolved"],[stats.rate+"%","Resolution rate"]].map(([value,label])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><p>{demo||sampleOnly?"Illustrative dataset":"Loaded public reports"} </p><Link href="/analytics">See city insights <ArrowUpRight size={14}/></Link></div>}
      </div>
      <div className="discovery-legend">
        {heat?<div className="heat-legend"><span>Unresolved activity</span><i/><small>Lower to higher · severity weighted{sampleOnly?" · Illustrative":""}</small></div>:<><button className="button secondary" aria-expanded={legendOpen} onClick={()=>setLegendOpen(!legendOpen)}>Map key <ChevronDown size={14}/></button>{legendOpen&&<div className="status-key">{statuses.map(status=><span key={status}><i style={{background:statusAppearance[status].color}}/>{statusAppearance[status].label}</span>)}</div>}</>}
      </div>
      <Link className="discovery-report button primary" href="/report"><Camera size={21}/> Report an issue</Link>
    </div>
  </div>;
}
