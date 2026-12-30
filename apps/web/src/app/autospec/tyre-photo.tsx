"use client";
import {useEffect,useState} from "react";
import type {VehicleIdentity} from "@penta/autospec";
import {vehicleUrl} from "@penta/autospec";

export function tyreSize(value:string){
  const found=/^(\d{3})\s*\/\s*(\d{2})\s*(Z?R)\s*(\d{2})(?:\s+\d{2,3}[A-Z](?:\s+XL)?)?$/i.exec(value.trim());
  return found?found[1]+"/"+found[2]+found[3].toUpperCase()+found[4]:"";
}

export function TyrePhoto({vehicle,reading}:{vehicle:VehicleIdentity;reading?:string}){
  const [image,show]=useState("");
  const [message,alert]=useState("");
  const [zoom,scale]=useState(1);
  const [value,setValue]=useState(reading??"");
  const [front,choose]=useState(true);
  useEffect(()=>{
    if(!image)return;
    const forget=()=>{show("");scale(1);URL.revokeObjectURL(image);};
    window.addEventListener("pagehide",forget);
    return ()=>{window.removeEventListener("pagehide",forget);URL.revokeObjectURL(image);};
  },[image]);
  function read(input:HTMLInputElement){
    const file=input.files?.[0];
    input.value="";
    if(!file)return;
    alert("");show("");scale(1);setValue("");
    if(!/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type)||file.size>15000000){
      alert("Choisissez une photo JPEG, PNG ou WebP de moins de 15 Mo.");return;
    }
    show(URL.createObjectURL(file));
  }
  const normalized=tyreSize(value);
  const reference=front?vehicle.tyres.front:vehicle.tyres.rear;
  const match=!!normalized&&normalized===tyreSize(reference);
  return <details className="as-reader as-scan" id="mon-pneu">
    <summary>Comparer mon pneu à partir d’une photo</summary>
    <div className="in-stack">
      <p>Véhicule à l’arrêt, cadrez le marquage sur le flanc. Agrandissez la photo et recopiez les trois nombres. L’image reste sur cet appareil.</p>
      <div className="in-actions">
        <label>Prendre une photo<input type="file" capture="environment" accept="image/*" aria-label="Photographier mon pneu" onChange={e=>read(e.currentTarget)}/></label>
        <label>Importer<input type="file" accept="image/*" aria-label="Importer la photo du pneu" onChange={e=>read(e.currentTarget)}/></label>
      </div>
      {message&&<p role="alert">{message}</p>}
      {image&&<>
        <div className="as-crop" tabIndex={0} role="region" aria-label="Photo du flanc à parcourir">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt="Mon pneu" src={image} style={{width:zoom*100+"%"}} onError={()=>{show("");alert("Image illisible. Vous pouvez saisir le marquage directement.");}}/>
        </div>
        <label>Agrandir × {zoom}<input type="range" min="1" max="4" step=".5" value={zoom} onChange={e=>scale(+e.target.value)}/></label>
        <button type="button" className="ed-text" onClick={()=>{show("");scale(1);}}>Effacer la photo du pneu</button>
      </>}
      <div className="as-reading">
        <label>Essieu<select value={front?"avant":"arrière"} onChange={e=>choose(e.target.value==="avant")}><option>avant</option><option>arrière</option></select></label>
        <label>Marquage lu<input type="text" value={value} autoComplete="off" maxLength={25} onChange={e=>setValue(e.target.value)} placeholder="205/55 R16"/></label>
      </div>
      <div data-nosnippet="" aria-live="polite">
        <strong>Référence {front?"avant":"arrière"} · {reference}</strong>
        {value.trim()&&<p>{!normalized?"Recopiez le format 205/55 R16.":match?"Dimensions identiques à cette fiche. Vérifiez aussi l’homologation et les indices de charge et de vitesse.":"Marquage différent. Faites confirmer la monte par le constructeur avant d’utiliser une valeur de pression."}</p>}
      </div>
      {front&&normalized&&!normalized.includes("ZR")&&<a className="ed-text" href={vehicleUrl(vehicle,"tyres")+"?tyre="+encodeURIComponent(normalized)+"#en-pratique"}>Reporter le relevé sur la fiche avant →</a>}
      <small>La pression à froid dépend de la charge. Lisez la consigne sur l’étiquette du véhicule.</small>
    </div>
  </details>;
}
