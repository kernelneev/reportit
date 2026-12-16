import type {Metadata,Viewport} from "next";
import {Shell} from "@/components/shell";
import {googleSignInEnabled} from "@/lib/auth-flow";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "./globals.css";
import "./discovery.css";
export const metadata:Metadata={title:"ReportIt · Udaipur civic map",description:"See it. Report it. Get it fixed."};
export const viewport:Viewport={width:"device-width",initialScale:1,viewportFit:"cover",themeColor:"#f2f7f9"};
export const dynamic="force-dynamic";
export default function Layout({children}:{children:React.ReactNode}){
  return <html lang="en"><body><Shell demo={process.env.DEMO_MODE==="true"} googleSignIn={googleSignInEnabled()} publicSignup={process.env.REPORTIT_PUBLIC_SIGNUP==="true"}>{children}</Shell></body></html>;
}
