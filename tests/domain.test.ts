import {strict as assert} from "node:assert";
import {test} from "node:test";
import {analysisSchema,assessmentSchema,canMove,distance,locationSchema} from "../lib/domain";
import {demoActor,demoReports,exampleAssessment} from "../lib/demo";
test("assignment and reviewer gates protect status transitions",()=>{
  const report=demoReports[0];
  const authority=demoActor("authority"),reviewer=demoActor("reviewer"),citizen=demoActor("citizen");
  assert.equal(canMove(report,"Review pending",authority),false);
  assert.equal(canMove(report,"Review pending",authority,true),true);
  assert.equal(canMove(report,"Review pending",{...authority,authority:"Sanitation"},true),false);
  assert.equal(canMove(report,"Review pending",citizen,true),false);
  const pending={...report,status:"Review pending" as const};
  assert.equal(canMove(pending,"Resolved",reviewer),false);
  const withProof={...pending,restoration:{image:"/",assessment:exampleAssessment,note:"",review:"pending" as const}};
  assert.equal(canMove(withProof,"Resolved",authority),false);
  assert.equal(canMove(withProof,"Resolved",reviewer),true);
  assert.equal(canMove(withProof,"In progress",reviewer),true);
  assert.equal(canMove(demoReports[3],"Reopened",reviewer),true);
});
test("model output and geospatial inputs are validated",()=>{
  assert.equal(analysisSchema.safeParse(demoReports[0].analysis).success,true);
  assert.equal(analysisSchema.safeParse({...demoReports[0].analysis,confidence:1.5}).success,false);
  assert.equal(assessmentSchema.safeParse({...exampleAssessment,assessment:"VERIFIED"}).success,false);
  assert.equal(locationSchema.safeParse({...demoReports[0].location,lat:90.1}).success,false);
  assert.equal(distance(demoReports[0].location,demoReports[0].location),0);
  assert.ok(distance(demoReports[0].location,demoReports[1].location)>2000);
});
