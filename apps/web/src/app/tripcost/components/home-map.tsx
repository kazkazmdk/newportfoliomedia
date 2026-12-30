"use client";

import { Race } from "./race";
import { GuideLink } from "@/components/edition/motion-guide";
import { ROUTES, type ModeId } from "@penta/tripcost";
import Link from "next/link";
import { useState } from "react";
import { Icon, Sheet, Wordmark } from "@/components/edition";
import { cityFr } from "@/lib/cities-fr";
import { tripBudget, journeyQuotes, travelTiming, crossingStatus } from "./budget";
import { Collection } from "@/components/edition/collection";
import { Journey } from "./journey";
import { useTripSelection } from "./trip-selection";

const labels: Record<ModeId, string> = {
  train: "Train", car: "Voiture", bus: "Bus", ev: "Voiture électrique", flight: "Avion", rideshare: "VTC",
};
const articles: Record<ModeId, string> = {
  train: "le train", car: "la voiture", bus: "le bus", ev: "la voiture électrique", flight: "l’avion", rideshare: "le VTC",
};

function duration(minutes: number) {
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;
}

export function HomeMap() {
  const { from, to, fromName, toName, travellers, origins, corridor, adjusted, go, budget } = useTripSelection();
  const [dialog, setDialog] = useState<"trips" | "prices" | null>(null);
  const [origin, setOrigin] = useState(from);
  const factor = budget.has("return") ? 2 : 1;
  const {door,access,exit}=travelTiming(corridor,budget);
  const euros = (n:number) => n.toLocaleString("fr-FR",{maximumFractionDigits:2})+" €";
  const amount = (m:{cash_eur:number;true_eur:number})=>budget.has("wear") ? m.true_eur : m.cash_eur;
  const detail = new URLSearchParams(budget);
  detail.set("travellers",String(travellers));
  const [mode, setMode] = useState<ModeId>("train");
  const targets = ROUTES.filter(r => r.from.slug === origin).sort((a,b) => cityFr(a.to.name).localeCompare(cityFr(b.to.name),"fr"));
  const modes = corridor ? journeyQuotes(tripBudget(corridor,budget),budget,travellers).modes.filter(q => q.available) : [];
  const selected = modes.find(q => q.mode === mode) ?? modes[0];
  const comparison = modes.find(q => q.mode === (selected?.mode === "car" ? "train" : "car"))
    ?? modes.find(q => q !== selected);
  const illustrated = from === "paris" && to === "lyon";
  const displayed = illustrated ? modes.filter(q => ["train", "car", "bus"].includes(q.mode)) : modes;
  const delta = comparison && selected ? door(comparison)-door(selected) : 0;
  const cost = comparison && selected ? (amount(selected) - amount(comparison)) * factor : 0;
  const {incomplete, crosses, pending, timeMissing, fareMissing, missing} = crossingStatus(corridor, budget);
  const timeLabel = (q:typeof modes[number]) => pending(q.mode) && timeMissing ? "À préciser" : duration(door(q));
  const priceLabel = (q:typeof modes[number]) => pending(q.mode) && fareMissing ? "À chiffrer" : euros(amount(q) * factor);
  const subject = selected ? articles[selected.mode] : "";
  function edit() {
    setOrigin(origins.some(o => o.slug === from) ? from : origins[0].slug);
    setDialog("trips");
  }

  return (
    <section className="voyage">
      <div className={illustrated ? "voyage-scenery" : "voyage-index"}>
        <header className="ed-head">
          <Wordmark site="tripcost" />
          {corridor && <GuideLink href="#en-pratique">Comparer les temps</GuideLink>}
          <button className="ed-inline" onClick={edit}><Icon name="bookmark" /> Mes trajets</button>
        </header>
        <div className="voyage-settings">
          <h1><button className="ed-inline" onClick={edit}>{fromName} <span className="tc-spoken">vers</span><Icon name="right" /> {toName} <Icon name="edit" /></button></h1>
          <div className="voyage-party">
            <label>{factor === 1 ? "Aller simple" : "Aller-retour"} <Icon name="down" />
              <select aria-label="Type de trajet" value={factor} onChange={e => go({round:e.target.value==="2"})}>
                <option value="1">Aller simple</option><option value="2">Aller-retour</option>
              </select>
            </label>
            <div><button aria-label="Retirer un voyageur" disabled={!corridor || travellers <= 1} onClick={() => go({ travellers: travellers - 1 })}><Icon name="minus" /></button>
              {travellers} voyageur{travellers > 1 ? "s" : ""}
              <button aria-label="Ajouter un voyageur" disabled={!corridor || travellers >= 6} onClick={() => go({ travellers: travellers + 1 })}><Icon name="plus" /></button>
            </div>
          </div>
        </div>
        {adjusted && <p className="tc-note" role="status">Le simulateur accepte de 1 à 6 voyageurs. Nombre retenu · {travellers}.</p>}
        {!illustrated && corridor && <Journey route={corridor}/>}
        {crosses && <p className="tc-note">{incomplete ? "Voiture thermique ou électrique · Il manque "+missing+"." : "Le prix et la durée de la traversée sont inclus."}</p>}
        <div className="voyage-modes">
          {displayed.map(q => <button key={q.mode} data-mode={q.mode} aria-pressed={selected === q}
            onClick={() => { if (selected === q) setDialog("prices"); else setMode(q.mode); }}>
            <strong>{labels[q.mode]}</strong> <span>{timeLabel(q)}</span> <b>{priceLabel(q)}</b>
          </button>)}
        </div>
      </div>
      <div className="voyage-summary">
        <div aria-live="polite">
          {incomplete ? <><h2>Ferry ou navette ?</h2><p>Ouvrez le détail du trajet et reportez les informations de votre billet pour comparer la voiture au train.</p></> : comparison && selected ? <>
            <h2>{subject[0].toUpperCase() + subject.slice(1)} {delta ? <>vous fait {delta > 0 ? "gagner" : "perdre"} <em>{duration(Math.abs(delta))}</em></> : "prend le même temps"} {cost ? `pour ${euros(Math.abs(cost))} de ${cost > 0 ? "plus" : "moins"}` : "au même prix"}.</h2>
            <p>Par rapport {comparison.mode === "train" ? "au train" : `à ${articles[comparison.mode]}`}{travellers>1 && cost!==0 ? ` · ${euros(Math.abs(cost)/travellers)} de ${cost>0?"plus":"moins"} par personne` : " · Prix estimés"}{factor === 2 ? " · Retour au même tarif" : ""}</p>
          </> : <h2>Trajet indisponible. Choisissez un autre départ ou une autre arrivée.</h2>}
        </div>
        {corridor ? <button className="ed-action" onClick={() => setDialog("prices")}>Voir les coûts <Icon name="right" /></button> :
          <button className="ed-action" onClick={edit}>Changer de trajet</button>}
      </div>
      {corridor && <Race route={corridor} budget={budget} people={travellers} preferred={selected?.mode} edit={`/tripcost/${from}/to/${to}?${detail.toString()}#tarifs`}/>}
      {corridor && <Collection site="tripcost" query={"?travellers="+travellers+(factor===2?"&return=1":"")}/>}
      {dialog === "trips" && <Sheet title="Mes trajets" close={() => setDialog(null)}>
        <form onSubmit={e => {
          e.preventDefault();
          go({ from: origin, to: String(new FormData(e.currentTarget).get("to")) });
          setMode("train");
          setDialog(null);
        }}>
          <label>Départ<select value={origin} onChange={e => setOrigin(e.target.value)}>
            {origins.map(o => <option value={o.slug} key={o.slug}>{cityFr(o.name)}</option>)}
          </select></label>
          <label>Arrivée<select key={origin} name="to" defaultValue={targets.some(r => r.to.slug === to) ? to : targets[0]?.to.slug}>
            {targets.map(r => <option key={r.id} value={r.to.slug}>{cityFr(r.to.name)}</option>)}
          </select></label>
          <button className="ed-action" disabled={!targets.length}>Comparer les trajets</button>
        </form>
      </Sheet>}
      {dialog === "prices" && <Sheet title={`${fromName} – ${toName}`} close={() => setDialog(null)}>
        <p>Estimations pour {travellers} personne{travellers !== 1 ? "s" : ""}, {factor === 1 ? "aller simple" : "aller-retour avec un seul stationnement"}.</p>
        {incomplete && <p>Pour la voiture, il manque {missing}.</p>}
        {modes.map(q => <div key={q.mode} className="ed-row"><span>{labels[q.mode]} · {timeLabel(q)}</span><strong>{priceLabel(q)}</strong></div>)}
        {corridor && <p>Train · {access} min pour rejoindre la gare et {exit} min à l’arrivée. Vous pouvez renseigner les montants et la durée de votre billet dans le détail.</p>}
        <p>Tarifs indicatifs, à vérifier avant de réserver. {(budget.has("train") || (factor===2 && budget.has("backFare"))) && "Vos tarifs de train sont pris en compte."} {budget.has("wear") && "Usure comprise."} {corridor?.reverse_estimate && "Estimation à partir du trajet inverse."}</p>
        <Link className="ed-action" href={`/tripcost/${from}/to/${to}?${detail.toString()}`}>{factor === 1 ? "Détail du trajet aller" : "Détail de l’aller-retour"} <Icon name="right" /></Link>
      </Sheet>}
    </section>
  );
}
