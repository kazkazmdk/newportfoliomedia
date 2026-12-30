"use client";
import {useEffect,useState} from "react";
import type {Size,View} from "./fit-measures";
import {scanPhotos,type Scan} from "./fit-volume";
import {Figure} from "./dress-studio";

type Props={front:View;profile:View;size:Size;items:string[];photos:Record<string,Blob>};

export function Preview({front,profile,size,items,photos}:Props){
  const [flip,invert]=useState(false);
  const [model,ready]=useState<Scan>();
  const [message,setMessage]=useState("");
  const {height,chest,waist,hips}=size;
  const refs=items.filter(id=>photos[id]).sort().join(",");
  useEffect(()=>{
    let cancelled=false;
    const cloth=Object.fromEntries(refs.split(",").filter(Boolean).map(id=>[id,photos[id]]));
    scanPhotos(front,profile,{height,chest,waist,hips},flip,cloth)
      .then(data=>{if(!cancelled){ready(data);setMessage("");}})
      .catch(error=>{if(!cancelled){ready(undefined);setMessage(error instanceof Error?error.message:"Impossible de lire les deux photos.");}});
    return ()=>{cancelled=true;};
  },[front,profile,height,chest,waist,hips,flip,refs,photos]);
  if(message)return <p role="alert" className="wt-alert">{message}</p>;
  if(!model)return <p className="wt-building" role="status">Reconstruction sur cet appareil…</p>;
  return <div className="wt-volume">
    <Figure items={items} scan={model}/>
    <p>Glissez pour tourner. Les côtés et le dos sont estimés. {refs?"Le centre de vos photos fournit un échantillon de tissu ou de couleur. ":""}La coupe et le tombé restent indicatifs.</p>
    <details>
      <summary>Comment la silhouette est-elle construite ?</summary>
      <p>Les deux photos donnent les contours du visage et les proportions du buste. Les tours validés ajustent les vêtements. Quand les contours se détachent, la vue de face affine aussi les bras et les mollets. La posture reste modélisée. Le vent simulé souffle à 18 km/h.</p>
      <p>Sur la photo de profil, votre nez pointe vers {model.facing>0?"la droite":"la gauche"}.</p>
      <button type="button" className="ed-text" onClick={()=>invert(old=>!old)}>Inverser le sens du profil</button>
    </details>
  </div>;
}
