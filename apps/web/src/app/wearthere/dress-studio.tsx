"use client";
import {useEffect,useRef,useState,type PointerEvent} from "react";
import {dressMesh} from "./dress-mesh";
import {clothSolver,fabrics,outerFabric,type Material} from "./dress-cloth";
import type {Scan} from "./fit-volume";
import {stance} from "./dress-surface";
import {createViewer,type Viewer} from "./dress-render";
const rad=Math.PI/180;
const wrap=(a:number)=>(a%360+360)%360;
const turns=[0,90,180,270];
const views=["Face","Profil","Dos","Autre profil"];

export function Figure({items,scan}:{items:string[];scan:Scan}){
  const shape=scan.shape;
  const [maps,setMaps]=useState<{atlas?:HTMLImageElement;studio?:HTMLImageElement}>();
  const [wind,blow]=useState(false);
  const [material,setFabric]=useState<Material>("auto");
  const motion=useRef<{wake:()=>void;accel:number}|null>(null);
  const view=useRef({angle:10,detail:false,wind:false});
  const [detail,zoom]=useState(false),[playing,spin]=useState(false);
  const [angle,turn]=useState(10),[cpu,software]=useState(false);
  const canvas=useRef<HTMLCanvasElement>(null),viewer=useRef<Viewer|null>(null);
  const drag=useRef<{x:number;angle:number;pointer:number}|null>(null);
  const [visible,observe]=useState(false);
  const active=visible;
  const interval=cpu?1/18:1/36;
  const ids=items.join(",");
  const snapped=turns.findIndex(dir=>Math.abs(wrap(angle-dir+180)-180)<1);
  function face(value:number){spin(false);turn(wrap(value));}
  useEffect(()=>{
    const el=canvas.current!;
    const watch=new IntersectionObserver(([entry])=>observe(entry.isIntersecting),{rootMargin:"180px"});
    watch.observe(el);
    const stop=()=>{spin(false);blow(false);};
    document.addEventListener("visibilitychange",stop);
    return ()=>{watch.disconnect();document.removeEventListener("visibilitychange",stop);};
  },[cpu]);
  useEffect(()=>{
    if(!active||maps||cpu)return;
    const cloth=new Image();
    let cancelled=false;
    cloth.src="/signatures/textiles.webp";
    const studio=new Image();
    studio.src="/signatures/tailoring.webp";
    Promise.all([cloth.decode().then(()=>cloth).catch(()=>undefined),studio.decode().then(()=>studio).catch(()=>undefined)])
      .then(([atlas,studio])=>{if(!cancelled)setMaps({atlas,studio});});
    return ()=>{cancelled=true;};
  },[active,maps,cpu]);
  useEffect(()=>{
    if(!active)return;
    const el=canvas.current!;
    const fallback=(e:Event)=>{e.preventDefault();software(true);};
    el.addEventListener("webglcontextlost",fallback);
    try{viewer.current=createViewer(el,cpu);}
    catch{if(!cpu)software(true);}
    return ()=>{
      el.removeEventListener("webglcontextlost",fallback);
      viewer.current?.destroy();viewer.current=null;
    };
  },[active,cpu]);
  useEffect(()=>{
    const target=viewer.current;
    if(!active||!target)return;
    const colors=Object.fromEntries(Object.entries(scan.cloth).map(([id,f])=>[id,f.color]));
    const mesh=dressMesh(ids.split(","),scan.shape,{skin:scan.skin,hair:scan.skin,cut:"none",colors},false,1,scan);
    target.update(mesh,undefined,material,maps?.atlas,maps?.studio,scan.atlas);
    let fabric:ReturnType<typeof clothSolver>|undefined;
    let token=0,time=0,settle=0;
    const state={accel:0,wake(){
      if(!token){
        time=performance.now();
        token=requestAnimationFrame(frame);
      }
    }};
    function frame(now:number){
      const seconds=Math.min(.1,(now-time)/1000);
      if(seconds<interval){token=requestAnimationFrame(frame);return;}
      time=now;
      const {angle,detail,wind}=view.current;
      if(wind || Math.abs(state.accel)>.12)settle=1.45;
      else settle-=seconds;
      if(settle>0)fabric??=clothSolver(mesh,material);
      if(settle>0)fabric!.tick(seconds,wind?5:0,state.accel,Math.min(1,settle*1.6));
      else fabric?.reset();
      state.accel*=Math.exp(-seconds*6.8);
      target!.refit(mesh);
      target!.draw(angle*rad,detail);
      token=settle>0?requestAnimationFrame(frame):0;
    }
    motion.current=state;
    if(view.current.wind)state.wake();
    return ()=>{cancelAnimationFrame(token);motion.current=null;};
  },[active,ids,cpu,scan,material,maps,interval]);
  useEffect(()=>{
    const delta=wrap(angle-view.current.angle+180)-180;
    view.current={angle,detail,wind};
    if(!active)return;
    const move=motion.current;
    if(move && delta && Math.abs(delta)<44 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches){
      move.accel=Math.max(-18,Math.min(18,move.accel*.64+delta*1.1));
      move.wake();
    }
    if(wind)move?.wake();
    if(!wind||!move)viewer.current?.draw(angle*rad,detail);
  },[active,angle,detail,wind,ids,cpu,scan,material,maps]);
  useEffect(()=>{
    if(!playing||!active)return;
    let token=0,time=performance.now();
    const update=(now:number)=>{
      const dt=now-time;
      if(dt>28){turn(a=>wrap(a+Math.min(dt,100)*.036));time=now;}
      token=requestAnimationFrame(update);
    };
    token=requestAnimationFrame(update);
    return ()=>cancelAnimationFrame(token);
  },[playing,active]);
  function start(e:PointerEvent<HTMLCanvasElement>){
    if(!e.isPrimary || e.button!==0)return;
    spin(false);
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current={angle,x:e.clientX,pointer:e.pointerId};
  }
  function move(e:PointerEvent<HTMLCanvasElement>){
    const from=drag.current;
    if(!from || e.pointerId!==from.pointer)return;
    turn(wrap(from.angle+250*(e.clientX-from.x)/e.currentTarget.clientWidth));
  }
  // Project each sole onto the floor with the viewer's camera transform.
  const floor=[-1,1].map(side=>{
    const foot=side*(8.4+side*1.25+(shape.hips/2-18)*.24);
    const ca=Math.cos(angle*rad),sa=Math.sin(angle*rad);
    const [x,,z]=stance([foot,0,side*3.4+5.25],"legs",side);
    const width=10+12*Math.abs(Math.sin(angle*rad+(side<0?-.295:.14)));
    return <span aria-hidden="true" key={side} className="wt-contact" style={{
      left:(50+100*(x*ca+z*sa)/141).toFixed(3)+"%",
      top:(96.12+.04255*(z*ca-x*sa)).toFixed(3)+"%",
      width:width.toFixed(3)+"%",
    }}/>;
  });
  return <div className="wt-orbit" data-software={cpu} data-face="personal" data-wind={wind}>
    <div className="wt-podium" data-close={detail}>
      {!detail&&floor}
      <canvas key={String(cpu)} ref={canvas} width={cpu?378:756} height={cpu?504:1008}
        aria-label={"Votre silhouette en 3D, "+(views[snapped]??"vue à "+Math.round(angle)+" degrés")+". Flèches pour tourner, touche Début pour revenir de face."}
        tabIndex={0} role="img" onPointerDown={start} onPointerMove={move}
        onLostPointerCapture={()=>drag.current=null}
        onKeyDown={e=>{
          if(!["ArrowLeft","ArrowRight","Home"].includes(e.key))return;
          e.preventDefault();face(e.key==="Home"?0:angle+(e.key==="ArrowRight"?15:-15));
        }}/>
      <span className="wt-degree" aria-hidden="true">{Math.round(angle)%360}°</span>
      <button type="button" className="wt-zoom" aria-pressed={detail} onClick={()=>zoom(!detail)}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="18" height="18" aria-hidden="true">
          <circle cx="10" cy="10" r="7"/><path d="M15 15l6 6M6 10h8"/>{!detail&&<path d="M10 6v8"/>}
        </svg>{detail?"En entier":"Détails"}
      </button>
      <span className="wt-dial" aria-hidden="true">
        <svg viewBox="0 0 320 24" fill="none" stroke="currentColor" strokeWidth="1.4">
          <path d="M10 9Q160 34 310 9M19 3l-10 6 8 9M301 3l10 6-8 9"/>
          <circle fill="currentColor" cx={160+133*Math.sin(angle*rad)} cy={11+10*Math.abs(Math.cos(angle*rad))} r="3.3"/>
        </svg>
      </span>
    </div>
    <div className="wt-angles" role="group" aria-label="Tourner ma silhouette">
      {turns.slice(0,3).map((v,i)=><button type="button" key={v} aria-pressed={!playing && snapped===i} onClick={()=>face(v)}>{views[i]}</button>)}
      <button type="button" aria-pressed={playing} onClick={()=>spin(a=>!a)}>{playing?"Pause":"Tour à 360°"}</button>
    </div>
    <div className="wt-air">
      <label>
        <span>Tissu</span>
        <select aria-label="Matière simulée" value={material} onChange={e=>setFabric(e.target.value as Material)}>
          <option value="auto">Auto · {fabrics[outerFabric(items)].name}</option>
          {Object.entries(fabrics).map(([v,f])=><option key={v} value={v}>{f.name}</option>)}
        </select>
      </label>
      <button type="button" aria-pressed={wind} onClick={()=>blow(v=>!v)}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" aria-hidden="true">
          <path d="M2 9h9a3 3 0 1 0-3-3M1 13h18a3 3 0 1 0-3-3M4 17h8a2.8 2.8 0 1 1-2.8 2.8"/>
        </svg>{wind?"Couper le vent":"Tester le vent"}
      </button>
    </div>
  </div>;
}
