import type {Metadata,Viewport} from "next";
import {Shell} from "@/components/shell";
import {configuredOrigin,googleSignInEnabled} from "@/lib/auth-flow";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "./globals.css";
import "./discovery.css";
const title="ReportIt · Udaipur civic map";
const description="See it. Report it. Get it fixed. Explore photographed civic issues and follow restoration in Udaipur.";
export const metadata:Metadata={
  metadataBase:new URL(configuredOrigin(process.env.NEXT_PUBLIC_APP_URL)??"http://localhost:3000"),
  title,description,applicationName:"ReportIt",
  openGraph:{title,description,siteName:"ReportIt",type:"website",locale:"en_IN",images:[{url:"/reportit-preview.jpg",width:1200,height:630,alt:"ReportIt and the Udaipur civic map"}]},
  twitter:{card:"summary_large_image",title,description,images:["/reportit-preview.jpg"]},
};
export const viewport:Viewport={width:"device-width",initialScale:1,viewportFit:"cover",themeColor:"#f2f7f9"};
export const dynamic="force-dynamic";
export default function Layout({children}:{children:React.ReactNode}){
  return <html lang="en"><body><Shell demo={process.env.DEMO_MODE==="true"} googleSignIn={googleSignInEnabled()} publicSignup={process.env.REPORTIT_PUBLIC_SIGNUP==="true"}>{children}</Shell></body></html>;
}
