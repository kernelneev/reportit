import {expect,test,type Locator} from "@playwright/test";

const serviceNotice="This location is outside ReportIt's current service area. ReportIt currently supports Udaipur city.";

async function assertCityFits(map:Locator){
  await expect.poll(()=>map.evaluate(container=>{
    const viewport=container.getBoundingClientRect();
    const outline=container.querySelector(".city-outline")!.getBoundingClientRect();
    return Math.min(outline.top-viewport.top,outline.left-viewport.left,
      viewport.bottom-outline.bottom,viewport.right-outline.right);
  })).toBeGreaterThan(12);
}

test("the city view resists zooming out and resets after browsing and resizing",async({page})=>{
  await page.setViewportSize({width:1280,height:800});
  await page.goto("/");
  const map=page.locator(".leaflet-container");
  const zoomOut=page.getByRole("button",{name:"Zoom out",exact:true});
  const reset=page.getByRole("button",{name:"Udaipur City View"});
  await expect(zoomOut).toBeDisabled();
  await expect(map.locator(".city-exterior")).toHaveAttribute("fill-opacity","1");
  await expect(map.locator(".city-exterior")).toHaveAttribute("fill-rule","evenodd");
  await expect(map.locator(".city-outline")).toHaveAttribute("stroke","#2563eb");
  await assertCityFits(map);
  await map.hover();
  await page.mouse.wheel(0,1200);
  await map.focus();
  await page.keyboard.press("-");
  await expect(zoomOut).toBeDisabled();
  await assertCityFits(map);
  await page.mouse.move(750,470);
  await page.mouse.down();
  await page.mouse.move(110,155,{steps:12});
  await page.mouse.up();
  await assertCityFits(map);
  await page.getByRole("button",{name:"Zoom in",exact:true}).click();
  await expect(zoomOut).toBeEnabled();
  await reset.click();
  await expect(zoomOut).toBeDisabled();
  await assertCityFits(map);
  if(process.env.REPORTIT_CAPTURE==="true")await page.screenshot({path:"../../work/udaipur-city-desktop.png"});
  await page.setViewportSize({width:390,height:844});
  await expect.poll(async()=>{
    const mapWidth=(await map.boundingBox())!.width;
    const outlineWidth=(await map.locator(".city-outline").boundingBox())!.width;
    return mapWidth-outlineWidth;
  }).toBeGreaterThan(24);
  await expect(zoomOut).toBeDisabled();
  await assertCityFits(map);
  if(process.env.REPORTIT_CAPTURE==="true")await page.screenshot({path:"../../work/udaipur-city-mobile.png"});
});

test("pinching out on a touch screen stops at the complete city",async({browser,baseURL})=>{
  const context=await browser.newContext({baseURL,hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
  try{
    const page=await context.newPage();
    await page.goto("/");
    const zoomOut=page.getByRole("button",{name:"Zoom out",exact:true});
    await expect(zoomOut).toBeDisabled();
    const cdp=await context.newCDPSession(page);
    async function pinch(from:number,to:number){
      const at=(distance:number)=>[{x:195-distance,y:420,id:1},{x:195+distance,y:420,id:2}];
      await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:at(from)});
      for(let step=1;step<=8;step++){
        await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:at(from+(to-from)*step/8)});
      }
      await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    }
    await pinch(28,112);
    await expect(zoomOut).toBeEnabled();
    await pinch(122,14);
    await expect(zoomOut).toBeDisabled();
    await assertCityFits(page.locator(".leaflet-container"));
  }finally{await context.close();}
});

test("outside device coordinates and manual pins leave reporting open for a valid location",async({page,context})=>{
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({latitude:26.9124,longitude:75.7873});
  await page.goto("/");
  const map=page.locator(".leaflet-container");
  await page.getByRole("button",{name:"Show my location"}).click();
  await expect(page.getByRole("status").filter({hasText:serviceNotice})).toBeVisible();
  await assertCityFits(map);
  await context.setGeolocation({latitude:24.586,longitude:73.711});
  await page.getByRole("button",{name:"Show my location"}).click();
  await expect(page.getByRole("button",{name:"Zoom out",exact:true})).toBeEnabled();
  await page.getByRole("button",{name:"Udaipur City View"}).click();
  await assertCityFits(map);

  await page.goto("/report");
  await page.getByRole("button",{name:"Use synthetic sample"}).click();
  await page.getByRole("button",{name:"Confirm location"}).click();
  const picker=page.locator(".pin-map .leaflet-container");
  await picker.click({position:{x:42,y:22}});
  await expect(page.getByText(serviceNotice,{exact:true})).toBeVisible();
  await context.setGeolocation({latitude:26.9124,longitude:75.7873});
  await page.getByRole("button",{name:"Use my location",exact:true}).click();
  await expect(page.getByText(serviceNotice,{exact:true})).toBeVisible();
  await expect(page.getByRole("button",{name:"Generate example draft"})).toBeDisabled();
  await page.getByRole("button",{name:"Use example location"}).click();
  await expect(page.getByText(serviceNotice,{exact:true})).toHaveCount(0);
  await expect(page.getByRole("button",{name:"Generate example draft"})).toBeEnabled();
});
