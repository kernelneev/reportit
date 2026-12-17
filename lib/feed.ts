import {statuses,type Report} from "./domain";
import {inServiceArea} from "./city";

export type FeedChange={id:string;report:Report|null};
export function liveChange(event:{eventType:string;new:unknown;old:unknown}):FeedChange|null{
  if(event.eventType==="DELETE"){
    const before=event.old as {id?:unknown}|null;
    return typeof before?.id==="string"?{id:before.id,report:null}:null;
  }
  if(event.eventType!=="INSERT"&&event.eventType!=="UPDATE")return null;
  const row=event.new as {id?:unknown;visible?:unknown;data?:Partial<Report>};
  if(!row||typeof row.id!=="string")return null;
  if(row.visible===false)return {id:row.id,report:null};
  const data=row.data;
  if(row.visible!==true||!data||data.id!==row.id||!data.analysis?.title||!data.location||!Number.isFinite(data.location.lat)
    ||!Number.isFinite(data.location.lng)||!data.createdAt||!data.status||!statuses.includes(data.status)||!Array.isArray(data.timeline))return null;
  return {id:row.id,report:inServiceArea(data.location)?data as Report:null};
}
export function mergeChanges(reports:Report[],changes:Iterable<FeedChange>){
  const entries=new Map(reports.filter(report=>report.location&&inServiceArea(report.location)).map(report=>[report.id,report]));
  for(const {id,report} of changes){
    if(report?.location&&inServiceArea(report.location))entries.set(id,report);
    else entries.delete(id);
  }
  return [...entries.values()].sort((a,b)=>b.createdAt.localeCompare(a.createdAt)||b.id.localeCompare(a.id));
}
