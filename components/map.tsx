"use client";
import dynamic from "next/dynamic";
export const CivicMap=dynamic(()=>import("./leaflet"),{ssr:false,loading:()=> <div className="map-loading" role="status">Loading the Udaipur map…</div>});
