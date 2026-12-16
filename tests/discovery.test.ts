import {strict as assert} from "node:assert";
import {test} from "node:test";
import {demoActor,demoReports} from "../lib/demo";
import {canPostProgress} from "../lib/domain";
import {activityPoints,emptyFilters,matchReports,nearbyStories,overviewStats,showActivity} from "../lib/discovery";
import {liveChange,mergeChanges} from "../lib/feed";
test("activity follows zoom rules and cannot include resolved reports",()=>{
  const stats=overviewStats(demoReports);
  assert.equal(stats.open,stats.total-stats.resolved);
  assert.equal(activityPoints(demoReports).length,stats.open);
  const resolved=demoReports.find(report=>report.status==="Resolved")!;
  assert.equal(activityPoints([resolved]).length,0);
  assert.equal(showActivity("auto",12),true);
  assert.equal(showActivity("auto",13),false);
  assert.equal(showActivity("photos",11),false);
  assert.equal(showActivity("activity",15),true);
});
test("visual filters combine and story neighbours exclude distant incidents",()=>{
  const subset=matchReports(demoReports,"surajpole roads",{...emptyFilters,status:"Resolved"},null);
  assert.equal(subset.length,1);
  assert.equal(matchReports(demoReports,"surajpole",{...emptyFilters,status:"Open"},null).length,0);
  const pivot=demoReports[0];
  const neighbours=nearbyStories(pivot,demoReports,3);
  assert.equal(neighbours[0].id,pivot.id);
  assert.ok(neighbours.every(report=>report.location.locality!=="Fateh Sagar"));
  assert.ok(neighbours.length<=3);
});
test("live event merges update one record, preserve others and remove moderated rows",()=>{
  const [first,second]=demoReports;
  const next={...first,status:"Resolved" as const};
  const change=liveChange({eventType:"UPDATE",new:{id:first.id,visible:true,data:next},old:{}});
  assert.ok(change);
  const after=mergeChanges([first,second],[change]);
  assert.equal(after.find(row=>row.id===first.id)?.status,"Resolved");
  assert.equal(after.length,2);
  const hidden=liveChange({eventType:"UPDATE",new:{id:first.id,visible:false},old:{}});
  assert.ok(hidden);
  assert.deepEqual(mergeChanges(after,[hidden]),[second]);
  assert.equal(liveChange({eventType:"UPDATE",new:{id:first.id,visible:true},old:{}}),null);
});
test("progress notes require an assigned authority and active work",()=>{
  const working=demoReports[0];
  assert.equal(canPostProgress(working,demoActor("authority")),true);
  assert.equal(canPostProgress(working,{...demoActor("authority"),authority:"Sanitation"}),false);
  assert.equal(canPostProgress(working,demoActor("citizen")),false);
  assert.equal(canPostProgress(working,demoActor("reviewer")),false);
  assert.equal(canPostProgress({...working,status:"Resolved"},demoActor("authority")),false);
});
