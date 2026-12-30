"use client";

import {PriceWatch} from "./price-watch";
import {localShift} from "./components/deadline";
import {Allowance} from "./allowance";
import { Race } from "./components/race";
import { MotionGuide } from "@/components/edition/motion-guide";
import { railSource, routeCosts, sanitizeTravellers, timeValueBreakEven, type RouteRecord } from "@penta/tripcost";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Icon } from "@/components/edition";
import { Feedback } from "@/components/feedback";
import { NextAction } from "@/components/next-action";
import { budgetParams, tripBudget, splitRoadCost, journeyQuotes, travelTiming, crossingStatus } from "./components/budget";
import { SaveNote } from "@/components/edition/save-note";
import { Photo } from "@/components/edition/photo";
import type { PhotoId } from "@/components/edition/photos";
import { Reference } from "@/components/edition/reference";
import { Journey } from "./components/journey";
import { cityFr } from "@/lib/cities-fr";
import { RouteMap } from "./components/route-map";

const labels = {car:"Voiture",ev:"Électrique",train:"Train",bus:"Bus",flight:"Avion",rideshare:"VTC"};
const evidence = {LIVE:"En direct",RECENT_SNAPSHOT:"Relevé récent",STATIC_REFERENCE:"Valeur de référence",DERIVED:"Calcul",HEURISTIC:"Estimation"};
const money = (n:number) => n.toLocaleString("fr-FR",{maximumFractionDigits:2})+" €";
const duration = (m:number) => m < 60 ? `${m} min` : `${Math.floor(m/60)} h ${String(m%60).padStart(2,"0")}`;

export function RouteCompare({route,initialTravellers,driving=false}: {route:RouteRecord;initialTravellers?:number;driving?:boolean}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const travellers = sanitizeTravellers(params.get("travellers") ?? initialTravellers,2);
  const [map,setMap] = useState(false);
  const budget = budgetParams(params);
  budget.set("travellers",String(travellers));
  const adjusted = tripBudget(route,budget);
  const {fuel_eur_per_l:fuel,parking_eur:parking} = adjusted;
  const {crosses:channel, fareMissing, timeMissing, incomplete, pending, missing} = crossingStatus(route, budget);
  const ferry=Number(budget.get("ferry"));
  const tolls=Number(budget.get("tolls") ?? route.tolls_eur);
  const {door,trainDelta,checkinDelta,delay,back,access,exit}=travelTiming(route,budget);
  const oneWay=new URLSearchParams(budget);
  oneWay.delete("return");
  const outboundTime=travelTiming(route,oneWay).door;
  const wear = budget.has("wear");
  const factor = budget.has("return") ? 2 : 1;
  const total = (n:number) => money(n*factor);
  function updateBudget(key:string,value:number) {
    const next = new URLSearchParams(budget);
    if (!Number.isFinite(value)) next.delete(key);
    else if ((key==="wear" || key==="return" || key==="train") && !value) next.delete(key);
    else next.set(key,String(value));
    router.replace(pathname+"?"+next.toString(),{scroll:false});
  }
  const {modes,best,outbound,inbound} = journeyQuotes(adjusted,budget,travellers);
  const car = modes.find(m => m.mode === "car")!;
  const timetable=railSource(route);
  const train = modes.find(m => m.mode === "train");

  const fastest = [...modes].sort((a,b) => door(a)-door(b))[0];
  const price = (m:typeof car) => wear ? m.true_eur : m.cash_eur;
  const byPrice = [...modes].sort((a,b) => Number(pending(a.mode))-Number(pending(b.mode)) || price(a)-price(b));
  const max = Math.max(...modes.filter(m=>!pending(m.mode)).map(price),1);
  const timeLabel = (m:typeof car) => pending(m.mode) && timeMissing ? "À préciser" : duration(door(m));
  const priceLabel = (m:typeof car) => pending(m.mode) && fareMissing ? "À chiffrer" : total(price(m));
  const summary = driving ? car : modes.find(m => m.mode === best)!;
  const table = !train ? [] : Array.from({length:6},(_,i)=>{
    const quotes=journeyQuotes(adjusted,budget,i+1).modes;
    return {travellers:i+1,carCash:quotes.find(m=>m.mode==="car")!.cash_eur,
      ev:quotes.find(m=>m.mode==="ev"),trainCash:quotes.find(m=>m.mode==="train")!.cash_eur};
  });
  const be = train && timeValueBreakEven({...train,minutes_door:door(train)/factor},{...car,minutes_door:door(car)/factor});
  const costs = routeCosts(adjusted);
  const groups = travellers === 1 ? "1 voyageur" : `${travellers} voyageurs`;
  const base = `/tripcost/${route.from.slug}/to/${route.to.slug}`;
  const lyon = route.from.slug === "paris" && route.to.slug === "lyon";
  const stationPhotos:Partial<Record<string,[PhotoId,string]>>={
    "paris-marseille":["trip-405","Marseille Saint-Charles · Arrivée sous la grande halle"],
    "marseille-paris":["trip-402","Marseille Saint-Charles · Quai de départ"],
    "paris-london":["trip-19","Paris Nord · Quais Eurostar"],
    "london-paris":["trip-18","Londres St Pancras · Hall des départs"],
    "paris-lyon":["trip-32","Départ de Paris Gare de Lyon"],
    "lyon-paris":["trip-30","Arrivée à Paris Gare de Lyon"],
    "paris-lille":["trip-9","Lille-Europe · Vérifiez la gare d’arrivée sur votre billet"],
    "lille-paris":["trip-9","Lille-Europe · Vérifiez la gare de départ sur votre billet"]
  };
  const station=stationPhotos[route.from.slug+"-"+route.to.slug];
  const consumption = adjusted.fuel_l_per_100;
  const litres = route.km / 100 * consumption * factor;
  const carFuel = Math.round(route.km / 100 * (consumption * fuel));
  const split = fareMissing ? [] : splitRoadCost(price(car)*factor,travellers);
  const sharing = split.map(s=>s.count+" × "+money(s.amount)).join(" + ");
  const petrol = litres.toLocaleString("fr-FR",{maximumFractionDigits:1})+" L";
  const fareLimit=price(car)/travellers;
  const difference=train ? (price(train)-price(car))*factor : 0;
  const minutes=train ? door(car)-door(train) : 0;
  const takeaway=incomplete ? `Il manque ${missing}.`
    : train ? `${minutes>0 ? "Le train vous fait gagner "+duration(minutes) : minutes<0 ? "La voiture vous fait gagner "+duration(-minutes) : "Les deux trajets prennent autant de temps"}. ${Math.abs(difference)<0.005 ? "Le budget est identique." : (difference>0 ? "En voiture, vous économisez " : "En train, vous économisez ")+money(Math.abs(difference))+(travellers>1 ? " pour le groupe." : ".")}`
    : `En voiture, comptez ${duration(door(car))} de porte à porte et ${total(price(car)/travellers)} par personne.`;
  const rows = incomplete ? [
    ["Ferry ou navette",fareMissing ? "Prix à saisir" : total(ferry)],["Temps en plus",timeMissing ? "À préciser" : duration(delay*factor)],
    ["Voiture · "+groups,fareMissing ? "À compléter" : total(price(car))],
    train ? ["Train · "+groups,total(price(train))] : ["Carburant", total(carFuel)]
  ] : driving ? [
    ["Carburant",total(carFuel)],[channel?"Péages et traversée":"Péages",total(adjusted.tolls_eur)],["Stationnement",money(parking)],["Par personne",total(price(car)/travellers)]
  ] : [
    ["Le plus rapide",labels[fastest.mode]+" · "+duration(door(fastest))],
    [labels[best]+" · par pers.",total(price(summary)/travellers)],
    [best==="car"&&train?"Train · par pers.":"Voiture · par pers.",total(price(best==="car"&&train ? train : car)/travellers)],
    ["Pour "+groups,labels[best]+" · "+total(price(summary))],
  ];
  function resize(value:number) {
    const next = new URLSearchParams(params.toString());
    next.set("travellers",String(value));
    router.replace(pathname+"?"+next.toString(),{scroll:false});
  }
  return <main data-page-title={cityFr(route.from.name)+" → "+cityFr(route.to.name)+(driving?" · Frais de route":" · Comparatif")}>
    <section className="tc-poster">
      <div className="tc-title">
        <div>
          <p className="in-kicker">{driving ? "Frais de route" : "Comparatif"} · {factor === 2 ? "Aller-retour" : "Aller simple"} · {route.km*factor} km par la route</p>
          <h1>{cityFr(route.from.name)} <span className="tc-spoken">vers</span><Icon name="right"/> {cityFr(route.to.name)}</h1>
        </div>
        <label className="tc-group">{groups}
          <input type="range" min={1} max={6} value={travellers} aria-label="Nombre de voyageurs" onChange={e => resize(Number(e.target.value))}/>
        </label>
      </div>
      {!map && driving && <div className="tc-folio">
        <div>
          <p className="in-kicker">{fareMissing ? "Voiture hors traversée" : "Budget voiture"} · {wear?"usure comprise":"hors usure"}</p>
          <strong className="tc-price">{total(price(car))}</strong>
          <p>{duration(door(car))}{timeMissing && " hors traversée"} · environ {petrol} de carburant</p>
          <button type="button" className="ed-text" onClick={()=>setMap(true)}>Voir la carte <Icon name="upRight"/></button>
        </div>
        <div className="tc-shares" aria-live="polite">
          <h2>{fareMissing ? "Combien coûte la traversée ?" : travellers===1 ? "Votre trajet en solo" : "Comment partager les frais ?"}</h2>
          {fareMissing ? <p>Ajoutez le prix de la navette ou du ferry avant de répartir les frais entre les voyageurs.</p> : <>
            {split.map(s=><p key={s.amount}><span>{s.count===1 ? "1 personne" : s.count+" personnes"}</span><b>{money(s.amount)}{s.count>1?" chacune":""}</b></p>)}
            {split.length>1 && <small>Le centime d’écart permet de retomber sur le total exact.</small>}
            {travellers===1 && <small>Si quelqu’un vous accompagne, déplacez le curseur pour répartir les frais de la voiture.</small>}
          </>}
          <a className="ed-text" href="#tarifs">{fareMissing ? "Ajouter le billet" : "Ajuster ma consommation"} <Icon name="right"/></a>
        </div>
      </div>}
      {!map && !driving && <div className="tc-landscape">
        {lyon && !driving ? <Image src="/signatures/tripcost.webp" alt="" width={1586} height={919} unoptimized loading="eager"/> : <Journey route={route}/>}
        <button className="ed-action" onClick={() => setMap(true)}>Voir la carte <Icon name="upRight"/></button>
      </div>}
      {map && <>
        <RouteMap from={route.from.slug} to={route.to.slug} mode={summary.mode} tollsModelled={tolls > 0} evChargeModelled={route.ev_charge_stops > 0}/>
        <div className="in-nav"><button onClick={() => setMap(false)}>{driving ? "Revoir le partage" : "Revoir l’illustration"}</button></div>
      </>}
    </section>
    {params.has("travellers") && params.get("travellers") !== String(travellers) && <p className="tc-note" role="status">Le simulateur accepte de 1 à 6 voyageurs. Calcul pour {groups}.</p>}
    <div className="tc-options">
      <label><input type="checkbox" checked={factor===2} onChange={e=>updateBudget("return",Number(e.target.checked))}/>Aller-retour</label>
      <a href="#mon-budget">Calculer mon heure de départ ↓</a>
      {(route.from.country==="FR"||route.to.country==="FR")&&<a href="#prix-releves">Prix en station et alertes ↓</a>}
      <a href="#tarifs">Personnaliser les tarifs ↓</a>
      {factor===2 && <span>Un seul stationnement pour le séjour. {train && (budget.has("backFare") ? "Billets aller et retour saisis séparément." : "Le train reprend le prix de l’aller tant que le retour reste vide.")}</span>}
    </div>
    <p className="tc-note">{route.reverse_estimate ? "Frais estimés à partir du trajet inverse." : route.compare_only ? "Coûts et durées modélisés." : "Prix estimés."} {modes.some(m => m.stale) ? `Base du ${car.retrieved_at.slice(0,10).split("-").reverse().join("/")} à actualiser. Vous pouvez saisir vos prix.` : "Vérifiez les tarifs avant de réserver."}</p>
    {channel && <p className="tc-note">Traversée de la Manche · {incomplete ? "Prévoyez un billet de ferry ou de navette par voiture, qu’elle soit thermique ou électrique." : "La navette ou le ferry est inclus pour la voiture thermique comme pour l’électrique."}</p>}
    <div className="tc-verdicts in-section" aria-live="polite">
      {rows.map(([key,value],i) => <div key={key} data-verdict={["fastest","cheapest","true-cost","best"][i]}>{key}<strong>{value}</strong></div>)}
    </div>
    <section data-nosnippet="" className="in-section tc-decision">
      <div><p className="in-kicker">{train?"Train ou voiture ?":"Budget de route"} · {wear?"usure comprise":"hors usure"}</p>
        <h2>{takeaway}</h2></div>
      {train && !incomplete ? <div>
        <p>Pour rester dans le budget de la voiture, comptez <b>{total(fareLimit)} maximum</b> par personne pour {factor===2?"l’aller-retour":"l’aller"}. Vos billets reviennent à {money(outbound+inbound)} par personne.</p>
        <a className="ed-text" href="#tarifs">Tester le prix de mon billet</a>
      </div> : <a className="ed-text" href="#tarifs">{incomplete?"Renseigner la traversée":"Modifier mes frais de route"}</a>}
    </section>
    <Allowance route={cityFr(route.from.name)+" – "+cityFr(route.to.name)} path={pathname}
      query={budget.toString()} shift={localShift(route.from.country,route.to.country)} people={travellers} roundTrip={factor===2}
      quotes={(driving?[car]:byPrice).map(m=>({label:labels[m.mode],total:price(m)*factor,missing:pending(m.mode),minutes:outboundTime(m)}))}/>
    {(route.from.country==="FR"||route.to.country==="FR")&&<PriceWatch key={base}
      from={route.from.country==="FR"?route.from.slug:route.to.slug}
      city={cityFr(route.from.country==="FR"?route.from.name:route.to.name)}
      to={route.from.country==="FR"&&route.to.country==="FR"?route.to.slug:""} litres={litres}
      selected={fuel} apply={value=>updateBudget("fuel",value)}/>}
    {train && <Race route={route} budget={budget} people={travellers} edit="#tarifs"/>}
    {lyon && driving && <MotionGuide site="tripcost"/>}
    <section className="in-section in-split">
      <div className="in-stack">
        {driving ? <>
          <h2>Combien prévoir à la pompe ?</h2>
          <p>Sur {route.km*factor} km à {consumption.toLocaleString("fr-FR")} L/100 km, comptez environ {petrol}. À {money(fuel)} le litre, cela représente {total(carFuel)}{factor===2?" pour les deux trajets":""}.</p>
          <p>{wear ? `Usure estimée à ${total(Math.round(route.km*route.wear_eur_per_km))} pour ce trajet.` : channel && !fareMissing ? "Carburant, péages, stationnement et traversée inclus." : "Carburant estimé à l’euro près par trajet. Le stationnement couvre tout le séjour."}</p>
        </> : <>
          <h2>Porte à porte</h2>
          <p>{incomplete ? `Prix pour ${groups}. Les trajets en voiture restent hors classement tant que la traversée est à compléter.` : `Chaque ligne donne le total pour ${groups}. Ouvrez-la pour distinguer le temps à bord et les trajets d’accès.`}</p>
          <div>{byPrice.map(m => <div className="tc-quote" key={m.mode}>
            <details>
              <summary><span>{labels[m.mode]}</span><span>{timeLabel(m)}</span><b>{priceLabel(m)}</b></summary>
              <p>{total(price(m)/travellers)} par personne{pending(m.mode) && fareMissing && " hors traversée"} · {duration(m.minutes_in_vehicle*factor+(m.mode==="train"?trainDelta:0))} à bord.</p>
              {m.mode === "flight" && <p>Accès {route.airport_access_minutes*factor} min · Contrôles {route.security_buffer_minutes*factor} min · Transfert {route.city_transfer_minutes*factor} min</p>}
              {channel && (m.mode==="ev"||m.mode==="car") && <p>Traversée · {budget.has("ferry")?total(ferry):"prix à saisir"} · {budget.has("delay")?duration(delay*factor)+" en plus":"délai à saisir"}</p>}
              {m.mode === "ev" && <p>Recharge estimée · {route.ev_charge_minutes*factor} min</p>}
              {m.mode==="train" && <p>Accès aux gares · {(access+exit)*factor} min{timetable?.checkin ? " · Présence en gare avant le départ · "+(timetable.checkin*factor+checkinDelta)+" min":""}</p>}
              {m.minutes_door > m.minutes_in_vehicle && !["flight","ev","train"].includes(m.mode) && <p>Accès et correspondances · {(m.minutes_door-m.minutes_in_vehicle)*factor} min</p>}
            </details>
            {!pending(m.mode) && <progress max={max} value={price(m)} aria-label={labels[m.mode]+" en euros"} />}
          </div>)}</div>
        </>}
        <SaveNote label="Télécharger le comparatif" title={`TripCost · ${cityFr(route.from.name)} – ${cityFr(route.to.name)}`} lines={[
          takeaway,
          groups+" · "+(factor===2 ? "Aller-retour" : "Aller simple")+" · "+(wear ? "usure comprise" : "hors usure"),
          "Carburant · "+consumption.toLocaleString("fr-FR")+" L/100 km · environ "+petrol+" · "+total(carFuel),
          ...(split.length ? ["Partage de la voiture · "+sharing+" = "+total(price(car))] : []),
          "Stationnement pour le séjour · "+money(parking)+" compté une seule fois.",
          ...(train ? ["Train par personne · aller "+money(outbound)+(factor===2?" · retour "+money(inbound)+(budget.has("backFare")?"":" (prix aller repris)"):"")] : []),
          ...(channel ? ["Traversée en voiture · "+(budget.has("ferry")?total(ferry):"frais manquants")+" · "+(budget.has("delay")?duration(delay*factor)+" en plus":"délai manquant")] : []),
          ...(train ? [`Accès par trajet · ${access} min côté ${cityFr(route.from.name)}, ${exit} min côté ${cityFr(route.to.name)}.`] : []),
          ...modes.map(m=>labels[m.mode]+" · "+timeLabel(m)+" · "+priceLabel(m)+(pending(m.mode) && fareMissing ? " (traversée à compléter)" : " · "+total(price(m)/travellers)+" par personne")),
          "Estimation à vérifier avant de réserver. Base du "+car.retrieved_at.slice(0,10),base+"?"+budget.toString()
        ]}/>
        <Link className="ed-action" href={base+(driving ? "" : "/driving-cost")+"?"+budget.toString()}>
          {driving ? "Comparer tous les modes" : "Détail des frais de route"} <Icon name="right"/>
        </Link>
      </div>
      <aside className="in-panel in-stack" id="tarifs">
        <h2>Vos tarifs</h2>
        <p>{factor===2 ? "Indiquez le prix de chaque billet pour une personne. Le stationnement couvre tout le séjour. Les péages et la traversée éventuelle sont comptés dans les deux sens." : "Entrez le tarif d’un billet et le temps qu’il vous faut pour rejoindre la gare. Pour la voiture, utilisez le prix affiché à la pompe."}</p>
        {train && <label>{factor===2 ? "Billet aller par personne (€)" : "Billet de train par personne (€)"}
          <input type="number" step="0.01" min="0.01" max="100000" value={budget.get("train")??""} placeholder={String(route.train_eur_pp)} onChange={e=>updateBudget("train",e.target.valueAsNumber)}/>
          <small>{budget.has("train") ? "Votre tarif" : "Estimation du catalogue"} · {money(outbound*travellers)} pour {groups} à l’aller</small>
        </label>}
        {train && factor===2 && <label>Billet retour par personne (€)
          <input type="number" step="0.01" min="0" max="100000" value={budget.get("backFare")??""} placeholder={String(outbound)} onChange={e=>updateBudget("backFare",e.target.valueAsNumber)}/>
          <small>{budget.has("backFare")?"Votre tarif":"Prix de l’aller repris"} · {money(inbound*travellers)} au retour</small>
          <strong aria-live="polite" className="tc-return-cost">{total(train.cash_eur)} en train pour {groups}, aller-retour</strong>
        </label>}
        {train && <label>Durée dans le train (min)
          <input type="number" step={1} min={1} max={4320} value={adjusted.train_minutes} onChange={e=>updateBudget("rail",Number(e.target.value))}/>
          <small>{budget.has("rail")?"Durée saisie":timetable?"Moyenne SNCF Connect":"Durée estimée"} · {duration(door(train))} porte à porte</small>
        </label>}
        {train && <fieldset className="tc-access">
          <legend>Entre la porte et le quai</legend>
          <div>
            <label>Vers la gare (min)<input type="number" min="0" max="360" step="1" value={budget.get("access")??""} placeholder="20" onChange={e=>updateBudget("access",e.target.valueAsNumber)}/></label>
            <label>Depuis la gare (min)<input type="number" min="0" max="360" step="1" value={budget.get("exit")??""} placeholder="20" onChange={e=>updateBudget("exit",e.target.valueAsNumber)}/></label>
          </div>
          <p aria-live="polite">{access+exit} min de trajet local par aller{factor===2 ? ", mêmes durées au retour" : ""}. {timetable?.checkin ? "Les contrôles en gare s’ajoutent à ce temps." : "Prévoyez votre marge avant le départ."}</p>
          <small>Un champ vide vaut 20 min. Saisissez 0 si vous partez de la gare.</small>
        </fieldset>}
        <label>Consommation de la voiture (L/100 km)
          <input type="number" step="0.01" min="0.1" max="100" placeholder={String(route.fuel_l_per_100)}
            value={budget.get("consumption")??""} onChange={e=>updateBudget("consumption",e.target.valueAsNumber)}/>
          <small>{budget.has("consumption")?"Votre consommation":"Valeur indicative"} · {consumption.toLocaleString("fr-FR")} L/100 km. Relevez la moyenne sur le tableau de bord.</small>
        </label>
        {([["Carburant (€/L)",fuel,"fuel"],[factor===2?"Stationnement du séjour (€)":"Stationnement (€)",parking,"parking"],["Péages (€)",tolls,"tolls"]] as const).map(([label,n,key]) =>
          <label key={label}>{label}<input type="number" step={key==="fuel"?"0.001":"0.01"} max={100000} min={0} value={n} onChange={e => updateBudget(key,Math.max(0,Number(e.target.value)))}/></label>)}
        {channel && <>
          <label>Traversée par voiture (€)<input type="number" step=".01" min="0" max="100000" placeholder="Montant du billet" value={budget.get("ferry")??""} onChange={e=>updateBudget("ferry",e.target.valueAsNumber)}/></label>
          <label>Temps supplémentaire (min)<input type="number" min="0" max="1440" placeholder="Attente et traversée" value={budget.get("delay")??""} onChange={e=>updateBudget("delay",e.target.valueAsNumber)}/>
            <small>Ajoutez le temps qui dépasse la durée de route estimée sur {route.km} km, contrôles compris.</small>
          </label>
        </>}
        <label><input type="checkbox" checked={wear} onChange={e => updateBudget("wear",Number(e.target.checked))}/>Inclure l’usure du véhicule</label>
        <p aria-live="polite"><b>{total(price(car))} en voiture{fareMissing && " hors traversée"}</b> pour {groups}.</p>
        <button className="ed-text" onClick={() => router.replace(pathname+"?travellers="+travellers+(factor===2 ? "&return=1" : ""),{scroll:false})}>Rétablir les valeurs de départ</button>
      </aside>
    </section>
    <section className="in-section in-split" id="assumptions">
      {!!table.length && <div className="in-stack">
        <h2>Et si vous partiez à plusieurs ?</h2>
        <p>{fareMissing ? "Saisissez le prix du ferry ou de la navette pour afficher les deux budgets voiture." : "Chaque ligne indique le total pour le groupe, hors usure. Les frais de voiture se partagent, les billets de train s’additionnent."}</p>
        <table className="tc-budget"><thead><tr><th>Pers.</th><th>Voiture</th><th>Électrique</th><th>Train</th></tr></thead>
          <tbody>{table.map(r => {
            const ev = r.ev;
            return <tr key={r.travellers} aria-current={r.travellers === travellers ? "true" : undefined}>
              <th>{r.travellers}</th><td>{fareMissing ? "—" : total(r.carCash)}</td><td>{ev && !fareMissing ? total(ev.cash_eur) : "—"}</td><td>{total(r.trainCash)}</td>
            </tr>;
          })}</tbody>
        </table>
        {!incomplete && be != null && be > 0 && <p>En train, une heure gagnée sur la voiture revient à environ {money(be)} pour le groupe, hors usure.</p>}
      </div>}
      <div className="in-stack">
        {train && <article className="tc-ticket">
          <small>Train · {budget.has("rail")?"Durée saisie":timetable?"Durée moyenne":"Estimation"} pour un aller</small>
          <h2>{cityFr(route.from.name)} → {cityFr(route.to.name)}</h2>
          {station && <figure className="tc-station"><Photo id={station[0]} caption={station[1]}/></figure>}
          {(station?.[0]==="trip-402" || station?.[0]==="trip-405") && <p>{route.to.slug==="marseille"?"Pour le Vieux-Port, suivez le métro M1 à Saint-Charles et descendez à Vieux-Port.":"Depuis le Vieux-Port, prévoyez le trajet en métro M1 jusqu’à Saint-Charles puis la remontée vers les quais."} Ajoutez la marche et l’attente dans le champ « {route.to.slug==="marseille"?"Depuis la gare":"Vers la gare"} ».</p>}
          <div className="tc-timeline">
            <span>Vers la gare <b>{access} min</b></span>
            {timetable?.checkin>0 && <span>Contrôles en gare <b>{timetable.checkin} min</b></span>}
            <span>À bord <b>{duration(adjusted.train_minutes)}</b></span>
            <span>Depuis la gare <b>{exit} min</b></span>
          </div>
          {back && <p>Retour · {duration(adjusted.train_minutes+trainDelta)} à bord{back.checkin>0 ? " et "+back.checkin+" min en gare avant le départ" : ""}. {budget.has("rail")?"Durée saisie reprise dans les deux sens.":<a className="ed-text" href={back.url} target="_blank" rel="noopener noreferrer">Horaires du retour <Icon name="upRight"/></a>}</p>}
          <p>{access+exit===40 ? "Le calcul inclut 40 min pour les deux trajets locaux." : `Les trajets locaux ajoutent ${access+exit} min par sens.`} <a className="ed-text" href="#tarifs">Ajuster ces durées</a>. {timetable ? "Moyenne publiée de "+duration(timetable.minutes)+", trajet le plus court de "+duration(timetable.fastest)+". Horaires consultés le "+(timetable.consulted==="2026-12-27"?"27":"26")+" décembre 2026." : "Durée à remplacer par celle du billet."}</p>
          {timetable && <a className="ed-text" target="_blank" rel="noopener noreferrer" href={timetable.url}>Voir le trajet sur SNCF Connect <Icon name="upRight"/></a>}
        </article>}
        {timetable?.checkin>0 && <Reference source="eurostarEN" title="Eurostar Standard et Plus"
          body={route.from.slug==="paris"?"Paris Nord · arrivée conseillée 75 à 90 min avant le départ. Le calcul retient 90 min. Vérifiez le délai sur votre billet.":"Londres St Pancras · arrivée conseillée 75 min avant le départ. Vérifiez le délai sur votre billet."} link="Délais Eurostar (anglais)"/>}
        <h2>D’où viennent les prix ?</h2>
        <p>Ces montants sont indicatifs. Vérifiez le prix du jour avant de réserver.</p>
        <details><summary>Hypothèses et sources</summary>
          <p>Carburant · {budget.has("fuel")?"Prix saisi":evidence[costs.fuel.evidence]}<br/>Péages · {budget.has("tolls")?"Tarif saisi":evidence[costs.tolls.evidence]}<br/>Stationnement · {budget.has("parking")?"Tarif saisi":evidence[costs.parking.evidence]}{train && <><br/>Train · {budget.has("train") ? "Tarif aller saisi" : evidence[costs.train.evidence]}{factor===2 && budget.has("backFare") && " · Retour saisi"}</>}</p>
          {modes.map(m => <details key={m.mode}><summary>{labels[m.mode]} · {m.stale ? "Prix à actualiser" : "Estimation"} · {m.retrieved_at.slice(0,10)}</summary>
            <p>{m.mode==="car" ? `${consumption.toLocaleString("fr-FR")} L/100 km · ${money(fuel)}/L, péages et stationnement par voiture.` : m.mode==="ev" ? `${route.ev_kwh_per_100} kWh/100 km · ${money(route.ev_eur_per_kwh)}/kWh, péages et stationnement par voiture.` : m.mode==="train" ? `${money(outbound)} par personne à l’aller${factor===2?" et "+money(inbound)+" au retour":""}. Accès estimés à ${access+exit} min par trajet, hors éventuels contrôles Eurostar.` : m.mode==="flight" ? "Inclut les temps d’accès à l’aéroport, de contrôle et de transfert." : m.mode==="bus" ? "Prix du billet multiplié par le nombre de passagers." : "Prix estimatif pour le groupe."}</p></details>)}
        </details>
        <Link className="ed-text" href={`/tripcost?from=${route.from.slug}&to=${route.to.slug}&${budget.toString()}`}>Changer de trajet</Link>
        <NextAction site="tripcost" entityId={route.id} official={timetable ? {href:timetable.url,label:"Vérifier le tarif du jour",sourceName:"SNCF Connect"}:undefined}/>
        <Feedback site="tripcost" entityId={route.id}/>
      </div>
    </section>
  </main>;
}
