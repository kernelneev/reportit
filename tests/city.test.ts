import {strict as assert} from "node:assert";
import {readFileSync} from "node:fs";
import {test} from "node:test";
import {city,cityPolygons,inServiceArea} from "../lib/city";
import {demoReports} from "../lib/demo";
import {liveChange,mergeChanges} from "../lib/feed";

test("the map, point check and PostGIS migration share the published geometry",()=>{
  const feature=JSON.parse(readFileSync("public/geojson/udaipur-boundary.geojson","utf8"));
  const migration=readFileSync("supabase/migrations/202612170002_service_area.sql","utf8");
  assert.deepEqual(feature.geometry,city.boundary);
  assert.deepEqual(JSON.parse(migration.split("$boundary$")[1]),city.boundary);
  const [lat,lng]=city.center;
  const [edgeLng,edgeLat]=cityPolygons[0][0][0];
  assert.equal(inServiceArea({lat,lng}),true);
  assert.equal(inServiceArea({lat:edgeLat,lng:edgeLng}),true);
  assert.equal(inServiceArea({lat:city.bounds[0][0],lng:city.bounds[0][1]}),false);
  assert.equal(inServiceArea({lat:26.9124,lng:75.7873}),false);
});

test("legacy reports beyond the municipal polygon stay out of initial and live feeds",()=>{
  const outside=demoReports.find(report=>report.id==="RI-DEMO-006")!;
  const inside=demoReports[0];
  assert.deepEqual(mergeChanges([outside,inside],[]),[inside]);
  assert.deepEqual(liveChange({eventType:"UPDATE",new:{id:outside.id,visible:true,data:outside},old:{}}),{id:outside.id,report:null});
});
