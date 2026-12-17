"use client";
import Link from "next/link";

export default function ErrorPage({reset}:{reset:()=>void}){
  return <section className="wrap narrow section"><div className="form-panel">
    <p className="city-label">ReportIt</p><h1>This page couldn’t load</h1>
    <div className="actions"><button className="button primary" onClick={reset}>Try again</button><Link className="button secondary" href="/">Return to the map</Link></div>
  </div></section>;
}
