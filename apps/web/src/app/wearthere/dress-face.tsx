"use client";
import {useEffect,useRef,useState,type PointerEvent} from "react";
import {aligned,frame,type Portrait,type Landmarks} from "./dress-portrait";

const names=["Œil gauche sur l’image","Œil droit sur l’image","Menton"];
const clamp=(v:number)=>Math.max(1,Math.min(frame-1,Math.round(v)));
type Props={portrait?:Portrait;onChange:(photo?:Portrait)=>void;upload:(el:HTMLInputElement)=>void;busy:boolean;accept:string};
export function FaceEditor({portrait,onChange,upload,busy,accept}:Props){
  const [active,pick]=useState(0);
  const surface=useRef<HTMLCanvasElement>(null);
  const dragging=useRef<number|null>(null);
  const image=portrait?.photo;
  useEffect(()=>{
    if(image)surface.current?.getContext("2d")?.drawImage(image,0,0);
  },[image]);
  function move(i:number,x:number,y:number){
    if(!portrait)return;
    const marks=portrait.marks.slice() as Landmarks;
    marks[i]=[clamp(x),clamp(y)];
    onChange({...portrait,marks});
  }
  function locate(e:PointerEvent<SVGSVGElement>,i:number){
    const box=e.currentTarget.getBoundingClientRect();
    move(i,frame*(e.clientX-box.x)/box.width,frame*(e.clientY-box.y)/box.height);
  }
  return <div className="wt-identity">
    <p>{portrait?"Centrez les points sur les pupilles et sous le menton. Un portrait rapproché donne plus de détails.":"Cadrez le visage de face, des cheveux au menton, en lumière naturelle. Votre portrait reste dans ce navigateur."}</p>
    {portrait && <>
      <div className="wt-landmarks">
        <div>
          <canvas width={frame} height={frame} ref={surface} aria-label="Portrait à ajuster"/>
          <svg viewBox="0 0 640 640" aria-hidden="true"
            onPointerDown={e=>{
              if(!e.isPrimary||e.button!==0)return;
              const hit=(e.target as SVGElement).getAttribute("data-point");
              const i=hit===null?active:Number(hit);
              e.currentTarget.setPointerCapture(e.pointerId);
              dragging.current=i;pick(i);
              if(hit===null)locate(e,i);
            }}
            onPointerMove={e=>{if(dragging.current!==null)locate(e,dragging.current);}}
            onLostPointerCapture={()=>dragging.current=null}>
            {portrait.marks.map(([x,y],i)=><g key={i} transform={"translate("+x+" "+y+")"}>
              <circle r="17" stroke="#610923" strokeWidth="8" fill="none"/>
              <circle r="17" stroke={active===i?"#ffcd79":"white"} strokeWidth="4" fill="none"/>
              <circle r="4" fill="#fff"/>
              <circle r="42" fill="transparent" data-point={i}/>
            </g>)}
          </svg>
        </div>
        <div>
          {portrait.marks.map(([x,y],i)=><button type="button" aria-pressed={i===active} key={i} aria-label={names[i]} onClick={()=>pick(i)}
            onKeyDown={e=>{
              if(!["ArrowUp","ArrowLeft","ArrowRight","ArrowDown"].includes(e.key))return;
              e.preventDefault();pick(i);
              const d=e.shiftKey?8:2;
              move(i,x+(e.key==="ArrowLeft"?-d:e.key==="ArrowRight"?d:0),y+(e.key==="ArrowUp"?-d:e.key==="ArrowDown"?d:0));
            }}>{["Œil gauche","Œil droit","Menton"][i]}</button>)}
          <button type="button" className="ed-text" onClick={()=>onChange({...portrait,marks:portrait.initial})}>Recentrer</button>
        </div>
      </div>
      {!aligned(portrait.marks)&&<p role="alert">Vérifiez les deux yeux de gauche à droite, puis le bas du menton. Le visage est masqué en attendant.</p>}
    </>}
    <div className="wt-photo-actions">
      <label>{portrait?"Refaire le portrait":"Prendre un portrait"}<input capture="user" aria-label="Prendre un portrait" accept={accept} type="file" disabled={busy} onChange={e=>upload(e.currentTarget)}/></label>
      <label>Importer<input type="file" aria-label="Importer mon portrait" accept={accept} disabled={busy} onChange={e=>upload(e.currentTarget)}/></label>
    </div>
    {portrait && <button type="button" className="ed-text" onClick={()=>onChange()}>Retirer le portrait</button>}
  </div>;
}
