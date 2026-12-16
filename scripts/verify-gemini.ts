import {readFile} from "node:fs/promises";
import sharp from "sharp";
import {analysisSchema,assessmentSchema,type Analysis} from "../lib/domain";
import {gemini} from "../lib/server";

if(process.env.REPORTIT_VERIFY_SYNTHETIC_AI!=="true")throw Error("Set REPORTIT_VERIFY_SYNTHETIC_AI=true on an eligible free project.");
const cases:{name:string;file:string;category:Analysis["category"];detail?:RegExp}[]=[
  {name:"garbage",file:"waste",category:"Waste"},
  {name:"pothole",file:"road-before",category:"Roads",detail:/pothole/i},
  {name:"water-filled pothole",file:"water-filled-pothole",category:"Roads",detail:/water|flood|filled/i},
  {name:"open manhole",file:"illustration-2",category:"Manholes",detail:/manhole|cover/i},
  {name:"wastewater and drainage",file:"wastewater-overflow",category:"Drainage",detail:/drain|overfl|water/i},
  {name:"damaged footpath",file:"illustration-5",category:"Footpaths",detail:/footpath|pav|sidewalk/i},
];
async function image(name:string){
  return sharp(await readFile("public/demo/"+name+".jpg")).resize(900,900,{fit:"inside",withoutEnlargement:true}).jpeg({quality:81}).toBuffer();
}
async function run(){
  const location={address:"Illustrative test scene in Udaipur",locality:"Udaipur",lat:24.5854,lng:73.7125};
  const context={confirmedLocation:location,reporterContext:"Synthetic validation fixture. Classify only what the photo supports."};
  let failures=0;
  for(const fixture of cases){
    const analysis=await gemini("analyze",analysisSchema,context,[await image(fixture.file)]);
    const text=[analysis.subcategory,...analysis.visibleEvidence].join(" ");
    const passed=analysis.isCivicIssue&&analysis.category===fixture.category&&(!fixture.detail||fixture.detail.test(text))&&!!analysis.publicPost.trim()&&!!analysis.formalComplaint.trim()&&!!analysis.suggestedAuthorityType.trim();
    console.log(fixture.name+": "+(passed?"PASS":"REVIEW")+" ("+analysis.category+", "+analysis.severity+")");
    if(!passed)failures++;
  }
  const blank=await sharp({create:{width:320,height:240,channels:3,background:"#dee3e8"}}).jpeg().toBuffer();
  const unknown=await gemini("analyze",analysisSchema,context,[blank]);
  console.log("unrecognisable scene: "+(unknown.isCivicIssue?"REVIEW":"PASS"));
  if(unknown.isCivicIssue)failures++;
  const assessment=await gemini("restore",assessmentSchema,{title:"Illustrative road repair",address:location.address},[await image("road-before"),await image("road-after")]);
  console.log("before-and-after comparison: validated "+assessment.assessment);
  if(failures)process.exitCode=1;
}
run().catch(error=>{console.error("Gemini verification stopped: "+(error instanceof Error?error.message:"request failed"));process.exitCode=1;});
