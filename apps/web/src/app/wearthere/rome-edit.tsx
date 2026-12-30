"use client";
import { SaveCase } from "@/components/edition/saved";


import { Fitting, TryLink } from "./fitting";
import { Layers } from "./layers";
import { GuideLink } from "@/components/edition/motion-guide";
import { cityFr } from "@/lib/cities-fr";
import { DESTINATIONS, typicalWeather } from "@penta/wearthere";
import { useRef, useState } from "react";
import Link from "next/link";
import { Wordmark, Icon, Sheet } from "@/components/edition";

import { romePieces } from "./rome-pieces";

const pieces = romePieces.map(piece => piece.name);
const looks = [
  { image: "wearthere", note: "Au marché, la chemise en lin reste ouverte.", items: [0, 1, 2] },
  { image: "rome-cafe", note: "La même chemise, nouée sur la jupe.", items: [0, 3, 4] },
  { image: "rome-soir", note: "Pour le dîner, la robe noire et le foulard.", items: [5, 1, 2] },
];
const weather = typicalWeather(DESTINATIONS.find(d => d.slug === "rome")!, 7);

export function RomeEdit() {
  const fitting=useRef<{show:(index:number)=>void}>(null);
  const [index, setIndex] = useState(0);
  const [addons,setAddons]=useState<string[]>([]);
  const [packed, setPacked] = useState([0, 1]);
  const [sheet, setSheet] = useState<"bag" | "dates" | null>(null);
  const [start, setStart] = useState("2027-07-12");
  const look = looks[index];
  const selection = packed.map(i => romePieces[i].id).join(",");
  const tripURL="/wearthere/trip?city=rome&start=2027-07-12&end=2027-07-16&rome="+selection+(addons.length?"&add="+addons.join(","):"");
  function packFitting(ids:string[]){
    setPacked(previous=>Array.from(new Set([...previous,...romePieces.flatMap((p,i)=>ids.includes(p.id)?[i]:[])])));
    setAddons(previous=>Array.from(new Set([...previous,...ids.filter(id=>!romePieces.some(p=>p.id===id))])));
  }
  const complete = looks.filter(outfit => outfit.items.every(id => packed.includes(id))).length;
  const count = look.items.filter(id => packed.includes(id)).length;

  function item(id: number) {
    return (
      <label key={id} className="look-item">
        <span aria-hidden="true" style={{
          backgroundImage: `url('/signatures/${id < 3 ? "clothes" : "extras"}.webp')`,
          backgroundPositionX: (id % 3) * 50 + "%",
        }} />
        {pieces[id]}
        <input type="checkbox" checked={packed.includes(id)}
          onChange={event => setPacked(event.target.checked ? [...packed, id] : packed.filter(i => i !== id))} />
      </label>
    );
  }
  return (
    <><section className="look" id="capsule">
      <div key={look.image} className="look-picture" style={{ backgroundImage: `url('/signatures/${look.image}.webp')` }} />
      <header className="ed-head">
        <Wordmark site="wearthere" />
        <GuideLink href="#en-pratique">Du matin au soir</GuideLink>
        <button className="ed-inline" onClick={() => setSheet("dates")}><Icon name="bag" /> Mes voyages</button>
      </header>
      <div className="look-caption">
        <button className="ed-inline" onClick={() => setSheet("dates")}>12 — 16 juillet 2027 <Icon name="edit" /></button>
        <h1>Rome</h1>
        <p aria-live="polite">{look.note}</p>
        <nav className="ed-inline" aria-label="Tenues">
          <button aria-label="Tenue précédente" onClick={() => setIndex((index + looks.length - 1) % looks.length)}><Icon name="left" /></button>
          Tenue 0{index + 1} / 03
          <button aria-label="Tenue suivante" onClick={() => setIndex((index + 1) % looks.length)}><Icon name="right" /></button>
          <TryLink pick={()=>fitting.current?.show([0,1,3][index])}/>
        </nav>
      </div>
      <div className="look-tag">
        <div className="look-progress"><h2>Ma valise</h2><span aria-live="polite">{count} sur 3</span></div>
        {look.items.map(item)}
        <div className="look-open"><button className="ed-action" onClick={() => setSheet("bag")}>Ouvrir ma valise <Icon name="right" /></button></div>
      </div>
      {sheet === "bag" && <Sheet title={`Rome · ${packed.length} sur ${pieces.length}`} close={() => setSheet(null)}>
        <p>En juillet, il fait habituellement {weather.tmin_c} à {weather.tmax_c} °C. Cochez chaque pièce une seule fois, même si vous la portez dans plusieurs tenues.</p>
        <p aria-live="polite">{complete === 3 ? "Vos trois tenues sont prêtes." : complete ? `${complete} tenue${complete>1?"s":""} sur 3 au complet.` : "Cochez les pièces que vous emportez. Vous pourrez compléter la liste pour les cinq jours."}</p>
        <div className="look-all">{pieces.map((_, i) => item(i))}</div>
        {!!(packed.length+addons.length)&&<SaveCase site="wearthere" name="Rome · 12 – 16 juillet 2027" label="Garder ma sélection"
          detail={packed.map(i=>pieces[i]).join(" · ")||"Ma sélection de voyage"} url={tripURL+"#valise"}/>}
        <Link className="ed-action" href={tripURL}>{packed.length ? "Préparer mes cinq jours" : "Voir les essentiels pour cinq jours"} <Icon name="right"/></Link>
        <button className="ed-text" onClick={() => setSheet(null)}>Revenir aux tenues</button>
      </Sheet>}
      {sheet === "dates" && <Sheet title="Préparer un voyage" close={() => setSheet(null)}>
        <form action="/wearthere/trip">
          <label>Destination<select name="city" defaultValue="rome">
            {[...DESTINATIONS].sort((a,b) => cityFr(a.city).localeCompare(cityFr(b.city), "fr")).map(d => <option value={d.slug} key={d.slug}>{cityFr(d.city)}</option>)}
          </select></label>
          <label>Départ<input name="start" type="date" value={start} onChange={e => setStart(e.target.value)} required /></label>
          <label>Retour<input name="end" type="date" min={start} defaultValue="2027-07-16" required /></label>
          <p>Où posez-vous vos valises ? Les dates déterminent les quantités et les couches à emporter.</p>
          <button className="ed-action">Préparer ma liste</button>
          <button type="button" className="ed-text" onClick={() => setSheet("bag")}>Retrouver ma valise pour Rome</button>
          <Link href="/wearthere/rome">Climat de Rome</Link>
        </form>
      </Sheet>}
    </section>
    <Fitting control={fitting} savePath={tripURL} city="Rome" period="12 – 16 juillet" low={weather.tmin_c} high={weather.tmax_c}
      available={romePieces.map(p=>p.id)} rome start="2027-07-12" end="2027-07-16"
      onPack={packFitting} bagURL={tripURL+"#valise"}/>
    <Layers title="Rome" period="Juillet" low={weather.tmin_c} high={weather.tmax_c} rain={weather.rain_days}
      link={tripURL}
      action={packed.length ? "Retrouver ma sélection" : "Préparer ma liste"}/></>
  );
}
