"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {api,useApp} from "./shell";
type Flag={id:number;report_id:string;reason:string;created_at:string};
export function Moderation(){
  const {refresh}=useApp();
  const [flags,setFlags]=useState<Flag[]>([]);
  const [message,setMessage]=useState("");
  const [pending,setPending]=useState(false);
  const [selected,setSelected]=useState<number|null>(null);
  useEffect(()=>{let active=true;void api<Flag[]>("moderation").then(items=>{if(active)setFlags(items);}).catch(e=>{if(active)setMessage(e.message);});return()=>{active=false;};},[]);
  async function review(flag:Flag,hide:boolean){
    setPending(true);
    try{await api("moderation",{flag:flag.id,hide});setFlags(flags.filter(r=>hide?r.report_id!==flag.report_id:r.id!==flag.id));setSelected(null);setMessage(hide?"Report hidden from the public feed.":"Flag dismissed.");await refresh();}
    catch(e){setMessage((e as Error).message);}finally{setPending(false);}
  }
  return <section className="form-panel moderation"><h2>Moderation flags</h2>{!flags.length&&<p>No flags awaiting review.</p>}{flags.map(flag=><article key={flag.id}><Link href={"/issues/"+flag.report_id}>{flag.report_id}</Link><p>{flag.reason}</p><div className="actions"><button className="button secondary" disabled={pending} onClick={()=>void review(flag,false)}>Dismiss flag</button>{selected===flag.id?<><button className="button primary" disabled={pending} onClick={()=>void review(flag,true)}>Confirm hide report</button><button className="button plain" onClick={()=>setSelected(null)}>Cancel</button></>:<button className="button plain" onClick={()=>setSelected(flag.id)}>Hide report</button>}</div></article>)}{message&&<p role="status">{message}</p>}</section>;
}
