import {categories,departments,type Analysis,type Assessment,type Report,type Role,type Status} from "./domain";
export const demoEvidence="/demo/road-before.jpg";
export const demoAfter="/demo/road-after.jpg";
export function exampleAnalysis(category:Analysis["category"], address:string):Analysis {
  const titles:Record<Analysis["category"],string>={Waste:"Waste piled beside the road",Roads:"Pothole along the road edge",Manholes:"Uncovered manhole on the road",Drainage:"Standing water near a drain","Water supply":"Water pooling beside a pipe",Footpaths:"Broken paving along the footpath","Street lighting":"Damaged streetlight","Lake pollution":"Floating litter near the shore","Public infrastructure":"Damage to public infrastructure",Other:"Civic issue for inspection"};
  return {isCivicIssue:true,category,subcategory:category,title:titles[category],description:"Illustrative civic report for the ReportIt demonstration.",visibleEvidence:[titles[category]],severity:category==="Manholes"?"CRITICAL":category==="Roads"?"HIGH":"MEDIUM",severityReason:"Example visual estimate. This is not a professional assessment.",confidence:0.8,recommendedAction:"Please inspect the location and plan corrective work.",suggestedAuthorityType:departments[category],formalComplaint:"Subject: "+titles[category]+"\nLocation: "+address+"\nPlease inspect the condition described in this demonstration report. Suggested queue: "+departments[category]+". This draft stays inside ReportIt.",publicPost:titles[category]+". An inspection is requested.",hindiSummary:"निरीक्षण का अनुरोध है।",possibleLandmarks:[],limitations:["Example output. Gemini did not analyse this photograph."]};
}
export const exampleAssessment:Assessment={visibleImprovement:true,likelySameLocation:true,remainingVisibleIssues:[],assessment:"IMPROVEMENT_VISIBLE",confidence:0.82,recommendedReviewAction:"Compare context and confirm that the evidence supports closure.",limitations:["Example comparison. Gemini did not analyse these images."]};
const points:[string,number,number,number,Status][]=[
["Hiran Magri",24.5657,73.7262,1,"In progress"],["Fateh Sagar",24.6061,73.6793,7,"Reported"],["Lake Pichola",24.5718,73.677,0,"Acknowledged"],["Surajpole",24.5811,73.6958,1,"Resolved"],["Sukhadia Circle",24.6045,73.6917,2,"Reported"],["Bhuwana",24.6243,73.7188,5,"Reported"],["Pratap Nagar",24.5927,73.7484,4,"In progress"],["Ashok Nagar",24.5904,73.7099,6,"Acknowledged"],["Goverdhan Vilas",24.5487,73.6866,3,"Reported"],["University Road",24.5951,73.7217,8,"Reported"],
["Hiran Magri",24.5691,73.7218,0,"Reported"],["Hiran Magri",24.5624,73.7317,5,"Reopened"],["Ashok Nagar",24.5868,73.7077,2,"Acknowledged"],["Ashok Nagar",24.5939,73.7071,1,"Review pending"],["Fateh Sagar",24.6089,73.6836,8,"Reported"],
["Pratap Nagar",24.5921,73.7448,3,"Reported"],["Goverdhan Vilas",24.5519,73.69,3,"Acknowledged"],
["Hiran Magri",24.559,73.7205,1,"Resolved"],["Ashok Nagar",24.5925,73.7089,1,"Resolved"]];
export const demoReports:Report[]=points.map(([locality,lat,lng,i,status],index)=>{
  const id="RI-DEMO-"+String(index+1).padStart(3,"0");
  const address=locality+", Udaipur";
  const date=new Date(Date.UTC(2026,11,10-index)).toISOString();
  const image=index===15?"water-filled-pothole":index===16?"wastewater-overflow":i===1?"road-before":i===0?"waste":"illustration-"+i;
  const analysis=exampleAnalysis(categories[i],address);
  if(index===15||index===16){
    analysis.title=index===15?"Waterlogging around a pothole":"Suspected sewage overflow near a drain";
    analysis.subcategory=index===15?"Waterlogging":"Reported sewage overflow";
    analysis.visibleEvidence=[analysis.title];
    analysis.publicPost=analysis.title+". An inspection is requested.";
    analysis.formalComplaint="Subject: "+analysis.title+"\nLocation: "+address+"\nPlease inspect and confirm the source and condition.";
  }
  if(i===5||i===8){analysis.severity="LOW";analysis.severityReason="Illustrative estimate of a minor visible maintenance issue.";}
  const updated=new Date(Date.UTC(2026,11,11)).toISOString();
  const timeline:Report["timeline"]=[{date,status:"Reported",note:"Synthetic report added to the demo map."}];
  if(status!=="Reported")timeline.push({date:updated,status,note:status==="Review pending"?"Illustrative restoration submitted for human review.":status==="Reopened"?"Illustrative finding requires another inspection.":"Example status update from a demonstration team."});
  return {id,analysis,location:{lat,lng,address,locality,source:"manual"},image:"/demo/"+image+".jpg",thumb:"/demo/"+image+"-thumb.jpg",authority:departments[categories[i]],status,createdAt:date,resolvedAt:status==="Resolved"?updated:undefined,timeline,demo:true,related:[],...(status==="Resolved"||status==="Review pending"?{restoration:{image:demoAfter,assessment:exampleAssessment,note:"Synthetic restoration evidence.",review:status==="Resolved"?"approved":"pending"}}:{})};
});
export const demoActor=(role:Role)=>({id:role==="citizen"?"demo-citizen":"demo-"+role,role,authority:role==="authority"?"*":undefined});
