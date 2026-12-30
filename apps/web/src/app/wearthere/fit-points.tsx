"use client";
import {useRef,type PointerEvent} from "react";
import {bound,tracks,type Outline} from "./fit-measures";

type Target={row:number;part:"left"|"right"|"y"|"crown"|"floor"};

export function Points({outline,change,values}:{outline:Outline;values:string[];change:(next:Outline)=>void}){
  const element=useRef<SVGSVGElement>(null);
  const drag=useRef<(Target&{pointer:number})|null>(null);
  const {crown,floor,lines}=outline;
  function set({row,part}:Target,value:number){
    const v=Math.round(value);
    if(part==="crown"||part==="floor"){
      const y=part==="crown"?bound(v,0,lines[0].y-24):bound(v,lines[2].y+36,479);
      change({...outline,[part]:y});
      return;
    }
    const p=lines[row];
    const pos=part==="y"?bound(v,(lines[row-1]?.y??crown+4)+20,(lines[row+1]?.y??floor-16)-20):
      part==="left"?bound(v,1,p.right-15):bound(v,p.left+15,318);
    change({...outline,lines:lines.map((l,i)=>i===row?{...l,[part]:pos}:l)});
  }
  function move(e:PointerEvent<SVGSVGElement>){
    const d=drag.current;
    if(!d||d.pointer!==e.pointerId)return;
    const r=e.currentTarget.getBoundingClientRect();
    const x=(e.clientX-r.left)*320/r.width,y=(e.clientY-r.top)*480/r.height;
    set(d,d.part==="left"||d.part==="right"?x:y);
  }
  function handle(target:Target,x:number,y:number,title:string){
    const vertical=target.part!=="left"&&target.part!=="right";
    return <g role="slider" aria-label={title} aria-orientation={vertical?"vertical":"horizontal"}
      aria-valuenow={vertical?y:x} aria-valuemax={vertical?479:319} aria-valuemin={0} tabIndex={0}
      transform={"translate("+x+" "+y+")"} style={{cursor:vertical?"ns-resize":"ew-resize"}}
      onPointerDown={e=>{
        if(e.isPrimary){element.current?.setPointerCapture(e.pointerId);drag.current={...target,pointer:e.pointerId};}
      }}
      onKeyDown={e=>{
        if(!["ArrowUp","ArrowLeft","ArrowRight","ArrowDown"].includes(e.key))return;
        e.preventDefault();
        set(target,(vertical?y:x)+(["ArrowLeft","ArrowUp"].includes(e.key)?-1:1)*(e.shiftKey?5:1));
      }}>
        <circle r="15" fill="transparent"/>
        <circle r={vertical?5:6.5} fill={vertical?"#741334":"#fff7ec"} stroke={vertical?"#fff7ec":"#741334"} strokeWidth="2"/>
    </g>;
  }
  return <svg ref={element} viewBox="0 0 320 480" className="wt-points" aria-label="Repères de mesure à déplacer"
    onPointerMove={move} onLostPointerCapture={()=>drag.current=null}>
    {[crown,floor].map((y,i)=><g key={i}>
      <path d={"M22 "+y+"h276"} fill="none" stroke="#791034" strokeWidth="1.5" strokeDasharray="4 3"/>
      {handle({row:-1,part:i?"floor":"crown"},34,y,i?"Plante des pieds":"Sommet de la tête")}
    </g>)}
    {lines.map(({left,right,y},row)=><g key={row}>
      <path d={"M"+left+" "+y+"H"+right} stroke="white" strokeWidth="4"/>
      <path d={"M"+left+" "+y+"H"+right} stroke="#761530" strokeWidth="2"/>
      <path d={"M"+right+" "+y+"H294"} stroke="#761530" strokeDasharray="2 3"/>
      {right<246&&/^[0-9]{2,3}$/.test(values[row])?<g pointerEvents="none">
        <rect x="257" y={y-10} width="61" height="20" rx="3" fill="#701230"/>
        <text x="287.5" y={y+4} fill="#fff9f2" fontSize="11.5" fontWeight="bold" textAnchor="middle">{row+1} · {values[row]} cm</text>
      </g>:<g pointerEvents="none">
        <circle cx="303" cy={y} r="9" fill="#701230"/>
        <text x="303" y={y+4} fill="white" fontSize="11" fontWeight="bold" textAnchor="middle">{row+1}</text>
      </g>}
      {handle({row,part:"left"},left,y,tracks[row]+" · gauche")}
      {handle({row,part:"right"},right,y,tracks[row]+" · droite")}
      {handle({row,part:"y"},Math.round((left+right)/2),y,tracks[row]+" · niveau")}
    </g>)}
  </svg>;
}
