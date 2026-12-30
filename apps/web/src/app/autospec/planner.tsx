"use client";
import {useState} from "react";
import type {VehicleIdentity} from "@penta/autospec";
import {eventFile,localDate,maintenanceDate} from "./calendar";
import {services} from "./service-names";
const format=(s:string)=>s.split("-").reverse().join("/");
const km=(n:number)=>n.toLocaleString("fr-FR")+" km";

export function Planner({v,topic,reading,last}:{v:VehicleIdentity;topic?:string;reading?:number;last?:number}){
  const [picked,choose]=useState(topic);
  const item=v.services.find(s=>s.id===picked)??v.services[0];
  const [date,setDate]=useState("");
  const [then,setThen]=useState<string|undefined>();
  const [now,setNow]=useState<string|undefined>();
  if(!item)return null;
  const old=then??(item.id==="oil"?String(last??""):"");
  const current=now??String(reading??"");
  const today=date?localDate(new Date()):"";
  const complete=!!(date&&old&&current);
  const result=complete&&/^\d{1,7}$/.test(old)&&/^\d{1,7}$/.test(current)?
    maintenanceDate(date,today,Number(old),Number(current),item.interval_months,item.interval_km):null;
  const title=v.make+" "+v.model+" · "+v.variant;
  const name=services[item.id]??item.name;
  function download(){
    if(!result)return;
    const message="Échéance estimée au "+format(result.date)+" ou à "+km(result.nextKm)+". Vérifiez le carnet constructeur et la première limite atteinte.";
    const file=eventFile(result.reminder,"Prévoir · "+name+" · "+title,message,new Date(),crypto.randomUUID());
    const link=document.createElement("a");
    link.href=URL.createObjectURL(new Blob([file],{type:"text/calendar;charset=utf-8"}));
    link.download="AutoSpec-"+item.id+".ics";
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  return <section className="as-planner in-section in-split" id="agenda" data-nosnippet="">
    <div className="in-stack">
      <p className="in-kicker">{title}</p>
      <h2>Quand prendre rendez-vous ?</h2>
      <label>Intervention à prévoir<select value={item.id} onChange={event=>{choose(event.target.value);setDate("");setThen(undefined);}}>
        {v.services.map(s=><option key={s.id} value={s.id}>{services[s.id]??s.name}</option>)}
      </select></label>
      <label>Date de la dernière intervention<input type="date" min="1950-01-01" value={date} onChange={event=>setDate(event.target.value)}/></label>
      <div className="as-odometers">
        <label>Km sur la facture<input inputMode="numeric" maxLength={7} placeholder="Ex. 25000" value={old} onChange={event=>setThen(event.target.value)}/></label>
        <label>Km aujourd’hui<input inputMode="numeric" maxLength={7} placeholder="Ex. 32200" value={current} onChange={event=>setNow(event.target.value)}/></label>
      </div>
    </div>
    <div className="as-stub in-stack" aria-live="polite">
      <p className="in-kicker">{name} · {km(item.interval_km)} ou {item.interval_months} mois</p>
      {result?<>
        <strong>{result.reached?"Échéance atteinte":format(result.date)}</strong>
        <p>{result.reached?"Faites vérifier ce point dès maintenant.":result.basis==="km"?"À votre rythme depuis la facture, le kilométrage devrait être atteint en premier.":"Le délai du carnet sert de limite."}</p>
        <div className="in-row">Date limite indicative <b>{format(result.calendar)}</b></div>
        <div className="in-row">Compteur à surveiller <b>{km(result.nextKm)}</b></div>
        {!result.reached&&<>
          <small>{result.projection?"Projection linéaire selon les deux relevés.":"Sans deux relevés espacés de sept jours avec un kilométrage en hausse, seule la limite en mois donne une date."} Il reste {km(result.left)}. Retenez la première limite atteinte.</small>
          <button type="button" className="ed-action" onClick={download}>Ajouter à mon agenda · {format(result.reminder)}</button>
          <small>Fichier .ics à importer. Le rappel est placé jusqu’à 14 jours avant l’échéance estimée.</small></>}
      </>:<p>{complete?"Vérifiez la date et les kilométrages entiers de 0 à 2 000 000 km. Le compteur actuel doit être au moins égal au relevé de la facture.":"Reprenez la date et le compteur de votre dernière facture. Le calcul compare la limite en mois et le kilométrage prévu, puis prépare un rappel."}</p>}
      <small>Intervalles indicatifs. La version, les conditions d’usage et le carnet du constructeur priment.</small>
    </div>
  </section>;
}
