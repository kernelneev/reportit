import type {Metadata} from "next";
import {Shell} from "@/components/shell";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "./globals.css";
export const metadata:Metadata={title:"ReportIt · Udaipur civic map",description:"See it. Report it. Get it fixed."};
export const dynamic="force-dynamic";
export default function Layout({children}:{children:React.ReactNode}){
  return <html lang="en"><body><Shell demo={process.env.DEMO_MODE==="true"}>{children}</Shell></body></html>;
}
