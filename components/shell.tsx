"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {createContext,useCallback,useContext,useEffect,useState} from "react";
import {createBrowserClient} from "@supabase/ssr";
import {ArrowUpRight,Camera,ChartNoAxesCombined,Check,Map as MapIcon,MapPin,Menu,UserRound} from "lucide-react";
import {demoActor,demoReports} from "@/lib/demo";
import {type Actor,type Report,type Role} from "@/lib/domain";

const storageKey="reportit-local-v1";
export async function api<T>(path:string,data?:unknown):Promise<T>{
  const result=await fetch("/api/"+path,data===undefined?{cache:"no-store"}:data instanceof FormData?{method:"POST",body:data}:{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
  const value=await result.json();
  if(!result.ok)throw Error(value.error??"The request failed.");
  return value as T;
}
type State={demo:boolean;reports:Report[];mine:string[];actor:Actor|null;loading:boolean;error:string;refresh:()=>Promise<void>;save:(report:Report,own?:boolean)=>void;role:(role:Role)=>void};
const Context=createContext<State|null>(null);
export function useApp(){const state=useContext(Context);if(!state)throw Error("App context missing");return state;}
export function Brand(){return <Link className="brand" href="/"><span className="brand-mark"><MapPin size={23}/><Check size={9}/></span>Report<span>It</span></Link>;}
export function Shell({children,demo}:{children:React.ReactNode;demo:boolean}){
  const [reports,setReports]=useState<Report[]>(demo?demoReports:[]);
  const [mine,setMine]=useState<string[]>([]);
  const [actor,setActor]=useState<Actor|null>(demo?demoActor("citizen"):null);
  const [loading,setLoading]=useState(!demo);
  const [error,setError]=useState("");
  const [menu,setMenu]=useState(false);
  const path=usePathname();
  const refresh=useCallback(async()=>{
    if(demo){
      try{const saved=JSON.parse(localStorage.getItem(storageKey)??"null");if(saved){setReports(saved.reports);setMine(saved.mine);}
        const role=sessionStorage.getItem("reportit-demo-role"); if(role==="authority"||role==="reviewer"||role==="citizen")setActor(demoActor(role));
      }catch{setError("The local demo data could not be read.");}
      return;
    }
    try{
      const [initial,user]=await Promise.all([api<Report[]>("reports"),api<Actor>("session").catch(()=>null)]);
      setReports(initial);setActor(user);setError("");
      if(user)void api<Report[]>("mine").then(rows=>setMine(rows.map(r=>r.id))).catch(()=>setMine([]));else setMine([]);
      if(initial.length===150){
        const all=[...initial];
        for(let page=1;page<20;page++){const batch=await api<Report[]>("reports?page="+page);all.push(...batch);if(batch.length<150)break;}
        setReports([...new Map(all.map(r=>[r.id,r])).values()]);
      }
    }catch(e){setError((e as Error).message);}finally{setLoading(false);}
  },[demo]);
  useEffect(()=>{
    const task=setTimeout(()=>void refresh(),0);
    if(demo){const sync=(event:StorageEvent)=>{if(event.key===storageKey)void refresh();};window.addEventListener("storage",sync);return ()=>{clearTimeout(task);window.removeEventListener("storage",sync);};}
    const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if(!url||!key)return ()=>clearTimeout(task);
    const supabase=createBrowserClient(url,key);
    let timer:ReturnType<typeof setTimeout>;
    const channel=supabase.channel("public-reportit-feed").on("postgres_changes",{event:"*",schema:"public",table:"reports"},()=>{clearTimeout(timer);timer=setTimeout(()=>void refresh(),350);}).subscribe();
    const fallback=setInterval(()=>{if(!document.hidden)void refresh();},30000);
    return ()=>{clearTimeout(task);clearTimeout(timer);clearInterval(fallback);void supabase.removeChannel(channel);};
  },[demo,refresh]);
  function save(report:Report,own=false){
    const next=[report,...reports.filter(r=>r.id!==report.id)].sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
    const ids=own?[...new Set([...mine,report.id])]:mine;
    if(demo){try{localStorage.setItem(storageKey,JSON.stringify({reports:next,mine:ids}));}catch{throw Error("Local demo storage is full. Use a smaller photo or clear this site’s demo data.");}}
    setReports(next);setMine(ids);
  }
  function role(next:Role){if(demo){sessionStorage.setItem("reportit-demo-role",next);setActor(demoActor(next));}}
  return <Context.Provider value={{demo,reports,mine,actor,loading,error,refresh,save,role}}>
    <a className="skip" href="#main">Skip to content</a>
    <header className="top"><div className="nav-inner"><Brand/><nav className={menu?"nav-links open":"nav-links"} aria-label="Main navigation">
      <Link className={path==="/map"?"active":""} href="/map" onClick={()=>setMenu(false)}><MapIcon size={16}/> Live map</Link>
      <Link className={path==="/analytics"?"active":""} href="/analytics" onClick={()=>setMenu(false)}><ChartNoAxesCombined size={16}/> Insights</Link>
      <Link className={path==="/authority"?"active":""} href="/authority" onClick={()=>setMenu(false)}>Authority desk</Link>
    </nav><div className="nav-actions">{demo&&<span className="demo-pill"><i/> Demo workspace</span>}<Link className="icon-button" href="/dashboard" aria-label="Your dashboard"><UserRound size={19}/></Link><Link className="button primary nav-report" href="/report"><Camera size={17}/> Report an issue</Link><button className="icon-button menu-toggle" aria-label="Toggle navigation" aria-expanded={menu} onClick={()=>setMenu(!menu)}><Menu size={22}/></button></div></div></header>
    <main id="main">{children}</main>
    {path!=="/map"&&<footer><div className="wrap foot"><Brand/><p>Independent civic reporting prototype for Udaipur.</p><Link href="/about">Responsible AI <ArrowUpRight size={14}/></Link><a href="https://www.openstreetmap.org/fixthemap">Report a map issue <ArrowUpRight size={14}/></a></div></footer>}
  </Context.Provider>;
}
