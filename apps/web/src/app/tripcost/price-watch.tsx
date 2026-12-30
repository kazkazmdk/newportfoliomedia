"use client";
import {useEffect,useState} from "react";
type Station={kind:string;price:number;date:string;address:string;id:string};
type Fare={from:string;to:string;min:number;max:number;brand:string};
type RecordSet<T>={items:T;checked:number;archived?:boolean};
type Feed={fuel?:RecordSet<Station[]>;rail?:RecordSet<{effective:string;updated:string;rows:Fare[]}>};
type Alarm={kind:string;below:number};
const euro=(n:number)=>n.toLocaleString("fr-FR",{minimumFractionDigits:3,maximumFractionDigits:3})+" €/L";
const stamp=(time:number|string)=>new Date(time).toLocaleString("fr-FR",{dateStyle:"short",timeStyle:"short",timeZone:"Europe/Paris"});
export function PriceWatch({from,to,city,litres,apply,selected}:{from:string;to:string;city:string;litres:number;apply:(value:number)=>void;selected:number}){
  const key="penta.tripcost.price.v1."+from+"."+to;
  const [data,set]=useState<Feed|null>(null);
  const [open,activate]=useState(false);
  const [refresh,check]=useState(0);
  const [kind,pick]=useState("e10");
  const [limit,edit]=useState("");
  const [alarm,setAlarm]=useState<Alarm|null>(null);
  const [notice,inform]=useState("");
  const [pending,wait]=useState(false);
  useEffect(()=>{
    try{
      const saved=JSON.parse(localStorage.getItem(key)??"null");
      if(saved&&["e10","gazole"].includes(saved.kind)&&Number.isFinite(saved.below)&&saved.below>0&&saved.below<=10){
        pick(saved.kind);edit(String(saved.below).replace(".",","));setAlarm(saved);activate(true);
      }
    }catch{inform("La mémorisation des alertes est indisponible.");}
  },[key]);
  useEffect(()=>{
    if(!open)return;
    const controller=new AbortController();
    async function read(){
      if(controller.signal.aborted)return;
      wait(true);
      try{
        const response=await fetch("/api/prices?"+new URLSearchParams({city:from,to}),{signal:controller.signal,cache:"no-store"});
        if(!response.ok)throw Error();
        const value=await response.json();
        if(!controller.signal.aborted)set(value);
      }catch{if(!controller.signal.aborted)set(null);}
      finally{if(!controller.signal.aborted)wait(false);}
    }
    void read();
    const timer=alarm?window.setInterval(()=>void read(),1800000):null;
    return ()=>{controller.abort();if(timer!==null)window.clearInterval(timer);};
  },[from,to,open,refresh,alarm]);
  const canWatch=/^\d{1,2}([,.]\d{1,3})?$/.test(limit)&&Number(limit.replace(",","."))>0&&Number(limit.replace(",","."))<=10;
  const fuel=data?.fuel,rail=data?.rail;
  const readings=fuel?.items??[];
  const eligible=(v:Station)=>!fuel?.archived&&Date.now()-Date.parse(v.date)<=168*3600000;
  const stations=readings.filter(x=>x.kind===kind&&eligible(x));
  const meet=alarm&&readings.find(x=>x.kind===alarm.kind&&eligible(x)&&x.price<=alarm.below);
  function save(next:Alarm|null){
    try{
      if(next)localStorage.setItem(key,JSON.stringify(next));else localStorage.removeItem(key);
      setAlarm(next);inform(next?"Alerte activée pour ce trajet.":"Alerte supprimée.");
    }catch{inform("Impossible d’enregistrer ce seuil dans ce navigateur.");}
  }
  return <section className="in-section in-split tc-watch" id="prix-releves">
    <div className="in-stack">
      <p className="in-kicker">{city} · 10 km autour du centre</p>
      <h2>À quel prix faire le plein ?</h2>
      <p>Consultez les prix déclarés en station. Reportez un prix dans le calcul ou fixez une alerte sur le litre de carburant.</p>
      <button type="button" className="ed-action" disabled={pending} onClick={()=>{activate(true);check(n=>n+1);}}>{pending?"Consultation en cours…":open?"Actualiser les relevés":"Consulter les prix officiels"}</button>
      {open&&<div className="in-stack tc-threshold" data-nosnippet="">
        <label>Carburant à suivre<select value={kind} onChange={e=>pick(e.target.value)}><option value="e10">SP95-E10</option><option value="gazole">Gazole</option></select></label>
        <label>Alerte à ce prix ou moins (€/L)<input value={limit} maxLength={6} placeholder="Ex. 1,85" inputMode="decimal" onChange={e=>edit(e.target.value)}/></label>
        <div className="in-actions"><button className="ed-action" type="button" disabled={!canWatch} onClick={()=>save({kind,below:Number(limit.replace(",","."))})}>{alarm?"Actualiser mon seuil":"Activer mon alerte"}</button>
          {alarm&&<button type="button" className="ed-text" onClick={()=>save(null)}>Supprimer mon alerte</button>}</div>
        <small>Seuil privé dans ce navigateur. Alerte sur cette page, à son ouverture et toutes les 30 minutes quand elle reste ouverte. Aucun courriel envoyé.</small>
        <div role="status">{notice}</div>
        {alarm&&<div role="status" className="tc-bell"><b>{alarm.kind==="e10"?"SP95-E10":"Gazole"} · {euro(alarm.below)}</b>
          <p>{pending?"Vérification…":meet?"Seuil atteint · "+euro(meet.price)+" · "+meet.address:
          readings.some(s=>s.kind===alarm.kind&&eligible(s))?"Aucun prix relevé sous ce seuil ou à ce prix.":"Pas de prix récent pour vérifier l’alerte."}</p></div>}
      </div>}
      <small>DGCCRF · Ministère de l’Économie. Prix déclarés depuis sept jours au plus, sur un échantillon de 100 stations maximum. Vérifiez le tarif sur place.</small>
      <a className="ed-text" target="_blank" rel="noreferrer" href="https://data.economie.gouv.fr/explore/dataset/prix-des-carburants-en-france-flux-instantane-v2/">Données et licence des prix à la pompe ↗</a>
    </div>
    <div className="tc-counter in-stack" aria-live="polite">
      <h3>{open?(kind==="e10"?"SP95-E10":"Gazole")+" · "+city:"De la pompe au budget"}</h3>
      {!open?<p>Vous prévoyez environ {litres.toLocaleString("fr-FR",{maximumFractionDigits:1})} L. Une différence de 10 centimes par litre représente {(litres*.1).toLocaleString("fr-FR",{maximumFractionDigits:2})} € sur ce trajet.</p>:<>
        {pending?<p>Recherche des dernières déclarations…</p>:!stations.length?<p role="status">Aucune station récente disponible pour ce carburant. Le calcul conserve votre tarif.</p>:<>
          <small>Dernière consultation · {stamp(fuel!.checked)} (Paris)</small>
          {stations.slice(0,3).map(row=><div className="tc-station" key={row.id}>
            <strong>{euro(row.price)}</strong>
            <p>{row.address}</p><small>Relevé le {stamp(row.date)}</small>
            <button type="button" className="ed-text" disabled={row.price===selected} onClick={()=>apply(row.price)}>{row.price===selected?"Prix retenu dans le calcul":"Utiliser ce prix"}</button>
          </div>)}
        </>}
        {to&&!pending&&<div className="tc-rail">
          <h3>Barème SNCF · 2ᵉ classe</h3>
          {rail?.items.rows.length?<><p>Tarif normal{rail.items.effective?" à partir du "+rail.items.effective:""}. Fourchette publiée par gare. Vérifiez les billets disponibles pour vos dates.</p>
          {rail.items.rows.map((row,i)=><div key={i}><b>{row.min} à {row.max} € · {row.brand}</b><small>{row.from} → {row.to}</small></div>)}
          <small>Source mise à jour le {stamp(rail.items.updated)} · SNCF Voyageurs · ODbL</small></>:<p>Aucun barème exploitable pour ces gares. Les prix de simulation restent indicatifs.</p>}
          <a className="ed-text" href="https://data.sncf.com/explore/dataset/tarifs-tgv-inoui-ouigo/" target="_blank" rel="noreferrer">Source SNCF et conditions ↗</a>
        </div>}
      </>}
    </div>
  </section>;
}
