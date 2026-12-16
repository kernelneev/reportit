"use client";
import L from "leaflet";
import "leaflet.markercluster";
import {MapContainer,TileLayer,useMap,useMapEvents} from "react-leaflet";
import {useEffect,useState} from "react";
import {center,type Report} from "@/lib/domain";
import {LocateFixed} from "lucide-react";

type Props={reports?:Report[];selected?:Report;onSelect?:(r:Report)=>void;onCluster?:(r:Report[])=>void;pin?:[number,number];onPin?:(p:[number,number])=>void;compact?:boolean;fit?:boolean};
function Interactions({reports=[],selected,onSelect,onCluster,pin,onPin,fit=false}:Props){
  const map=useMap();
  useMapEvents({click:e=>onPin?.([e.latlng.lat,e.latlng.lng])});
  useEffect(()=>{if(!selected)return;const p:[number,number]=[selected.location.lat,selected.location.lng];map.setView(p,Math.max(map.getZoom(),15),{animate:false});},[map,selected]);
  useEffect(()=>{
    if(!pin)return;
    const marker=L.circleMarker(pin,{radius:9,color:"#fff",weight:3,fillColor:"#2563eb",fillOpacity:1}).addTo(map);
    if(!map.getBounds().contains(pin))map.setView(pin,15);
    return ()=>{marker.remove();};
  },[map,pin]);
  useEffect(()=>{
    if(!reports.length)return;
    const reportByLayer=new Map<L.Layer,Report>();
    const group=L.markerClusterGroup({maxClusterRadius:54,showCoverageOnHover:false,spiderfyOnMaxZoom:true,zoomToBoundsOnClick:true,iconCreateFunction:cluster=>{
      const contained=cluster.getAllChildMarkers().flatMap(m=>reportByLayer.get(m)??[]);
      const root=document.createElement("span");
      root.className="cluster-photo"+(contained.every(r=>r.status==="Resolved")?" resolved":"");
      if(contained[0]){const image=document.createElement("img");image.src=contained[0].thumb;image.alt="";root.append(image);}
      const count=document.createElement("b");count.textContent=String(contained.length);root.append(count);
      return L.divIcon({html:root,className:"map-icon",iconSize:[55,55],iconAnchor:[27,27]});
    }});
    for(const report of reports){
      const root=document.createElement("span");root.className="photo-pin "+(report.status==="Resolved"?"resolved":report.status==="Reported"?"reported":"progress")+(selected?.id===report.id?" selected":"");
      const img=document.createElement("img");img.src=report.thumb;img.alt="";root.append(img);
      const marker=L.marker([report.location.lat,report.location.lng],{title:report.analysis.title,alt:report.analysis.title,icon:L.divIcon({html:root,className:"map-icon",iconSize:[42,42],iconAnchor:[21,21]})});
      const preview=document.createElement("div");
      const photo=document.createElement("img");photo.src=report.thumb;photo.alt="";photo.className="tooltip-photo";preview.append(photo);
      for(const [tag,data] of [["strong",report.analysis.title],["div",report.location.address],["div",report.analysis.severity+" · "+report.status],["div",report.authority+" · "+report.createdAt.slice(0,10)],["div","Select to view details"]]){
        const node=document.createElement(tag);node.textContent=data;preview.append(node);
      }
      marker.bindTooltip(preview,{direction:"top",offset:[0,-24]});
      marker.on("click",()=>onSelect?.(report));reportByLayer.set(marker,report);group.addLayer(marker);
    }
    const clusterReports=(layer:L.MarkerCluster):Report[]=>layer.getAllChildMarkers().flatMap((m:L.Marker)=>reportByLayer.get(m)??[]);
    group.on("clusterclick",(event:L.LeafletEvent)=>onCluster?.(clusterReports(event.layer)));
    group.on("clustermouseover",(event:L.LeafletEvent)=>{
      const layer:L.MarkerCluster=event.layer;
      const list=clusterReports(layer);
      const tip=document.createElement("div");const t=document.createElement("strong");t.textContent=list.length+" reports · "+list.filter(r=>r.status!=="Resolved").length+" open";tip.append(t);
      const photos=document.createElement("div");photos.className="cluster-thumbs";list.slice(0,3).forEach(r=>{const img=document.createElement("img");img.src=r.thumb;img.alt="";photos.append(img);});tip.append(photos);
      const counts=new Map<string,number>();for(const r of list)counts.set(r.analysis.category,(counts.get(r.analysis.category)??0)+1);
      tip.append(document.createTextNode([...counts].map(([category,n])=>category+" "+n).join(" · ")));
      if(!layer.getTooltip())layer.bindTooltip(tip,{direction:"top",offset:[0,-25]});layer.openTooltip();
    });
    group.on("clustermouseout",(event:L.LeafletEvent)=>event.layer.closeTooltip());
    group.addTo(map);
    if(fit&&group.getBounds().isValid())map.fitBounds(group.getBounds(),{maxZoom:13,padding:[28,28]});
    return ()=>{group.remove();};
  },[map,reports,onSelect,onCluster,selected,fit]);
  return null;
}
function Locate(){
  const map=useMap();
  const [message,setMessage]=useState("");
  return <div className="locate-control"><button className="icon-button" aria-label="Show my location" onClick={()=>{if(!navigator.geolocation){setMessage("Location unavailable");return;}navigator.geolocation.getCurrentPosition(({coords})=>{map.setView([coords.latitude,coords.longitude],15);setMessage("");},()=>setMessage("Location permission unavailable."),{timeout:8000});}}><LocateFixed size={18}/></button>{message&&<small role="status">{message}</small>}</div>;
}
export default function Leaflet(props:Props){
  const [failed,setFailed]=useState(false);
  return <div className="leaflet-frame"><MapContainer center={props.pin??center} zoom={props.pin?15:13} scrollWheelZoom={!props.compact} className="leaflet-map">
    <TileLayer url={process.env.NEXT_PUBLIC_OSM_TILE_URL??"https://tile.openstreetmap.org/{z}/{x}/{y}.png"} attribution={'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'} maxZoom={19} eventHandlers={{tileerror:()=>setFailed(true),tileload:()=>setFailed(false)}}/>
    <Interactions {...props}/>{!props.compact&&<Locate/>}
  </MapContainer>{failed&&<div className="tiles-message">Map tiles unavailable. Report markers still work.</div>}</div>;
}
