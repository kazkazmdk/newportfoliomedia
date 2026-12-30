"use client";

import {A6} from "./a6";
import {useEffect, useRef, useState} from "react";
import {type ModeId, type RouteRecord, railSource} from "@penta/tripcost";
import {cityFr} from "@/lib/cities-fr";
import {crossingStatus, journeyQuotes, travelTiming, tripBudget} from "./budget";

const names = {train:"Train", car:"Voiture", flight:"Avion", ev:"Électrique", bus:"Bus", rideshare:"VTC"};
const minutes = (m:number) => m < 60 ? m+" min" : Math.floor(m/60)+" h "+String(m%60).padStart(2,"0");
const euros = (n:number) => n.toLocaleString("fr-FR",{maximumFractionDigits:2})+" €";
type Props = {route:RouteRecord; budget:URLSearchParams; people:number; preferred?:ModeId; edit:string};

export function Race(props:Props) {
  const {route,budget,preferred}=props;
  return <TravelClock key={route.id+"-"+budget.toString()+"-"+preferred} {...props}/>;
}

function TravelClock({route,budget,people,preferred="train",edit}:Props) {
  const {incomplete,missing}=crossingStatus(route,budget);
  const adjusted=tripBudget(route,budget);
  const {modes}=journeyQuotes(adjusted,budget,people);
  const {door,access,exit}=travelTiming(route,budget);
  const legs=budget.has("return") ? 2 : 1;
  const [mode,choose]=useState<ModeId>(preferred==="car" ? "train" : preferred);
  const first=modes.find(m=>m.mode===mode) ?? modes.find(m=>m.mode==="train")!;
  const car=modes.find(m=>m.mode==="car")!;
  const [a,b]=[door(first),door(car)], end=Math.max(a,b), early=Math.min(a,b);
  const [map,toggleMap]=useState(false);
  const a6=["paris-lyon","lyon-paris"].includes(route.from.slug+"-"+route.to.slug);
  const [time,seek]=useState(early);
  const [playing,play]=useState(false);
  const section=useRef<HTMLElement>(null);
  const delta=Math.abs(a-b);
  const cost=(m:typeof car)=>Math.round((budget.has("wear")?m.true_eur:m.cash_eur)*legs*100)/100;
  const diff=Math.round((cost(first)-cost(car))*100)/100;
  const saving=diff>0?"la voiture":({train:"le train",ev:"la voiture électrique",flight:"l’avion",rideshare:"le VTC",bus:"le bus",car:"la voiture"})[first.mode];
  const heading=cityFr(route.from.name)+" → "+cityFr(route.to.name);

  useEffect(()=>{
    if(!playing || !section.current)return;
    const stop=()=>play(false);
    const observer=new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)stop()});
    observer.observe(section.current);
    const reduce=matchMedia("(prefers-reduced-motion: reduce)");
    reduce.addEventListener("change",stop);
    document.addEventListener("visibilitychange",stop);
    const timer=setInterval(()=>seek(t=>Math.min(end,t+Math.max(1,Math.ceil(end/180)))),50);
    return ()=>{clearInterval(timer);observer.disconnect();reduce.removeEventListener("change",stop);document.removeEventListener("visibilitychange",stop);};
  },[playing,end]);
  useEffect(()=>{ if(playing && time===end) play(false); },[time,end,playing]);

  function jump(t:number){play(false);seek(t);}
  const row=(journey:typeof car)=>{
    const total=door(journey);
    const train=journey.mode==="train";
    const accessTime=access+(railSource(route)?.checkin??0);
    const leg=adjusted.train_minutes+accessTime+exit;
    const via=legs===2 && time>=leg;
    const step=via ? time-leg : time;
    const before=via ? exit+(railSource({...route,from:route.to,to:route.from})?.checkin??0) : accessTime;
    const after=via ? access : exit;
    const phase=time>=total ? "Arrivée" : time===0 ? "Départ" :
      train ? (via?"Retour · ":"")+(step<before ? "Accès et attente" : step<(via?total-leg:leg)-after ? "Dans le train" : "Après la gare")
        : "Encore "+minutes(total-time);
    return <div key={journey.mode} className="tc-track" data-vehicle={journey.mode}>
      <div><b>{names[journey.mode]}</b><span>{minutes(total)} · {euros(cost(journey))}</span></div>
      <div className="tc-road" aria-hidden="true">
        <i style={{width:Math.min(100,100*time/total)+"%"}}>
          <svg viewBox="0 0 64 42">
            <rect x="1" y="1" width="62" height="40" rx="14" fill="currentColor" stroke="#fff4dd" strokeWidth="2"/>
            {journey.mode==="flight" ? <path fill="white" d="M12 19h14L18 6h6l14 13h11q6 2 0 5H38L24 36h-6l8-12H12l-4 5H5l2-8-2-8h4Z"/> :
            <g fill="#fff">{train||journey.mode==="bus" ? <>
              <path d="M10 10h27q6 0 10 5l8 9q2 5-6 5H10Z" />
              <path d="M14 15h6m3 0h6m3 0h6m3 0 6 6" stroke="currentColor" strokeWidth="4"/>
            </> : <><path d="M9 22l6-3 8-8h15l8 8 8 3v7H9Z"/><path d="M19 19l5-6h5v6Zm13 0v-6h5l6 6Z" fill="currentColor"/></>}
            {[20,44].map(x=><circle key={x} cx={x} cy="29" r="4.5" stroke="currentColor" strokeWidth="2"/>)}</g>}
          </svg>
        </i>
      </div>
      <small>{phase}</small>
    </div>;
  };
  return <section className="tc-clock" ref={section} id="en-pratique" aria-label="Comparaison des temps de trajet">
    <div>
      <p className="tc-eyebrow">{heading} · {legs===2?"Aller-retour":"Aller"}</p>
      <h2>{incomplete ? "Il manque la traversée" : !delta ? "Arrivée à égalité" : minutes(delta)+" d’avance"}</h2>
      {incomplete ? <p>Indiquez {missing} pour comparer le trajet en voiture à une autre option.</p> : <>
        <p><b>{a===b ? "Même durée de porte à porte." : names[a<b?first.mode:"car"]+" en tête."}</b> {diff===0 ? "Même budget." : "Vous économisez "+euros(Math.abs(diff))+" avec "+saving+"."}</p>
        <div className="tc-switch" role="group" aria-label="Comparer avec la voiture">
          {modes.filter(q=>q.mode!=="car").map(q=><button type="button" aria-pressed={q.mode===first.mode} key={q.mode}
            onClick={()=>{choose(q.mode);jump(Math.min(b,door(q)));}}>{names[q.mode]}</button>)}
        </div>
        <p className="tc-assumption">Prix estimés · {people} voyageur{people>1?"s":""} · {budget.has("wear")?"usure comprise":"hors usure"}. {first.mode==="train" ? "Accès et sortie de gare inclus." : ""}</p>
      </>}
      <a href={edit} className="ed-text">{incomplete?"Compléter la traversée":"Modifier les tarifs et les durées"}</a>
    </div>
    {!incomplete && <div className="tc-clock-board">
      <div className="tc-clock-time"><b>{minutes(time)}</b> depuis le départ{legs===2?" · hors séjour":""}</div>
      {a6 && <button type="button" className="tc-map-toggle" aria-pressed={map} onClick={()=>toggleMap(!map)}>{map?"Revenir aux deux trajets":"Suivre la voiture sur l’A6"}</button>}
      {a6 && map ? <A6 reverse={route.from.slug==="lyon"} progress={Math.min(1,time/b)} round={legs===2} km={route.km}/> : <>{row(first)}{row(car)}</>}
      <div className="tc-clock-controls">
        <button type="button" className={playing?"":"tc-play"} onClick={()=>{if(!playing && (time===early || time===end))seek(0);play(!playing);}}>{playing?"Ⅱ Pause":time>0 && time!==early && time!==end?"Suite":"Départ"}</button>
        <input aria-label="Temps écoulé" type="range" min={0} max={end} value={time} aria-valuetext={minutes(time)} onChange={e=>jump(Number(e.target.value))}/>
        <button type="button" onClick={()=>jump(early)}>1ʳᵉ arrivée</button>
      </div>
      <small>{map?"Tracé indicatif, à vitesse moyenne constante. Ne pas utiliser pour la navigation.":"Déplacez le curseur pour comparer les durées de porte à porte."}</small>
    </div>}
  </section>;
}
