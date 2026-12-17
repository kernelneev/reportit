"use client";
import L from "leaflet";
import "leaflet.markercluster";
import {MapContainer,TileLayer,useMap,useMapEvents} from "react-leaflet";
import {useCallback,useEffect,useLayoutEffect,useRef,useState,useSyncExternalStore} from "react";
import {dateLabel,type Report} from "@/lib/domain";
import {city,cityPolygons,inServiceArea,outsideServiceArea} from "@/lib/city";
import {incidentZoom,showActivity,statusAppearance,type MapLayer} from "@/lib/discovery";
import {Flame,Layers3,LocateFixed,Minus,Plus} from "lucide-react";
import {MapActivity} from "./map-activity";

const noReports:Report[]=[];
type Props={
  reports?:Report[];selected?:Report;focusReport?:Report;onSelect?:(r:Report)=>void;onCluster?:(r:Report[])=>void;
  pin?:[number,number];onPin?:(p:[number,number])=>void;compact?:boolean;
  explorer?:boolean;layer?:MapLayer;onLayer?:(layer:MapLayer)=>void;onZoom?:(zoom:number)=>void;overviewRequest?:number;
};
const motionAllowed=()=>!window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const cityBounds=L.latLngBounds(city.bounds);
const cityRings=cityPolygons.flat().map(ring=>ring.map(([lng,lat])=>L.latLng(lat,lng)));
const worldRing=L.latLngBounds([[-85,-180],[85,180]]);

function fitCity(map:L.Map){
  const zoom=map.getMinZoom();
  const center=map.project(cityBounds.getNorthWest(),zoom).add(map.project(cityBounds.getSouthEast(),zoom)).divideBy(2);
  map.setView(map.unproject(center,zoom),zoom,{animate:false});
}

function CityBoundary({explorer}:{explorer:boolean}){
  const map=useMap();
  useLayoutEffect(()=>{
    const pane=map.getPane("service-area")??map.createPane("service-area");
    pane.style.zIndex="450";
    pane.style.pointerEvents="none";
    const renderer=L.svg({pane:"service-area"});
    const mask=L.polygon([
      [worldRing.getNorthWest(),worldRing.getNorthEast(),worldRing.getSouthEast(),worldRing.getSouthWest()],
      ...cityRings,
    ],{renderer,interactive:false,noClip:true,smoothFactor:0,stroke:false,fillColor:city.map.exterior,fillOpacity:1,fillRule:"evenodd",className:"city-exterior"}).addTo(map);
    const outline=L.polygon(cityRings,{renderer,interactive:false,noClip:true,smoothFactor:0,fill:false,color:city.map.outline,weight:2,className:"city-outline"}).addTo(map);

    function updateBounds(initial=false){
      const previousMinimum=map.getMinZoom();
      const wasCityView=map.getZoom()<=previousMinimum;
      map.invalidateSize({debounceMoveend:true});
      const size=map.getSize();
      const paddingX=Math.min(city.map.padding,size.x/8);
      const paddingY=Math.min(explorer?city.map.explorerVerticalPadding:city.map.padding,size.y/5);
      const extent=map.project(cityBounds.getSouthEast(),0).subtract(map.project(cityBounds.getNorthWest(),0));
      const scale=Math.min((size.x-paddingX*2)/extent.x,(size.y-paddingY*2)/extent.y);
      if(scale<=0)return;
      const snap=city.map.zoomSnap;
      map.setMinZoom(Math.min(city.map.maxZoom,Math.floor(map.getScaleZoom(scale,0)/snap)*snap));
      if(initial||wasCityView)fitCity(map);
    }
    updateBounds(true);
    let settling=false;
    function settleCityView(){
      if(map.getZoom()>map.getMinZoom()){map.dragging.enable();return;}
      map.dragging.disable();
      if(settling)return;
      const zoom=map.getZoom();
      const center=map.project(cityBounds.getNorthWest(),zoom).add(map.project(cityBounds.getSouthEast(),zoom)).divideBy(2);
      if(map.project(map.getCenter(),zoom).distanceTo(center)>1){
        settling=true;
        try{fitCity(map);}finally{settling=false;}
      }
    }
    map.on("moveend",settleCityView);
    settleCityView();
    const resize=new ResizeObserver(()=>updateBounds());
    resize.observe(map.getContainer());
    return()=>{resize.disconnect();map.off("moveend",settleCityView);outline.remove();mask.remove();renderer.remove();};
  },[map,explorer]);
  return null;
}

function PinInteractions({pin,onPin,focusReport,overviewRequest}:Props){
  const map=useMap();
  useMapEvents({click:event=>onPin?.([event.latlng.lat,event.latlng.lng])});
  useEffect(()=>{
    if(!focusReport)return;
    const {lat,lng}=focusReport.location;
    if(!inServiceArea({lat,lng}))return;
    const identical=map.getCenter().distanceTo([lat,lng])<8&&map.getZoom()>=incidentZoom;
    if(!identical)map.setView([lat,lng],Math.max(map.getZoom(),incidentZoom),{animate:motionAllowed()});
  },[map,focusReport]);
  useEffect(()=>{
    if(overviewRequest)fitCity(map);
  },[map,overviewRequest]);
  useEffect(()=>{
    if(!pin||!inServiceArea({lat:pin[0],lng:pin[1]}))return;
    const marker=L.circleMarker(pin,{radius:9,color:"#fff",weight:3,fillColor:"#2563eb",fillOpacity:1,interactive:false}).addTo(map);
    if(!map.getBounds().contains(pin)||!onPin)map.setView(pin,incidentZoom);
    return()=>{marker.remove();};
  },[map,pin,onPin]);
  return null;
}
function thumbnail(report:Report){
  const image=document.createElement("img");
  image.src=report.thumb;image.alt="";image.decoding="async";image.loading="lazy";
  return image;
}
function SelectedMarker({report}:{report:Report}){
  const map=useMap();
  useEffect(()=>{
    const root=document.createElement("span");
    root.className="photo-pin selected "+statusAppearance[report.status].key;
    root.style.setProperty("--marker-color",statusAppearance[report.status].color);
    root.append(thumbnail(report));
    const marker=L.marker([report.location.lat,report.location.lng],{
      keyboard:false,interactive:false,zIndexOffset:1500,
      icon:L.divIcon({html:root,className:"map-icon active-map-marker",iconSize:[50,50],iconAnchor:[25,25]}),
    }).addTo(map);
    return()=>{marker.remove();};
  },[map,report]);
  return null;
}
function label(tag:string,text:string,className?:string){
  const element=document.createElement(tag);element.textContent=text;
  if(className)element.className=className;
  return element;
}
const statusText=(r:Report)=>statusAppearance[r.status].label;
function ReportMarkers({reports=noReports,selected,onSelect,onCluster,explorer=false,minimum}:Props&{minimum:number}){
  const map=useMap();
  const selectedId=selected?.id;
  const markerElements=useRef(new Map<string,HTMLElement>());
  useEffect(()=>{
    const elements=markerElements.current;
    elements.forEach((element,id)=>element.classList.toggle("selected",id===selectedId));
  },[selectedId]);
  useEffect(()=>{
    if(!reports.length)return;
    const elements=markerElements.current;
    const byMarker=new Map<L.Layer,Report>();
    const clusterRows=(cluster:L.MarkerCluster):Report[]=>cluster.getAllChildMarkers().flatMap(marker=>byMarker.get(marker)??[]);
    const group=L.markerClusterGroup({
      maxClusterRadius:zoom=>zoom>=incidentZoom?24:explorer?70:54,
      showCoverageOnHover:false,spiderfyOnMaxZoom:true,zoomToBoundsOnClick:!explorer,
      animate:motionAllowed(),
      iconCreateFunction:cluster=>{
        const rows=clusterRows(cluster);
        const open=rows.filter(row=>row.status!=="Resolved").length;
        const root=document.createElement("span");
        root.className="cluster-photo "+(open?"has-open":"resolved");
        if(rows.some(row=>row.status!=="Resolved"&&row.analysis.severity==="CRITICAL"))root.classList.add("has-critical");
        if(!explorer){
          if(rows[0])root.append(thumbnail(rows[0]));
          root.append(label("b",String(rows.length)));
          return L.divIcon({html:root,className:"map-icon",iconSize:[54,54],iconAnchor:[27,27]});
        }
        const photos=document.createElement("span");photos.className="cluster-stack";
        [...rows].sort((a,b)=>Number(a.status==="Resolved")-Number(b.status==="Resolved")).slice(0,3).forEach(row=>{
          const image=thumbnail(row);image.style.borderColor=statusAppearance[row.status].color;photos.append(image);
        });
        const copy=document.createElement("span");copy.className="cluster-count";
        copy.append(label("strong",String(rows.length)),label("small",open+" open"));
        root.append(photos,copy);
        return L.divIcon({html:root,className:"map-icon explorer-cluster",iconSize:[112,46],iconAnchor:[56,23]});
      }
    });
    const markerLayer=reports.length===1?L.layerGroup():group;
    let tooltip:L.Tooltip|undefined;
    let closeTimer:ReturnType<typeof setTimeout>|undefined;
    function close(){
      clearTimeout(closeTimer);
      if(tooltip){tooltip.remove();tooltip=undefined;}
    }
    function deferClose(){clearTimeout(closeTimer);closeTimer=setTimeout(close,200);}
    function show(at:L.LatLng,body:HTMLElement,offset:number){
      close();body.addEventListener("mouseenter",()=>clearTimeout(closeTimer));body.addEventListener("mouseleave",deferClose);
      body.addEventListener("focusin",()=>clearTimeout(closeTimer));body.addEventListener("focusout",deferClose);
      const point=map.latLngToContainerPoint(at);
      const direction=point.y<230?"bottom":"top";
      const horizontal=Math.max(0,130-point.x)-Math.max(0,point.x-map.getSize().x+130);
      tooltip=L.tooltip({direction,offset:[horizontal,direction==="top"?-offset:offset],className:"discovery-tooltip",interactive:true,opacity:1})
        .setLatLng(at).setContent(body).addTo(map);
      const node=tooltip.getElement();
      node?.addEventListener("mouseenter",()=>clearTimeout(closeTimer));
      node?.addEventListener("mouseleave",deferClose);
    }
    for(const report of reports){
      const root=document.createElement("span");
      root.className="photo-pin "+statusAppearance[report.status].key;
      root.style.setProperty("--marker-color",statusAppearance[report.status].color);
      if(report.id===selectedId)root.classList.add("selected");
      root.append(thumbnail(report));
      const markerSize=explorer?46:42;
      const severity=report.analysis.severity;
      const accessible=report.analysis.title+", "+report.location.locality+", "+statusText(report)+", "+severity.toLowerCase()+" estimated severity";
      if(explorer&&(severity==="HIGH"||severity==="CRITICAL")){
        const position=label("span",severity==="CRITICAL"?"!":"↑","marker-severity");position.setAttribute("aria-hidden","true");root.append(position);
      }
      const marker=L.marker([report.location.lat,report.location.lng],{title:accessible,alt:accessible,icon:L.divIcon({html:root,className:"map-icon",iconSize:[markerSize,markerSize],iconAnchor:[markerSize/2,markerSize/2]})});
      const open=()=>{close();onSelect?.(report);};
      marker.on("click",open);
      marker.on("keydown",(event:L.LeafletKeyboardEvent)=>{
        if(event.originalEvent.key!=="Enter"&&event.originalEvent.key!==" ")return;
        event.originalEvent.preventDefault();
        open();
      });
      marker.on("add",()=>marker.getElement()?.setAttribute("aria-label",accessible));
      marker.on("mouseover",()=>{
        if(!window.matchMedia("(hover:hover)").matches)return;
        const body=document.createElement("div");body.className="marker-preview";
        body.append(thumbnail(report));
        const content=document.createElement("div");content.className="marker-preview-copy";
        content.append(label("small",report.analysis.category+" · "+report.location.locality),label("strong",report.analysis.title),label("small",statusText(report)+" · "+severity.toLowerCase()+" severity"),label("small",dateLabel(report.createdAt)));
        const action=label("button","View report","marker-preview-link");action.addEventListener("click",event=>{event.stopPropagation();open();});content.append(action);body.append(content);
        show(marker.getLatLng(),body,23);
      });
      marker.on("mouseout",deferClose);
      byMarker.set(marker,report);elements.set(report.id,root);markerLayer.addLayer(marker);
    }
    const selectCluster=(event:L.LeafletEvent)=>{
      close();
      if(explorer)onCluster?.(clusterRows(event.layer));
    };
    group.on("clusterclick",selectCluster);
    if(explorer)group.on("clusterkeydown",event=>{
      const key=(event as L.LeafletKeyboardEvent).originalEvent;
      if(key?.key!=="Enter"&&key?.key!==" ")return;
      key.preventDefault();
      selectCluster(event);
    });
    group.on("clustermouseover",(event:L.LeafletEvent)=>{
      if(!window.matchMedia("(hover:hover)").matches)return;
      const layer:L.MarkerCluster=event.layer;
      const rows=clusterRows(layer);
      const body=document.createElement("div");body.className="cluster-hover";
      body.append(label("strong",rows.length+" reports · "+rows.filter(row=>row.status!=="Resolved").length+" open"));
      const photos=document.createElement("div");photos.className="cluster-thumbs";rows.slice(0,3).forEach(row=>photos.append(thumbnail(row)));body.append(photos);
      const action=label("button","Explore gallery","marker-preview-link");action.addEventListener("click",event=>{event.stopPropagation();close();onCluster?.(rows);});if(explorer)body.append(action);
      show(layer.getLatLng(),body,25);
    });
    group.on("clustermouseout",deferClose);
    function nameClusters(){
      const named=new Set<L.MarkerCluster>();
      group.eachLayer(layer=>{
        if(!(layer instanceof L.Marker))return;
        const parent=group.getVisibleParent(layer);
        if(parent instanceof L.MarkerCluster&&!named.has(parent)){
          named.add(parent);
          const rows=clusterRows(parent);
          parent.getElement()?.setAttribute("aria-label",rows.length+" nearby reports, "+rows.filter(row=>row.status!=="Resolved").length+" unresolved");
        }
      });
    }
    markerLayer.addTo(map);
    if(explorer&&markerLayer===group){nameClusters();group.on("animationend",nameClusters);map.on("moveend",nameClusters);}
    map.on("movestart zoomstart",close);
    return()=>{close();map.off("movestart zoomstart",close);map.off("moveend",nameClusters);markerLayer.remove();elements.clear();};
    // Marker layers follow the report set. Selection is styled by the separate effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[map,reports,onSelect,onCluster,explorer,minimum]);
  return null;
}
function Controls({explorer,layer="auto",onLayer,activity,zoom,minimum}:{explorer:boolean;layer?:MapLayer;onLayer?:Props["onLayer"];activity?:boolean;zoom:number;minimum:number}){
  const map=useMap();
  const control=useRef<HTMLDivElement>(null);
  const [message,setMessage]=useState("");
  const [locating,setLocating]=useState(false);
  const [location,setLocation]=useState<L.LatLng>();
  useEffect(()=>{if(control.current)L.DomEvent.disableClickPropagation(control.current);},[]);
  useEffect(()=>{
    if(!location)return;
    const dot=L.circleMarker(location,{radius:8,weight:3,color:"white",fillColor:"#2563eb",fillOpacity:1,interactive:false}).addTo(map);
    return()=>{dot.remove();};
  },[map,location]);
  function locate(){
    if(!navigator.geolocation){setMessage("Location is unavailable on this device.");return;}
    setLocating(true);setMessage("");
    navigator.geolocation.getCurrentPosition(({coords})=>{
      setLocating(false);
      const position=L.latLng(coords.latitude,coords.longitude);
      if(!inServiceArea(position)){setLocation(undefined);setMessage(outsideServiceArea);return;}
      setLocation(position);
      if(map.getZoom()<incidentZoom)map.setZoom(incidentZoom);
      map.panTo(position,{animate:motionAllowed(),duration:.35});
    },()=>{setMessage("Location is unavailable. You can still browse the map.");setLocating(false);},{timeout:8000});
  }
  return <div ref={control} className={explorer?"discovery-controls":"locate-control"}>
    {explorer&&<>
      <div className="map-control-group"><button className="icon-button" aria-label="Zoom in" disabled={zoom>=city.map.maxZoom} onClick={()=>map.zoomIn()}><Plus size={21}/></button><button className="icon-button" aria-label="Zoom out" disabled={zoom<=minimum} onClick={()=>map.zoomOut()}><Minus size={21}/></button></div>
      <button className="icon-button" aria-label="Toggle heatmap" title="Toggle activity heatmap" aria-pressed={activity} onClick={()=>onLayer?.(activity?"photos":"activity")}><Flame size={20}/></button>
      {layer!=="auto"&&<button className="icon-button" aria-label="Use automatic map layers" title="Switch layers automatically with zoom" onClick={()=>onLayer?.("auto")}><Layers3 size={19}/></button>}
    </>}
    <button className="icon-button" aria-label="Show my location" title="My location" disabled={locating} onClick={locate}><LocateFixed size={20}/></button>
    {message&&<div className="location-message" role="status"><span>{message}</span><button type="button" aria-label="Dismiss location notice" onClick={()=>setMessage("")}>×</button></div>}
  </div>;
}
function Layers(props:Props){
  const map=useMap();
  const subscribe=useCallback((notify:()=>void)=>{
    map.on("moveend zoomlevelschange",notify);
    return()=>{map.off("moveend zoomlevelschange",notify);};
  },[map]);
  const zoom=useSyncExternalStore(subscribe,()=>map.getZoom());
  const minimum=useSyncExternalStore(subscribe,()=>map.getMinZoom());
  const onZoom=props.onZoom;
  useEffect(()=>{onZoom?.(zoom);},[onZoom,zoom]);
  const heat=!!props.explorer&&showActivity(props.layer??"auto",zoom);
  return <>
    <PinInteractions {...props}/>
    {heat?<MapActivity reports={props.reports??noReports} onArea={props.onCluster}/>:<ReportMarkers {...props} minimum={minimum}/>}
    {props.explorer&&props.selected&&zoom>=incidentZoom&&<SelectedMarker report={props.selected}/>}
    {!props.compact&&<Controls explorer={!!props.explorer} layer={props.layer} onLayer={props.onLayer} activity={heat} zoom={zoom} minimum={minimum}/>}
  </>;
}
export default function Leaflet(props:Props){
  const [tileState,setTileState]=useState<"loading"|"ready"|"failed">("loading");
  return <div className={"leaflet-frame"+(props.explorer?" explorer-leaflet":"")}>
    <MapContainer bounds={cityBounds} maxBounds={cityBounds} maxBoundsViscosity={1} maxZoom={city.map.maxZoom} zoomSnap={city.map.zoomSnap} bounceAtZoomLimits={false} zoomAnimation={false} trackResize={false} scrollWheelZoom={!props.compact} zoomControl={!props.explorer} className="leaflet-map">
      <CityBoundary explorer={!!props.explorer}/>
      <TileLayer url={process.env.NEXT_PUBLIC_OSM_TILE_URL??"https://tile.openstreetmap.org/{z}/{x}/{y}.png"} attribution={'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'} bounds={cityBounds} noWrap maxZoom={city.map.maxZoom} eventHandlers={{tileerror:()=>setTileState(state=>state==="ready"?state:"failed"),tileload:()=>setTileState("ready")}}/>
      <Layers {...props}/>
    </MapContainer>
    {tileState==="failed"&&<div className="tiles-message" role="status">Map tiles unavailable. You can still explore reports.</div>}
  </div>;
}
