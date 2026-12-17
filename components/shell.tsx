"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {createContext,useCallback,useContext,useEffect,useRef,useState} from "react";
import {createClient,type SupabaseClient} from "@supabase/supabase-js";
import {ArrowUpRight,Camera,ChartNoAxesCombined,Check,Map as MapIcon,MapPin,Menu,UserRound} from "lucide-react";
import {demoActor,demoReports} from "@/lib/demo";
import {type Actor,type Report,type Role} from "@/lib/domain";
import {liveChange,mergeChanges,type FeedChange} from "@/lib/feed";
import {inServiceArea,outsideServiceArea} from "@/lib/city";

const storageKey="reportit-local-v1";
let publicRealtime:SupabaseClient|undefined;
export async function api<T>(path:string,data?:unknown):Promise<T>{
  const result=await fetch("/api/"+path,data===undefined?{cache:"no-store"}:data instanceof FormData?{method:"POST",body:data}:{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
  const value=await result.json();
  if(!result.ok)throw Error(value.error??"The request failed.");
  return value as T;
}
type State={demo:boolean;googleSignIn:boolean;publicSignup:boolean;reports:Report[];mine:string[];actor:Actor|null;loading:boolean;live:boolean;error:string;refresh:()=>Promise<void>;acceptSession:(actor:Actor|null)=>void;save:(report:Report,own?:boolean)=>void;role:(role:Role)=>void};
const Context=createContext<State|null>(null);
export function useApp(){const state=useContext(Context);if(!state)throw Error("App context missing");return state;}
export function Brand(){return <Link className="brand" href="/"><span className="brand-mark"><MapPin size={23}/><Check size={9}/></span>Report<span>It</span></Link>;}
export function Shell({children,demo,googleSignIn=false,publicSignup=false}:{children:React.ReactNode;demo:boolean;googleSignIn?:boolean;publicSignup?:boolean}){
  const [reports,setReports]=useState<Report[]>(()=>demo?demoReports.filter(report=>inServiceArea(report.location)):[]);
  const [mine,setMine]=useState<string[]>([]);
  const [actor,setActor]=useState<Actor|null>(demo?demoActor("citizen"):null);
  const [loading,setLoading]=useState(!demo);
  const [live,setLive]=useState(false);
  const [error,setError]=useState("");
  const [menu,setMenu]=useState(false);
  const path=usePathname();
  const mapHome=path==="/"||path==="/map";
  const sessionRevision=useRef(0);
  const acceptSession=useCallback((user:Actor|null)=>{
    const revision=++sessionRevision.current;
    setActor(user);setMine([]);
    if(user?.role==="citizen")void api<Report[]>("mine").then(rows=>{
      if(revision===sessionRevision.current)setMine(rows.map(row=>row.id));
    }).catch(()=>{});
  },[]);
  const reconciliation=useRef<{changes:Map<string,FeedChange>;done:Promise<void>}|null>(null);
  const reconcile=useCallback(()=>{
    if(reconciliation.current)return reconciliation.current.done;
    const changes=new Map<string,FeedChange>();
    const done=(async()=>{
      try{
        const rows=await api<Report[]>("reports");
        const combined=[...rows];
        if(rows.length===150){
          for(let page=1;page<20;page++){
            const batch=await api<Report[]>("reports?page="+page);
            combined.push(...batch);
            if(batch.length<150)break;
          }
        }
        setReports(mergeChanges(combined,changes.values()));setError("");
      }catch(error){setError((error as Error).message);}
      finally{reconciliation.current=null;setLoading(false);}
    })();
    reconciliation.current={changes,done};
    return done;
  },[]);
  const refresh=useCallback(async()=>{
    if(demo){
      try{const saved=JSON.parse(localStorage.getItem(storageKey)??"null");if(saved&&Array.isArray(saved.reports)&&Array.isArray(saved.mine)){setReports(mergeChanges(demoReports,saved.reports.map((report:Report)=>({id:report.id,report}))));setMine(saved.mine);}
        const role=sessionStorage.getItem("reportit-demo-role"); if(role==="authority"||role==="reviewer"||role==="citizen")setActor(demoActor(role));
      }catch{setError("The local demo data could not be read.");}
      return;
    }
    const revision=++sessionRevision.current;
    void reconcile();
    try{
      const user=await api<Actor|null>("session?optional=true");
      if(revision===sessionRevision.current)acceptSession(user);
    }catch{/* A connection error does not prove that the current session has ended. */}
  },[acceptSession,demo,reconcile]);
  useEffect(()=>{
    const task=setTimeout(()=>void refresh(),0);
    if(demo){const sync=(event:StorageEvent)=>{if(event.key===storageKey)void refresh();};window.addEventListener("storage",sync);return ()=>{clearTimeout(task);window.removeEventListener("storage",sync);};}
    const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if(!url||!key)return ()=>clearTimeout(task);
    const supabase=publicRealtime??=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
    let timer:ReturnType<typeof setTimeout>;
    let connected=false;
    const queueReconcile=()=>{clearTimeout(timer);timer=setTimeout(()=>void reconcile(),300);};
    const channel=supabase.channel("public-reportit-feed-"+crypto.randomUUID()).on("postgres_changes",{event:"*",schema:"public",table:"reports"},event=>{
      const change=liveChange(event);
      if(!change){queueReconcile();return;}
      reconciliation.current?.changes.set(change.id,change);
      setReports(rows=>mergeChanges(rows,[change]));
    }).subscribe(status=>{
      const reconnected=status==="SUBSCRIBED"&&!connected;
      connected=status==="SUBSCRIBED";
      setLive(connected);
      if(reconnected)queueReconcile();
    });
    // A hidden row may no longer be visible to the subscriber through RLS.
    const fallback=setInterval(()=>{if(!document.hidden)void reconcile();},45000);
    const wake=()=>{if(!document.hidden)queueReconcile();};
    document.addEventListener("visibilitychange",wake);
    return ()=>{clearTimeout(task);clearTimeout(timer);clearInterval(fallback);document.removeEventListener("visibilitychange",wake);void supabase.removeChannel(channel);};
  },[demo,refresh,reconcile]);
  function save(report:Report,own=false){
    if(!inServiceArea(report.location))throw Error(outsideServiceArea);
    const next=[report,...reports.filter(r=>r.id!==report.id)].sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
    const ids=own?[...new Set([...mine,report.id])]:mine;
    if(demo){try{
      const saved=JSON.parse(localStorage.getItem(storageKey)??"null");
      const archived=Array.isArray(saved?.reports)?saved.reports.filter((row:Report)=>row?.location&&!inServiceArea(row.location)):[];
      localStorage.setItem(storageKey,JSON.stringify({reports:[...next,...archived],mine:ids}));
    }catch{throw Error("Local demo storage could not save the report. Check storage space and try again.");}}
    reconciliation.current?.changes.set(report.id,{id:report.id,report});
    if(demo){setReports(next);setMine(ids);}
    else{setReports(rows=>mergeChanges(rows,[{id:report.id,report}]));if(own)setMine(ids);}
  }
  function role(next:Role){if(demo){sessionStorage.setItem("reportit-demo-role",next);setActor(demoActor(next));}}
  return <Context.Provider value={{demo,googleSignIn:googleSignIn&&!demo,publicSignup:publicSignup&&!demo,reports,mine,actor,loading,live,error,refresh,acceptSession,save,role}}>
    <a className="skip" href="#main">Skip to content</a>
    {!mapHome&&<header className="top"><div className="nav-inner"><Brand/><nav className={menu?"nav-links open":"nav-links"} aria-label="Main navigation">
      <Link href="/" onClick={()=>setMenu(false)}><MapIcon size={16}/> Live map</Link>
      <Link className={path==="/analytics"?"active":""} href="/analytics" onClick={()=>setMenu(false)}><ChartNoAxesCombined size={16}/> Insights</Link>
      <Link className={path==="/authority"?"active":""} href="/authority" onClick={()=>setMenu(false)}>Authority desk</Link>
    </nav><div className="nav-actions">{demo&&<span className="demo-pill"><i/> Demo workspace</span>}<Link className="icon-button" href="/dashboard" aria-label="Your dashboard"><UserRound size={19}/></Link><Link className="button primary nav-report" href="/report"><Camera size={17}/> Report an issue</Link><button className="icon-button menu-toggle" aria-label="Toggle navigation" aria-expanded={menu} onClick={()=>setMenu(!menu)}><Menu size={22}/></button></div></div></header>}
    <main id="main">{children}</main>
    {!mapHome&&<footer><div className="wrap foot"><Brand/><p>Independent civic reporting prototype for Udaipur.</p><Link href="/about">Responsible AI <ArrowUpRight size={14}/></Link><a href="https://www.openstreetmap.org/fixthemap">Report a map issue <ArrowUpRight size={14}/></a></div></footer>}
  </Context.Provider>;
}
