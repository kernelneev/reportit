import {distance, type Report, type Status} from "./domain";

export const overviewZoom = 12;
export const neighbourhoodZoom = 13;
export const incidentZoom = 15;
export type MapLayer = "auto" | "activity" | "photos";
export const emptyFilters = {category:"",status:"",severity:"",authority:"",date:""};
export type Filters = typeof emptyFilters;
export const statusAppearance: Record<Status,{key:string;label:string;color:string}> = {
  Reported:{key:"reported",label:"Reported",color:"#dc2626"},
  Acknowledged:{key:"acknowledged",label:"Acknowledged",color:"#ea580c"},
  "In progress":{key:"in-progress",label:"In progress",color:"#2563eb"},
  "Review pending":{key:"review-pending",label:"Under verification",color:"#7c3aed"},
  Resolved:{key:"resolved",label:"Resolved",color:"#16a34a"},
  Reopened:{key:"reopened",label:"Reopened",color:"#ca8a04"},
};
export function matchReports(reports:Report[],text:string,filters:Filters,point:{lat:number;lng:number}|null){
  const words=text.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return reports.filter(report=>{
    const {analysis,location,status}=report;
    const text=[report.id,analysis.title,analysis.category,location.address,location.locality].join(" ").toLowerCase();
    return words.every(word=>text.includes(word))
      && (!filters.category||analysis.category===filters.category)
      && (!filters.severity||analysis.severity===filters.severity)
      && (!filters.status||(filters.status==="Open"?status!=="Resolved":status===filters.status))
      && (!filters.authority||report.authority===filters.authority)
      && (!filters.date||report.createdAt.slice(0,10)>=filters.date)
      && (!point||distance(point,location)<=2000);
  });
}
export function overviewStats(rows:Report[]){
  const resolved=rows.filter(row=>row.status==="Resolved").length;
  return {total:rows.length,open:rows.length-resolved,resolved,rate:rows.length?Math.round(resolved*100/rows.length):0};
}
const severityWeight={LOW:1,MEDIUM:1.4,HIGH:1.9,CRITICAL:2.6};
export function activityPoints(rows:Report[]){
  return rows.filter(row=>row.status!=="Resolved").map(({location,analysis})=>({lat:location.lat,lng:location.lng,weight:severityWeight[analysis.severity]}));
}
export function nearbyStories(current:Report,rows:Report[],limit=8){
  return [current,...rows.filter(row=>row.id!==current.id)
    .map(row=>({row,metres:distance(current.location,row.location)}))
    .filter(entry=>entry.metres<=2500)
    .sort((a,b)=>a.metres-b.metres||a.row.id.localeCompare(b.row.id))
    .slice(0,limit-1).map(entry=>entry.row)];
}
export function breakdown<T extends string>(rows:Report[],key:(row:Report)=>T){
  const result=new Map<T,number>();
  for(const row of rows){const label=key(row);result.set(label,(result.get(label)??0)+1);}
  return [...result.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
}
export function showActivity(layer:MapLayer,zoom:number){
  return layer==="activity"||(layer==="auto"&&zoom<=overviewZoom);
}
