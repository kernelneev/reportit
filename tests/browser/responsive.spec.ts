import {expect,test,type Locator} from "@playwright/test";

const sizes=[[360,800],[390,844],[768,1024],[1280,800],[1920,1080]] as const;
async function assertSeparate(first:Locator,second:Locator){
  const a=await first.boundingBox(),b=await second.boundingBox();
  expect(a&&b).toBeTruthy();
  if(a&&b)expect(a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y).toBe(true);
}
test("map, evidence and reporting controls fit five screen sizes",async({page})=>{
  test.setTimeout(65000);
  const errors:string[]=[];
  const failedFirstParty:string[]=[];
  page.on("pageerror",error=>errors.push(error.name));
  page.on("response",response=>{
    if(response.status()>=400&&["document","image","script","stylesheet"].includes(response.request().resourceType())){
      const url=new URL(response.url());
      if(url.origin===new URL(page.url()).origin)failedFirstParty.push(response.request().resourceType()+":"+response.status());
    }
  });
  await page.goto("/?id=RI-DEMO-004");
  for(const [width,height] of sizes)await test.step(width+"×"+height,async()=>{
    await page.setViewportSize({width,height});
    await expect(page.getByRole("region",{name:"Pothole along the road edge"})).toBeVisible({timeout:12000});
    await expect(page.getByRole("link",{name:"Report an issue"})).toBeInViewport();
    await expect(page.getByRole("button",{name:"Show my location"})).toBeInViewport();
    await expect(page.locator(".leaflet-control-attribution")).toBeInViewport();
    await expect(page.getByRole("button",{name:"Close map panel"})).toBeInViewport();
    await assertSeparate(page.getByRole("link",{name:"Report an issue"}),page.getByRole("button",{name:"Show my location"}));
    await assertSeparate(page.getByRole("link",{name:"Report an issue"}),page.locator(".leaflet-control-attribution"));
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    if(process.env.REPORTIT_CAPTURE==="true")await page.screenshot({path:"../../work/phase3-story-"+width+".png"});
  });
  await page.setViewportSize({width:360,height:800});
  await page.getByRole("link",{name:"Report an issue"}).click();
  await expect(page.getByRole("heading",{name:"Report an issue",exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  expect(errors).toEqual([]);
  expect(failedFirstParty).toEqual([]);
});

test("a touch-only browser can open a photo marker’s story",async({browser,baseURL})=>{
  const touch=await browser.newContext({baseURL,hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
  try{
    const page=await touch.newPage();
    await page.goto("/?id=RI-DEMO-004");
    await expect(page.getByRole("region",{name:"Pothole along the road edge"})).toBeVisible();
    await page.getByRole("button",{name:"Close map panel"}).tap();
    const marker=page.getByRole("button",{name:/Pothole along the road edge, Surajpole, Resolved/});
    await expect(marker).toBeInViewport();
    await marker.tap();
    await expect(page.getByRole("region",{name:"Pothole along the road edge"})).toBeVisible();
    await expect(page.getByRole("link",{name:"View full report"})).toBeVisible();
  }finally{await touch.close();}
});
