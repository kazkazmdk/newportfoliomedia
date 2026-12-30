"use client";
import {useState,useSyncExternalStore} from "react";
import type {Site} from "@/lib/search-copy";

const shelf:Record<Site,string>={
  fixcode:"Mes appareils et interventions",autospec:"Mes véhicules",wearthere:"Mes valises et tenues",
  chargematch:"Mes kits et branchements",tripcost:"Mes trajets et budgets",
};
type Entry={name:string;detail:string;url:string;lines?:string[]};
type RecordItem=Entry & {time:number};
const key=(site:Site)=>"penta."+site+".saved.v1";
const event="penta:saved";
const limit=12;
function subscribe(refresh:()=>void){
  const events=["storage",event,"pageshow"];
  events.forEach(name=>window.addEventListener(name,refresh));
  return ()=>events.forEach(name=>window.removeEventListener(name,refresh));
}
function value(site:Site){
  try{return localStorage.getItem(key(site))??"";}catch{return "";}
}
function safe(site:Site,url:string){
  try{
    const path=new URL(url,location.origin);
    return path.origin===location.origin && path.pathname.startsWith("/"+site+"/") && url.startsWith("/"+site+"/") && url.length<5000;
  }catch{return false;}
}
function read(site:Site,raw=value(site)):RecordItem[]{
  try{
    const items:RecordItem[]=JSON.parse(raw);
    return items.filter(row=>row && typeof row.name==="string" && typeof row.detail==="string" && Number.isSafeInteger(row.time) &&
      typeof row.url==="string" && safe(site,row.url) && (row.lines===undefined||Array.isArray(row.lines)&&row.lines.every(v=>typeof v==="string"))).slice(0,limit);
  }catch{return [];}
}
function write(site:Site,items:RecordItem[]){
  try{
    if(items.length)localStorage.setItem(key(site),JSON.stringify(items.slice(0,limit)));
    else localStorage.removeItem(key(site));
    window.dispatchEvent(new Event(event));
    return true;
  }catch{return false;}
}
function useList(site:Site){
  const raw=useSyncExternalStore(subscribe,()=>value(site),()=>"");
  return read(site,raw);
}
export function SaveCase({site,name,detail,url,lines,label}:{site:Site;label:string}&Entry){
  const rows=useList(site);
  const [failed,error]=useState(false);
  const same=(r:RecordItem)=>r.url===url&&r.name===name&&r.detail===detail&&JSON.stringify(r.lines)===JSON.stringify(lines);
  const saved=rows.some(same);
  function save(){
    const items=read(site).filter(r=>!same(r));
    error(!safe(site,url)||!write(site,[{name,detail,url,lines,time:Date.now()},...items]));
  }
  return <div data-nosnippet="" className="ed-save">
    <button className="ed-stash" type="button" onClick={save} disabled={saved}>
      <svg viewBox="0 0 20 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="17" height="20" aria-hidden="true">
        <path d="M3 2h14v19l-7-5-7 5z"/>{saved&&<path d="m6 9 3 3 5-6"/>}
      </svg>{saved?"Enregistré sur cet appareil":label}
    </button>
    <small aria-live="polite">{failed?"Enregistrement indisponible. Vérifiez le stockage du navigateur.":saved?
      <a href="#mes-selections" onClick={()=>document.getElementById("mes-selections")?.setAttribute("open","")}>{shelf[site]} ↑</a>:site==="wearthere"?"Sur cet appareil, sans photos ni mensurations.":site==="fixcode"&&lines?"Référence, réponses et notes sur cet appareil uniquement.":"Sur cet appareil uniquement."}</small>
  </div>;
}

export function SavedList({site}:{site:Site}){
  const rows=useList(site);
  const [error,setError]=useState(false);
  if(!rows.length)return null;
  return <div data-nosnippet=""><details className="ed-shelf" id="mes-selections">
    <summary><b>{shelf[site]} · {rows.length}</b><span>Dernier ajout · {rows[0].name}</span></summary>
    <div>
      <p>Les {limit} derniers enregistrements restent dans ce navigateur. Les calculs peuvent évoluer à la réouverture.</p>
      <ul>{rows.map(row=><li key={row.time}>
        <div>
          <small>{new Date(row.time).toLocaleDateString("fr-FR")}</small>
          <strong>{row.name}</strong><p>{row.detail}</p>
          {!!row.lines?.length&&<details><summary>{site==="fixcode"?"Relire le relevé":"Voir le détail"}</summary>
            {row.lines.map((s,i)=><p key={i}>{s}</p>)}</details>}
        </div>
        <a href={row.url}>{site==="fixcode"&&row.lines?"Revoir le guide":"Rouvrir"} →</a>
        <button type="button" aria-label={"Supprimer · "+row.name} onClick={()=>setError(!write(site,read(site).filter(r=>r.time!==row.time)))}>Supprimer</button>
      </li>)}</ul>
      {error&&<p role="alert">Impossible de modifier le stockage du navigateur.</p>}
    </div>
  </details></div>;
}
