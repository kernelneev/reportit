import {strict as assert} from "node:assert";
import {test} from "node:test";
import {configuredOrigin,providerUrl} from "../lib/auth-flow";
import {analysisSchema,assessmentSchema,canModerate,canMove,hasGeminiAssessment} from "../lib/domain";
import {demoReports,exampleAssessment} from "../lib/demo";

test("Google sign-in can leave the app only for the configured Supabase authorize path",()=>{
  assert.equal(configuredOrigin("http://localhost:3000"),"http://localhost:3000");
  assert.equal(configuredOrigin("http://remote.example.org"),null);
  assert.equal(configuredOrigin("https://not-a-user@example.org"),null);
  assert.equal(providerUrl("https://project.supabase.co/auth/v1/authorize?provider=google","https://project.supabase.co")?.origin,"https://project.supabase.co");
  assert.equal(providerUrl("https://project.supabase.co/auth/v1/authorize?provider=other","https://project.supabase.co"),null);
  assert.equal(providerUrl("https://different.supabase.co/auth/v1/authorize?provider=google","https://project.supabase.co"),null);
});
test("administrator moderation does not grant resolution rights",()=>{
  const actor={id:"fixture-admin",role:"administrator" as const};
  const report={...demoReports[0],status:"Review pending" as const,restoration:{image:"/fixture",assessment:exampleAssessment,note:"",review:"pending" as const}};
  assert.equal(canModerate(actor),true);
  assert.equal(canMove(report,"Resolved",actor),false);
});
test("illustrative evidence and Gemini analysis have independent provenance",()=>{
  const sample=demoReports[0];
  assert.equal(hasGeminiAssessment(sample),false);
  assert.equal(hasGeminiAssessment({...sample,aiSource:"gemini"}),true);
  assert.equal(hasGeminiAssessment({...sample,demo:false}),true);
});
test("AI contracts reject unknown severity and unknown assessment outcomes",()=>{
  assert.equal(analysisSchema.safeParse({...demoReports[0].analysis,severity:"URGENT"}).success,false);
  assert.equal(assessmentSchema.safeParse({...exampleAssessment,assessment:"AUTO_RESOLVED"}).success,false);
  assert.equal(assessmentSchema.safeParse({...exampleAssessment,confidence:1.01}).success,false);
});
