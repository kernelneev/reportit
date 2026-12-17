import {expect,test,type APIRequestContext,type BrowserContext,type WebSocketRoute} from "@playwright/test";
import {randomBytes,randomUUID} from "node:crypto";
import {readFile} from "node:fs/promises";
import sharp from "sharp";
import {createClient} from "@supabase/supabase-js";
import type {Report} from "../../lib/domain";
import {outsideServiceArea} from "../../lib/city";

const origin=process.env.REPORTIT_TEST_URL;
const env=process.env;
test.skip(!origin||env.REPORTIT_RUN_CONNECTED!=="true","Opt in with a dedicated connected Supabase and free Gemini project.");
test.use({actionTimeout:12000});

function credentials(role:string){
  const email=env["REPORTIT_TEST_"+role+"_EMAIL"],password=env["REPORTIT_TEST_"+role+"_PASSWORD"];
  if(!email||!password)throw Error("Set acceptance test credentials for "+role+".");
  return {email,password};
}

async function signIn(context:BrowserContext,role:string){
  const page=await context.newPage();
  await page.goto("/dashboard");
  const {email,password}=credentials(role);
  await page.getByLabel("Email",{exact:true}).fill(email);
  await page.getByLabel("Password",{exact:true}).fill(password);
  await page.getByRole("button",{name:"Sign in",exact:true}).click();
  await page.evaluate(()=>{const input=document.querySelector<HTMLInputElement>('input[name="password"]');if(input)input.value="";});
  await expect(page.getByRole("button",{name:"Sign out",exact:true})).toBeVisible({timeout:15000});
  expect((await (await context.request.get("/api/session")).json()).role).toBe(role.toLowerCase());
  return page;
}

test("connected citizen, authority and reviewer complete the real browser workflow",async({browser})=>{
  test.setTimeout(210000);
  const publicBrowser=await browser.newContext({baseURL:origin});
  const citizen=await browser.newContext({baseURL:origin});
  const authority=await browser.newContext({baseURL:origin});
  const reviewer=await browser.newContext({baseURL:origin});
  try{
    await citizen.addInitScript(()=>{
      const browser=window as Window&{reportitTestPublication?:FormData};
      const send=window.fetch.bind(window);
      window.fetch=(input,init)=>{
        if(input==="/api/reports"&&init?.method==="POST"&&init.body instanceof FormData)browser.reportitTestPublication=init.body;
        return send(input,init);
      };
    });
    const [capture,desk,review]=await Promise.all([signIn(citizen,"CITIZEN"),signIn(authority,"AUTHORITY"),signIn(reviewer,"REVIEWER")]);
    await capture.reload();
    await expect(capture.getByRole("button",{name:"Sign out"})).toBeVisible();
    const observer=await publicBrowser.newPage();
    const sockets:WebSocketRoute[]=[];
    await observer.routeWebSocket(url=>url.pathname==="/realtime/v1/websocket",socket=>{
      socket.connectToServer();sockets.push(socket);
    });
    await observer.goto("/");
    await expect(observer.getByText("Live map",{exact:true})).toBeVisible({timeout:18000});
    await expect(observer.locator(".leaflet-tile-loaded").first()).toBeVisible({timeout:20000});
    await observer.getByRole("textbox",{name:"Search incidents"}).fill("Surajpole Roads");
    await observer.locator(".discovery-results").getByRole("button",{name:/Surajpole/}).first().click();
    await expect(observer.locator(".incident-story img").first()).toBeVisible();
    await expect(observer.getByRole("heading",{name:"Progress timeline"})).toBeVisible();
    await observer.getByRole("button",{name:"Close map panel"}).click();
    const title="Synthetic acceptance test "+randomUUID().slice(0,8);
    const outside=JSON.stringify({lat:26.9124,lng:75.7873,address:"Outside Udaipur",locality:"Jaipur",source:"manual"});
    for(const endpoint of ["analyze","reports"]){
      const rejection=await citizen.request.post("/api/"+endpoint,{multipart:{location:outside}});
      expect(rejection.status()).toBe(422);
      expect(await rejection.json()).toEqual({error:outsideServiceArea});
    }
    const [r,g,b]=randomBytes(3);
    const buffer=await sharp("public/demo/road-before.jpg").extend({top:8,bottom:8,left:8,right:8,background:{r,g,b}}).jpeg().toBuffer();
    await capture.goto("/report");
    await capture.locator('input[type="file"]:not([capture])').setInputFiles({name:"controlled-before.jpg",mimeType:"image/jpeg",buffer});
    await expect(capture.getByRole("img",{name:"Selected evidence"})).toBeVisible();
    await capture.getByRole("button",{name:"Confirm location"}).click();
    await capture.locator(".pin-map .leaflet-map").click();
    await capture.getByLabel("Address",{exact:true}).fill("Synthetic test location, Udaipur");
    await capture.getByLabel("Locality",{exact:true}).fill("Udaipur acceptance test");
    await capture.getByText("Send this photo and location to Gemini for analysis.",{exact:false}).click();
    const analysisResponse=capture.waitForResponse(result=>result.url().endsWith("/api/analyze")&&result.request().method()==="POST",{timeout:65000});
    await capture.getByRole("button",{name:"Analyse with Gemini"}).click();
    expect((await analysisResponse).status(),"The browser's Gemini analysis request must succeed").toBe(200);
    await expect(capture.getByRole("heading",{name:"Review the draft"})).toBeVisible();
    await expect(capture.getByRole("textbox",{name:"Public report",exact:true})).not.toHaveValue("");
    await expect(capture.getByRole("textbox",{name:"Formal complaint draft",exact:true})).not.toHaveValue("");
    await capture.getByLabel("Issue title").fill(title);
    await capture.getByRole("combobox",{name:"Category",exact:true}).selectOption("Roads");
    await capture.getByRole("textbox",{name:"Public report",exact:true}).fill("Synthetic test of the photo-to-resolution workflow.");
    await capture.getByLabel("I checked that this photo is safe to publish.").check();
    await observer.getByRole("textbox",{name:"Search incidents"}).fill(title);
    const response=capture.waitForResponse(result=>result.url().endsWith("/api/reports")&&result.request().method()==="POST",{timeout:55000});
    await capture.getByRole("button",{name:"Publish report"}).click();
    const published=await response;
    expect(published.status()).toBe(201);
    const report=await published.json() as Report;
    expect(report.demo).toBe(true);
    expect(report.aiSource).toBe("gemini");
    await expect(capture.getByRole("heading",{name:"Report published"})).toBeVisible();
    const replay=await capture.evaluate(async()=>{
      const payload=(window as Window&{reportitTestPublication?:FormData}).reportitTestPublication;
      if(!payload)return null;
      const response=await fetch("/api/reports",{method:"POST",body:payload});
      const body=await response.json();
      return {status:response.status,id:body.id,duplicate:body.duplicate};
    });
    expect(replay).toEqual({status:200,id:report.id,duplicate:true});
    const result=observer.locator(".discovery-results").getByRole("button",{name:new RegExp(title)});
    await expect(result).toBeVisible({timeout:15000});
    await result.click();
    const mutate=(request:APIRequestContext,status:string,note:string)=>request.post("/api/reports/"+report.id+"/update",{data:{status,note}});
    expect((await mutate(citizen.request,"Acknowledged","Unauthorised test action")).status()).toBe(403);

    await desk.goto("/authority");
    await desk.getByRole("textbox",{name:"Search queue"}).fill(report.id);
    await desk.getByRole("button",{name:new RegExp(title)}).click();
    await desk.getByText("Formal complaint draft",{exact:true}).click();
    await desk.getByLabel("Public note").fill("Authority acknowledged test fixture.");
    await desk.getByRole("button",{name:"Acknowledge",exact:true}).click();
    await expect(observer.getByText("Authority acknowledged test fixture.",{exact:true})).toBeVisible({timeout:15000});
    if(!sockets[0])throw Error("The live subscription did not open a Supabase WebSocket.");
    await sockets[0].close({code:1012,reason:"Connected acceptance reconnect check"});
    await expect.poll(()=>sockets.length,{timeout:18000}).toBeGreaterThan(1);
    await expect(observer.getByText("Live map",{exact:true})).toBeVisible({timeout:18000});
    await desk.getByLabel("Public note").fill("Authority started test work.");
    await desk.getByRole("button",{name:"Start work"}).click();
    await expect(desk.getByText("Updated: In progress",{exact:true})).toBeVisible();
    await desk.getByLabel("Public note").fill("Authority published a progress update.");
    await desk.getByRole("button",{name:"Publish progress note"}).click();
    await expect(observer.getByText("Authority published a progress update.",{exact:true})).toBeVisible({timeout:15000});
    await desk.getByLabel("Restoration photograph").setInputFiles({name:"controlled-after.jpg",mimeType:"image/jpeg",buffer:await readFile("public/demo/road-after.jpg")});
    await desk.getByLabel("I checked that the restoration photo is safe to publish.").check();
    await desk.getByRole("button",{name:"Submit restoration"}).click();
    await expect(desk.getByText("Gemini advisory assessment",{exact:true})).toBeVisible({timeout:48000});
    expect((await mutate(authority.request,"Resolved","Only the reviewer may close.")).status()).toBe(403);

    await review.goto("/authority");
    await review.getByRole("textbox",{name:"Search queue"}).fill(report.id);
    await review.getByRole("button",{name:new RegExp(title)}).click();
    await review.getByLabel("Public note").fill("Reviewer confirmed the synthetic comparison.");
    await review.getByRole("button",{name:"Confirm resolution"}).click();
    await expect(observer.locator(".incident-story").getByText("Human review: approved.",{exact:false})).toBeVisible({timeout:15000});
    await expect(observer.getByRole("button",{name:new RegExp(title+".*Resolved")})).toBeVisible();
    await observer.getByRole("link",{name:"View full report"}).click();
    await expect(observer.getByRole("heading",{name:"Restoration evidence"})).toBeVisible();
    await observer.getByRole("button",{name:"Show side by side"}).click();
    await expect(observer.getByRole("img",{name:"Restoration evidence",exact:true})).toBeVisible();
    const persisted=await publicBrowser.request.get("/api/reports/"+report.id);
    const {restoration,status}=await persisted.json() as Report;
    expect(status).toBe("Resolved");
    expect(restoration?.review).toBe("approved");
    const original=await publicBrowser.request.get(report.image);
    expect(original.headers()["content-type"]).toBe("image/jpeg");
    expect((await sharp(await original.body()).metadata()).exif).toBeUndefined();
    expect((await publicBrowser.request.get(restoration!.image)).headers()["content-type"]).toBe("image/jpeg");
    await capture.goto("/dashboard");
    await capture.getByRole("button",{name:"Sign out"}).click();
    await expect(capture.getByRole("button",{name:"Sign in",exact:true})).toBeVisible();
    expect((await citizen.request.get("/api/session")).status()).toBe(401);
  }finally{
    await Promise.all([publicBrowser.close(),citizen.close(),authority.close(),reviewer.close()]);
  }
});

test("administrator can moderate and cannot resolve or change roles",async({browser})=>{
  const context=await browser.newContext({baseURL:origin});
  try{
    const page=await signIn(context,"ADMINISTRATOR");
    await page.goto("/authority");
    await expect(page.getByRole("heading",{name:"Moderation flags"})).toBeVisible();
    await expect(page.getByRole("button",{name:"Confirm resolution"})).toHaveCount(0);
    expect((await context.request.get("/api/moderation")).status()).toBe(200);
    expect((await context.request.post("/api/reports/RI-DEMO-004/update",{data:{status:"Reopened",note:"Staff role boundary check."}})).status()).toBe(403);
    const db=createClient(env.NEXT_PUBLIC_SUPABASE_URL!,env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,{auth:{persistSession:false,autoRefreshToken:false}});
    const auth=await db.auth.signInWithPassword(credentials("ADMINISTRATOR"));
    expect(!!auth.data.user).toBe(true);
    const edit=await db.from("staff").update({role:"reviewer"}).eq("uid",auth.data.user!.id);
    expect(edit.error?.code).toBe("42501");
    const bucket=await db.storage.from("reportit-evidence").list();
    expect(!!bucket.error||bucket.data?.length===0).toBe(true);
  }finally{await context.close();}
});
