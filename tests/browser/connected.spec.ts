import {expect,test,type APIRequestContext} from "@playwright/test";
import {randomUUID} from "node:crypto";
import {readFile} from "node:fs/promises";
import sharp from "sharp";
import type {Analysis,Location,Report} from "../../lib/domain";

const origin=process.env.REPORTIT_TEST_URL;
const env=process.env;
const enabled=!!origin&&env.REPORTIT_RUN_CONNECTED==="true";
test.skip(!enabled,"Opt in with a dedicated connected Supabase and free Gemini project.");

async function signIn(request:APIRequestContext,role:string){
  const email=env["REPORTIT_TEST_"+role+"_EMAIL"],password=env["REPORTIT_TEST_"+role+"_PASSWORD"];
  if(!email||!password)throw Error("Set acceptance test credentials for "+role+".");
  const signIn=await request.post("/api/auth/signin",{data:{email,password}});
  expect(signIn.ok(),"Test workspace credentials must sign in").toBe(true);
  expect((await (await request.get("/api/session")).json()).role).toBe(role.toLowerCase());
}
test("connected services persist an analysed report and publish reviewer-approved evidence",async({browser})=>{
  test.setTimeout(180000);
  const publicBrowser=await browser.newContext({baseURL:origin});
  const citizen=await browser.newContext({baseURL:origin});
  const authority=await browser.newContext({baseURL:origin});
  const reviewer=await browser.newContext({baseURL:origin});
  try{
    await Promise.all([signIn(citizen.request,"CITIZEN"),signIn(authority.request,"AUTHORITY"),signIn(reviewer.request,"REVIEWER")]);
    const page=await publicBrowser.newPage();
    await page.goto("/");
    await expect(page.getByText("Live map",{exact:true})).toBeVisible({timeout:12000});
    const title="Synthetic acceptance test "+randomUUID().slice(0,8);
    const location:Location={lat:24.581,lng:73.706,address:"Synthetic test location, Udaipur",locality:"Udaipur acceptance test",source:"manual"};
    // A tiny border makes repeated runs use independent image digests while preserving the evidence.
    const red=Math.round(Math.random()*255),green=Math.round(Math.random()*255),blue=Math.round(Math.random()*255);
    const buffer=await sharp("public/demo/road-before.jpg").extend({top:6,bottom:6,left:6,right:6,background:{r:red,g:green,b:blue}}).jpeg().toBuffer();
    const photo={name:"controlled-before.jpg",mimeType:"image/jpeg",buffer};
    const base={photo,location:JSON.stringify(location)};
    const analysed=await citizen.request.post("/api/analyze",{multipart:{...base,analysisConsent:"yes",context:"Synthetic acceptance fixture showing a visible pothole."}});
    expect(analysed.ok(),"Gemini must return a validated response").toBe(true);
    const {analysis,ticket}=await analysed.json() as {analysis:Analysis;ticket:string};
    expect(analysis.isCivicIssue).toBe(true);
    const published=await citizen.request.post("/api/reports",{multipart:{...base,ticket,privacy:"yes",edits:JSON.stringify({title,category:"Roads",publicPost:"Synthetic test of the photo-to-resolution workflow.",formalComplaint:analysis.formalComplaint})}});
    expect(published.status()).toBe(201);
    const report=await published.json() as Report;
    expect(report.demo).toBe(false);
    await page.getByRole("textbox",{name:"Search incidents"}).fill(report.id);
    await expect(page.getByRole("button",{name:new RegExp(title)})).toBeVisible({timeout:12000});
    await page.getByRole("button",{name:new RegExp(title)}).click();
    const mutate=(request:APIRequestContext,status:string,note:string)=>request.post("/api/reports/"+report.id+"/update",{data:{status,note}});
    expect((await mutate(citizen.request,"Acknowledged","Unauthorised test action")).status()).toBe(403);
    expect((await mutate(authority.request,"Acknowledged","Authority acknowledged test fixture.")).ok()).toBe(true);
    expect((await mutate(authority.request,"In progress","Authority started test work.")).ok()).toBe(true);
    const after={name:"controlled-after.jpg",mimeType:"image/jpeg",buffer:await readFile("public/demo/road-after.jpg")};
    expect((await authority.request.post("/api/reports/"+report.id+"/restore",{multipart:{photo:after,privacy:"yes",note:"Synthetic restoration fixture."}})).ok()).toBe(true);
    expect((await mutate(authority.request,"Resolved","Only the reviewer may close.")).status()).toBe(403);
    expect((await mutate(reviewer.request,"Resolved","Reviewer confirmed the synthetic comparison.")).ok()).toBe(true);
    await expect(page.locator(".incident-story").getByText("Human review: approved.",{exact:false})).toBeVisible({timeout:12000});
    const persisted=await publicBrowser.request.get("/api/reports/"+report.id);
    expect((await persisted.json()).status).toBe("Resolved");
    expect((await publicBrowser.request.get(report.image)).headers()["content-type"]).toBe("image/jpeg");
  }finally{
    await Promise.all([publicBrowser.close(),citizen.close(),authority.close(),reviewer.close()]);
  }
});
