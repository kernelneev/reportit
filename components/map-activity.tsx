"use client";
import L from "leaflet";
import {useEffect,useMemo} from "react";
import {useMap} from "react-leaflet";
import {activityPoints} from "@/lib/discovery";
import {inServiceArea} from "@/lib/city";
import type {Report} from "@/lib/domain";

export function MapActivity({reports,onArea}:{reports:Report[];onArea?:(rows:Report[])=>void}){
  const map=useMap();
  const points=useMemo(()=>activityPoints(reports),[reports]);
  useEffect(()=>{
    const canvas=L.DomUtil.create("canvas","map-heatmap",map.getPane("overlayPane"));
    canvas.setAttribute("aria-hidden","true");
    const context=canvas.getContext("2d");
    if(!context){canvas.remove();return;}
    let frame=0;
    function draw(){
      const size=map.getSize();
      const scale=0.55;
      const width=Math.ceil(size.x*scale),height=Math.ceil(size.y*scale);
      if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
      canvas.style.width=size.x+"px";canvas.style.height=size.y+"px";
      L.DomUtil.setPosition(canvas,map.containerPointToLayerPoint([0,0]));
      if(!context||!width||!height)return;
      context.clearRect(0,0,width,height);
      const radius=(map.getZoom()>13?50:66)*scale;
      const bins=new Map<string,{x:number;y:number;weight:number}>();
      for(const point of points){
        const display=map.latLngToContainerPoint([point.lat,point.lng]).multiplyBy(scale);
        if(display.x< -radius||display.y< -radius||display.x>width+radius||display.y>height+radius)continue;
        const key=Math.floor(display.x/9)+":"+Math.floor(display.y/9);
        const bin=bins.get(key);
        if(bin){const weight=bin.weight+point.weight;bin.x=(bin.x*bin.weight+display.x*point.weight)/weight;bin.y=(bin.y*bin.weight+display.y*point.weight)/weight;bin.weight=weight;}
        else bins.set(key,{x:display.x,y:display.y,weight:point.weight});
      }
      for(const {x,y,weight} of bins.values()){
        const stamp=context.createRadialGradient(x,y,0,x,y,radius);
        stamp.addColorStop(0,"rgba(0,0,0,"+Math.min(.86,.12+weight*.12)+")");
        stamp.addColorStop(.36,"rgba(0,0,0,"+Math.min(.44,.045+weight*.073)+")");
        stamp.addColorStop(1,"transparent");
        context.fillStyle=stamp;context.fillRect(x-radius,y-radius,radius*2,radius*2);
      }
      const pixels=context.getImageData(0,0,width,height);
      const colors=pixels.data;
      for(let offset=0;offset<colors.length;offset+=4){
        const intensity=colors[offset+3]/255;
        if(intensity<.015){colors[offset+3]=0;continue;}
        colors[offset]=Math.round(40+intensity*205);
        colors[offset+1]=Math.round(116-intensity*78);
        colors[offset+2]=Math.round(247-intensity*60);
        colors[offset+3]=Math.round(225*Math.pow(intensity,.75));
      }
      context.putImageData(pixels,0,0);
    }
    function queue(){cancelAnimationFrame(frame);frame=requestAnimationFrame(draw);}
    function openArea(event:L.LeafletMouseEvent){
      if(!onArea||!inServiceArea(event.latlng))return;
      const at=map.latLngToContainerPoint(event.latlng);
      const nearby=reports.filter(report=>report.status!=="Resolved"&&map.latLngToContainerPoint([report.location.lat,report.location.lng]).distanceTo(at)<=66);
      if(nearby.length)onArea(nearby);
    }
    map.on("move zoom resize",queue); map.on("click",openArea);queue();
    return()=>{cancelAnimationFrame(frame);map.off("move zoom resize",queue);map.off("click",openArea);canvas.remove();};
  },[map,points,reports,onArea]);
  return null;
}
