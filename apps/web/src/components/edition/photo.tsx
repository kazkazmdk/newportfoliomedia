"use client";

import Image from "next/image";
import {useEffect,useRef,useState} from "react";
import {photos,type PhotoId} from "./photos";

function Attribution({id}:{id:PhotoId}){
  const p=photos[id];
  return <span className="ph-by">{p.by} · <a target="_blank" rel="noopener noreferrer" href={p.url}>Wikimedia Commons</a> · {p.terms ? <a target="_blank" rel="noopener noreferrer" href={p.terms}>{p.license}</a>:p.license}</span>;
}

export function PhotoCredits({site}:{site:string}){
  const ids=(Object.keys(photos) as PhotoId[]).filter(key=>photos[key].site===site);
  return <section className="in-section ph-index" id="photos">
    <div className="in-stack">
      <span className="in-kicker">Photographies · {ids.length} clichés</span>
      <h2>Crédits photo</h2>
      <p>Les photos sont adaptées au Web et recadrées à l’écran. Chaque cliché conserve sa licence. Les illustrations générées servent de repères visuels.</p>
    </div>
    <ul>{ids.map(id=><li id={"photo-"+id} key={id}>
      <a className="ph-small" href={photos[id].url} target="_blank" rel="noopener noreferrer">
        <PhotoImage id={id} />
      </a>
      <div><strong>{photos[id].title}</strong><Attribution id={id}/></div>
    </li>)}</ul>
  </section>;
}

export function PhotoImage({id,loading="eager"}:{id:PhotoId;loading?:"lazy"|"eager"}) {
  const p=photos[id];
  return <Image className="ph-image" data-photo={id} unoptimized src={"/photos/"+p.site+"/"+id+".webp"} alt={p.title} width={p.w} height={p.h} loading={loading}/>;
}

function FullView({id,close,caption}:{id:PhotoId;close:()=>void;caption?:string}){
  const element=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const dialog=element.current;
    if(dialog&&!dialog.open)dialog.showModal();
  },[]);
  return <dialog ref={element} className="ph-view" aria-label={photos[id].title} onClose={close}
    onClick={event=>{if(event.target===event.currentTarget)element.current?.close()}}>
    <div className="ph-full">
      <button type="button" className="ph-close" onClick={()=>element.current?.close()}>Fermer ×</button>
      <PhotoImage id={id}/>
      <div><strong>{photos[id].title}</strong>
      {caption && caption!==photos[id].title && <p>{caption}</p>}
      <Attribution id={id}/></div>
    </div>
  </dialog>;
}

export function Photo({id,caption,fit="cover"}:{id:PhotoId;caption?:string;fit?:"cover"|"contain"}){
  const [open,setOpen]=useState(false);
  return <>
    <button className="ph-frame" data-fit={fit} type="button" aria-label={"Agrandir la photo · "+photos[id].title} onClick={()=>setOpen(true)} aria-haspopup="dialog">
      <PhotoImage id={id}/>
      <span className="ph-legend"><span>{caption||photos[id].title}</span>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6m0 6 7-7"/></svg>
      </span>
    </button>
    {open && <FullView id={id} caption={caption} close={()=>setOpen(false)}/>}
  </>;
}
