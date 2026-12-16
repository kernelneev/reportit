"use client";
import Link from "next/link";
import {useSearchParams} from "next/navigation";
import {useState} from "react";
import {UserRound} from "lucide-react";
import {api,useApp} from "@/components/shell";
import {ReportCard} from "@/components/report-card";
export default function Dashboard(){
  const {actor,demo,googleSignIn,publicSignup,role,reports,mine,refresh}=useApp();
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const [mode,setMode]=useState("signin");
  const confirmation=useSearchParams().get("confirmation");
  const own=reports.filter(r=>mine.includes(r.id));
  return <div className="wrap narrow section"><p className="city-label"><UserRound size={16}/> Your workspace</p><h1>Citizen dashboard</h1><p className="lead">Track the reports you’ve published and see what changed.</p>
  {!demo&&!actor&&!publicSignup&&<p className="notice">Use the account provided by the workspace owner to submit reports or review evidence.</p>}
  {!demo&&confirmation==="failed"&&<p className="error" role="status">This confirmation link is invalid or expired. Try signing in or ask the workspace administrator for help.</p>}
  {!demo&&confirmation==="verified"&&<p className="notice" role="status">Email address confirmed.</p>}
  {!demo&&confirmation==="google-failed"&&<p className="error" role="status">Google sign-in did not finish. Try again or sign in with email.</p>}
  {!demo&&confirmation==="signed-in"&&<p className="notice" role="status">Sign-in confirmed.</p>}
  {!demo&&confirmation==="link-failed"&&<p className="error" role="status">This sign-in link could not be verified. Open it in the browser where you started, or sign in with email.</p>}
  {!demo&&actor?.displayName&&<p className="notice">Signed in as {actor.displayName}{actor.demonstration?" · Demonstration account":""}.</p>}
  {!demo&&!actor&&googleSignIn&&<form method="post" action="/auth/google" className="actions"><button className="button secondary" type="submit">Continue with Google</button></form>}
  {demo?<div className="notice"><label>Demonstration session<select value={actor?.role??"citizen"} onChange={e=>role(e.target.value as "citizen"|"authority"|"reviewer")}><option value="citizen">Demo citizen</option><option value="authority">Demo authority</option><option value="reviewer">Demo reviewer</option></select></label>Saved demo reports stay in this browser.</div>:actor?<div className="actions"><span>Signed in as {actor.role}</span><button className="button secondary" onClick={async()=>{try{await api("auth/signout",{});await refresh();setMessage("");}catch(e){setMessage((e as Error).message);}}}>Sign out</button></div>:<form className="form-panel" onSubmit={async e=>{e.preventDefault();setBusy(true);setMessage("");const form=new FormData(e.currentTarget);try{const r=await api<{confirmation:boolean}>("auth/"+mode,{email:form.get("email"),password:form.get("password")});setMessage(r.confirmation?"Check your email to confirm the account.":"Signed in.");await refresh();}catch(error){setMessage((error as Error).message);}finally{setBusy(false);}}}><h2>{mode==="signin"?"Sign in":"Create a citizen account"}</h2><label>Email<input name="email" type="email" autoComplete="email" required/></label><label>Password<input name="password" type="password" minLength={8} autoComplete={mode==="signin"?"current-password":"new-password"} required/></label><div className="actions"><button className="button primary" disabled={busy}>{mode==="signin"?"Sign in":"Create account"}</button>{publicSignup&&<button type="button" className="button secondary" onClick={()=>{setMode(mode==="signin"?"signup":"signin");setMessage("");}}>{mode==="signin"?"Create an account":"Use an existing account"}</button>}</div></form>}
  {message&&<p className="notice" role="status">{message}</p>}{actor?.role==="citizen"&&<><div className="dashboard-metrics">{[[own.length,"Submitted"],[own.filter(r=>["Reported","Acknowledged","Reopened"].includes(r.status)).length,"Pending"],[own.filter(r=>["In progress","Review pending"].includes(r.status)).length,"In progress"],[own.filter(r=>r.status==="Resolved").length,"Resolved"]].map(([n,l])=><div key={l}><strong>{n}</strong><span>{l}</span></div>)}</div><div className="section-head"><h2>Your reports</h2><Link className="button primary" href="/report">Report an issue</Link></div>{own.length?own.map(r=><ReportCard key={r.id} report={r}/>):<p className="empty">Your published reports will appear here.</p>}</>}{actor&&actor.role!=="citizen"&&<Link className="button primary" href="/authority">Open authority desk</Link>}</div>;
}
