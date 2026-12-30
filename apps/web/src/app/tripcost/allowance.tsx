"use client";
import {useState} from "react";
import {clockMinutes,schedule} from "./components/deadline";
import {SaveNote} from "@/components/edition/save-note";
import {SaveCase} from "@/components/edition/saved";
const money=(n:number)=>n.toLocaleString("fr-FR",{maximumFractionDigits:2})+" €";
type Quote={label:string;minutes:number;total:number;missing:boolean};
type Props={route:string;shift:number;path:string;query:string;people:number;roundTrip:boolean;quotes:Quote[]};
export function Allowance({route,shift,path,query,people,roundTrip,quotes}:Props){
  const search=new URLSearchParams(query);
  const [cap,setCap]=useState(search.get("cap")??"");
  const [arrive,setArrive]=useState(search.get("arrive")??"");
  const [start,setStart]=useState(search.get("startAt")??"");
  const [margin,setMargin]=useState(search.get("margin")??"15");
  const end=clockMinutes(arrive);
  const begin=clockMinutes(start);
  const parsed=Number(cap.replace(",","."));
  const valid=/^\d+(?:[,.]\d{1,2})?$/.test(cap)&&parsed>0&&parsed<=100000;
  const cents=Math.round(parsed*100);
  if(valid)search.set("cap",String(parsed));
  else search.delete("cap");
  search.set("travellers",String(people));
  const options=quotes.filter(q=>!q.missing);
  const within=options.filter(q=>Math.round(q.total*100)<=cents*people);
  const mode=roundTrip?"Aller-retour":"Aller simple";
  const plan=end===null?null:schedule(quotes,people,valid?cents:null,end,begin,shift,Number(margin));
  search.delete("startAt");
  search.delete("arrive");
  search.delete("margin");
  if(plan){
    search.set("arrive",arrive);
    search.set("margin",margin);
    if(begin!==null)search.set("startAt",start);
  }
  const time=plan?" · Arrivée à "+arrive+" · Marge de "+margin+" min"+(begin!==null?" · Départ possible à partir de "+start:""):"";
  const rows=quotes.map((q,i)=>{
    const row=plan?.rows[i];
    return q.label+" · "+(q.missing?"traversée à compléter":money(q.total/people)+" par personne"+
      (row?" · partir à "+row.label+" au plus tard"+(row.late?" · trop tôt":"")+(row.over?" · hors budget":""):""));
  });
  const detail=mode+time+" · "+people+" pers."+(valid?" · Plafond de "+money(parsed)+" par personne":"");
  return <section className="tc-budget in-section" id="mon-budget">
    <div className="in-stack">
      <p className="in-kicker">{route} · {mode}</p>
      <h2>À quelle heure partir ?</h2>
      <label>Mon plafond en euros
        <input type="text" inputMode="decimal" value={cap} maxLength={9} placeholder="Ex. 65" onChange={event=>setCap(event.target.value.trim())}/>
      </label>
      <div data-nosnippet="" aria-live="polite">{!cap?"Indiquez le montant disponible par personne pour le trajet complet.":
        !valid?"Indiquez un montant entre 0,01 € et 100 000 € avec deux décimales au maximum.":
        !options.length?"Renseignez la traversée pour calculer le coût complet.":
        within.length?"Dans votre budget · "+within.map(q=>q.label).join(", ")+".":"Aucune option chiffrée ne rentre dans votre budget."}</div>
      <div className="tc-hours">
        <label>Arriver avant<input type="time" value={arrive} onChange={event=>setArrive(event.target.value)}/></label>
        <label>Marge à l’arrivée<select value={margin} onChange={event=>setMargin(event.target.value)}>
          {[0,15,30,45,60].map(n=><option key={n} value={n}>{n} min</option>)}</select></label>
      </div>
      {plan&&<label>Départ possible dès <small>Facultatif · le jour de l’arrivée</small>
        <input type="time" value={start} onChange={event=>setStart(event.target.value)}/></label>}
      <small>Horaires locaux à l’aller, hors changement d’heure. Le calcul part des durées estimées de porte à porte. Vérifiez le trafic et les horaires réels avant de réserver.</small>
      {(!cap||valid)&&<SaveCase site="tripcost" name={route} detail={detail} label="Garder mon trajet"
        lines={rows}
        url={path+"?"+search.toString()+"#mon-budget"}/>}
      {plan&&(!cap||valid)&&<SaveNote title={"TripCost · "+route} lines={[detail,...rows,"Départs limites estimés à l’aller. Vérifiez les horaires réels et le trafic."]} label="Télécharger mon plan de départ"/>}
    </div>
    <div data-nosnippet="" className="tc-margins" aria-live="polite">
      {plan&&(!cap||valid)&&<p className="tc-takeoff">{plan.choice?
        <><small>{quotes.length>1?"Le moins cher dans vos limites":"Heure limite de départ"}</small>
          <b>{plan.choice.quote.label} · {plan.choice.label}</b>{money(plan.choice.quote.total/people)} par personne · {mode.toLowerCase()}</>
        :options.length?"Aucun trajet chiffré ne respecte toutes vos contraintes.":"Complétez la traversée pour calculer votre départ."}</p>}
      <strong>{valid?"Écart par personne":"Coût par personne"}</strong>
      {quotes.map((q,i)=>{
        const row=plan?.rows[i];
        const remaining=cents*people-Math.round(q.total*100);
        const delta=Math.abs(remaining/people)/100;
        return <div key={q.label}><b>{q.label}{row&&!q.missing&&<small>Départ au plus tard<br/>{row.label}{row.late?" · trop tôt":""}</small>}</b>
          <span>{q.missing?"Traversée à compléter":!valid?money(q.total/people):remaining===0?"Budget exact":
            (remaining>0?"Reste ":"Dépassement de ")+(delta<.01?"moins de 0,01 €":money(delta))}</span></div>;
      })}
      <a className="ed-text" href="#tarifs">Ajuster mes frais →</a>
    </div>
  </section>;
}
