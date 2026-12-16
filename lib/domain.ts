import {z} from "zod";
export const categories = ["Waste","Roads","Manholes","Drainage","Water supply","Footpaths","Street lighting","Lake pollution","Public infrastructure","Other"] as const;
export const severities = ["LOW","MEDIUM","HIGH","CRITICAL"] as const;
export const statuses = ["Reported","Acknowledged","In progress","Review pending","Resolved","Reopened"] as const;
export type Status = typeof statuses[number];
export type Role = "citizen" | "authority" | "reviewer" | "administrator";
export type Actor = {id:string; role:Role; authority?:string; displayName?:string; demonstration?:boolean};
export const canModerate=(actor:Actor)=>actor.role==="reviewer"||actor.role==="administrator";
export const center:[number,number] = [24.5854,73.7125];
export const departments:Record<typeof categories[number],string> = {Waste:"Sanitation",Roads:"Road maintenance",Manholes:"Municipal engineering",Drainage:"Drainage and sewage","Water supply":"Water supply",Footpaths:"Urban development","Street lighting":"Street lighting","Lake pollution":"Environmental maintenance","Public infrastructure":"Municipal engineering",Other:"Municipal engineering"};
export const idSchema = z.string().regex(/^[a-zA-Z0-9-]{1,48}$/);
export const locationSchema = z.object({lat:z.number().min(-90).max(90),lng:z.number().min(-180).max(180),address:z.string().trim().min(3).max(360),locality:z.string().trim().min(2).max(100),source:z.enum(["manual","exif","device"])});
const line=z.string().max(400);
export const editSchema=z.object({title:z.string().trim().min(3).max(120),category:z.enum(categories),publicPost:z.string().trim().min(5).max(800),formalComplaint:z.string().trim().min(10).max(3000)});
export const analysisSchema=z.object({isCivicIssue:z.boolean(),category:z.enum(categories),subcategory:line,title:z.string().max(120),description:z.string().max(800),visibleEvidence:z.array(line).max(10),severity:z.enum(severities),severityReason:line,confidence:z.number().min(0).max(1),recommendedAction:line,suggestedAuthorityType:line,formalComplaint:z.string().max(3000),publicPost:z.string().max(800),hindiSummary:z.string().max(800),possibleLandmarks:z.array(line).max(8),limitations:z.array(line).max(8)});
export const assessmentSchema=z.object({visibleImprovement:z.boolean(),likelySameLocation:z.boolean(),remainingVisibleIssues:z.array(line).max(10),assessment:z.enum(["IMPROVEMENT_VISIBLE","PARTIAL_IMPROVEMENT","NO_CLEAR_IMPROVEMENT","INSUFFICIENT_EVIDENCE","POSSIBLE_LOCATION_MISMATCH"]),confidence:z.number().min(0).max(1),recommendedReviewAction:line,limitations:z.array(line).max(8)});
export type Analysis=z.infer<typeof analysisSchema>;
export type Assessment=z.infer<typeof assessmentSchema>;
export type Location=z.infer<typeof locationSchema>;
export type Activity={status:Status; note:string; date:string};
export type Report={id:string; analysis:Analysis; location:Location; image:string; thumb:string; authority:string; status:Status; createdAt:string; resolvedAt?:string; timeline:Activity[]; demo:boolean; aiSource?:"gemini"|"example"; related:string[]; restoration?:{image:string; assessment:Assessment; note:string; review:"pending"|"approved"|"rejected"}; additions?:string[]};
export const hasGeminiAssessment=(report:Report)=>report.aiSource==="gemini"||(!report.demo&&report.aiSource!=="example");
export const transitions:Partial<Record<Status,Status[]>> = {Reported:["Acknowledged"],Acknowledged:["In progress"],"In progress":["Review pending"],"Review pending":["Resolved","In progress"],Resolved:["Reopened"],Reopened:["Acknowledged"]};
export function canMove(report:Pick<Report,"status"|"authority"|"restoration">, target:Status, actor:Actor, hasEvidence=false) {
  if(!transitions[report.status]?.includes(target)) return false;
  if(report.status==="Review pending" || target==="Reopened") return actor.role==="reviewer" && (target!=="Resolved" || report.restoration?.review==="pending");
  return actor.role==="authority" && (actor.authority==="*" || actor.authority===report.authority) && (target!=="Review pending" || hasEvidence);
}
export function canPostProgress(report:Pick<Report,"status"|"authority">,actor:Actor){
  return actor.role==="authority"&&(actor.authority==="*"||actor.authority===report.authority)
    &&(report.status==="Acknowledged"||report.status==="In progress");
}
export const dateLabel=(date:string)=>new Intl.DateTimeFormat("en-IN",{day:"numeric",month:"short",year:"numeric",timeZone:"Asia/Kolkata"}).format(new Date(date));
export function distance(a:{lat:number;lng:number},b:{lat:number;lng:number}){
  const rad=Math.PI/180;
  const s=Math.sin((b.lat-a.lat)*rad/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((b.lng-a.lng)*rad/2)**2;
  return 12742000*Math.asin(Math.sqrt(Math.min(1,s)));
}
