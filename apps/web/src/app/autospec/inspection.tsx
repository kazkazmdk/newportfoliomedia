"use client";

import { Workshop } from "./workshop";
import { GuideLink } from "@/components/edition/motion-guide";
import { VEHICLES, findVehicles, vehicleUrl } from "@penta/autospec";
import Link from "next/link";
import { useState } from "react";
import { Photo } from "@/components/edition/photo";
import { sources } from "@/components/edition/reference";
import { Icon, Sheet, Wordmark } from "@/components/edition";

const car = VEHICLES.find(v => v.id === "veh:peugeot:208:p21:1-2-puretech")!;
const tabs = ["Entretien", "Pneus", "Batterie", "Rappels"] as const;
const garage = "/autospec/garage?" + new URLSearchParams({
  make: car.make_slug, model: car.model_slug, gen: car.generation_slug, var: car.variant_slug,
});

export function Inspection() {
  const [tab, setTab] = useState<typeof tabs[number]>("Pneus");
  const [zoom, setZoom] = useState(false);
  const [sheet, setSheet] = useState<"search" | "size" | null>(null);
  const [query, setQuery] = useState("");
  const [size, setSize] = useState(car.tyres.front);
  const [confirmed, setConfirmed] = useState(false);
  const [width, height, rim] = size.split(/[/R]/);
  const profile = !zoom;
  const hits = findVehicles(query);
  return (
    <><section className="inspection">
      <div className="inspection-photo" data-profile={profile}>
        <header className="ed-head">
          <Wordmark site="autospec" />
          <button className="ed-inline inspection-model" onClick={() => setSheet("search")}>
            Peugeot 208　 /　 1.2 PureTech　 /　 2021 <Icon name="down" />
          </button>
          <GuideLink href="#en-pratique">{tab==="Pneus"?"Lire un pneu":tab==="Rappels"?"Trouver le VIN":tab==="Batterie"?"Lire l’étiquette":"Simuler la révision"}</GuideLink>
          <Link className="ed-inline" href={garage+"&tyre="+encodeURIComponent(size)}><Icon name="garage" /> Mon garage</Link>
        </header>
        <div className="inspection-plate">
          <div className="inspection-title"><span>Peugeot</span><strong>208</strong><span>II · 1.2 PureTech</span></div>
          <div className="inspection-angle">
            <Photo id={zoom ? "auto-80" : "auto-79"} caption={zoom ? "208 GT Line · Vue arrière" : "208 GT Line · Vue avant"}/>
          </div>
        </div>
        <button className="ed-inline inspection-view" onClick={() => setZoom(!zoom)} aria-label="Changer de vue">
          <Icon name="prev" /> {zoom ? "Voir l’avant" : "Voir l’arrière"} <Icon name="next" />
        </button>
      </div>
      <nav className="inspection-tabs" aria-label="Ma Peugeot">
        {tabs.map(name => <button key={name} onClick={() => setTab(name)} aria-pressed={tab === name}>{name}</button>)}
      </nav>
      <div className="inspection-detail" aria-live="polite">
        {tab === "Pneus" ? <>
          <dl>
            <div><dt>Largeur en mm</dt><dd>{width}</dd></div>
            <div><dt>Flanc en %</dt><dd>{height}</dd></div>
            <div><dt>Jante en pouces</dt><dd>R{rim}</dd></div>
          </dl>
          <div>
            <h1>{confirmed ? "Dimension relevée" : "Vous lisez la même taille ?"}</h1>
            <p>{confirmed ? "Comparez aussi les indices de charge et de vitesse, juste après la taille." : "Sur le flanc, cherchez 195/55 R16. Si un chiffre diffère, modifiez le relevé."}</p>
            <div className="ed-inline">
              {confirmed ? <Link className="ed-action" href={vehicleUrl(car,"tyres")+"?tyre="+encodeURIComponent(size)}>Voir la fiche <Icon name="upRight" /></Link>
                : <button className="ed-action" onClick={() => setConfirmed(true)}>Confirmer la dimension <Icon name="upRight" /></button>}
              <button className="ed-text" onClick={() => setSheet("size")}>Modifier</button>
            </div>
          </div>
        </> : <>
          <div>
            <h1>{tab === "Batterie" ? `${car.battery.type} · ${car.battery.ah} Ah` : tab === "Rappels" ? "Votre 208 est-elle concernée ?" : "Carnet d’entretien"}</h1>
            <p>{tab === "Batterie" ? "Relevez « EFB » et la capacité en Ah sur l’étiquette. Comparez aussi les dimensions et le côté de la borne +."
              : tab === "Rappels" ? "Repérez les 17 caractères de la case E sur la carte grise. Saisissez-les chez Peugeot pour vérifier les rappels."
              : "Sortez la dernière facture de vidange. Le kilométrage qui y figure sert à calculer la prochaine échéance."}</p>
          </div>
          {tab==="Rappels" ? <a className="ed-action" href={sources.peugeot2} target="_blank" rel="noopener noreferrer">Vérifier chez Peugeot France <Icon name="upRight"/></a> :
          <Link className="ed-action" href={tab === "Entretien" ? garage : vehicleUrl(car)}>{tab === "Entretien" ? "Ouvrir mon garage" : "Voir la fiche du véhicule"} <Icon name="right" /></Link>}
        </>}
      </div>
      {sheet === "search" && <Sheet title="Changer de véhicule" close={() => setSheet(null)}>
        <div className="ed-list">
          <label>Marque, modèle ou moteur<input type="text" value={query} placeholder="Ex. Tesla Model 3" onChange={e => setQuery(e.target.value)} /></label>
          {!hits.length && <p>Aucune version trouvée. Essayez la marque seule.</p>}
          {hits.map(v => <Link className="ed-row" key={v.id} href={vehicleUrl(v)}>
            <span>{v.make} {v.model} · {v.generation} · {v.variant}<small className="as-hit-detail">{v.years[0]}–{v.years.at(-1)} · {v.engine_code} · {v.tyres.front}</small></span> <Icon name="right" />
          </Link>)}
        </div>
      </Sheet>}
      {sheet === "size" && <Sheet title="Dimension du pneu" close={() => setSheet(null)}>
        <form onSubmit={e => {
          e.preventDefault();
          setSize(String(new FormData(e.currentTarget).get("size")).toUpperCase().replaceAll(" ", ""));
          setConfirmed(true);
          setSheet(null);
        }}>
          <label>Inscription sur le flanc<input name="size" defaultValue={size} pattern="[0-9]{3} */ *[0-9]{2} *[Rr] *[0-9]{2}" title="Exemple 195/55 R16" required /></label>
          <p>Sur un 195/55 R16, le flanc mesure environ 107 mm, soit 55 % de 195 mm. La lettre R indique une structure radiale. Le 16 correspond au diamètre de la jante en pouces.</p>
          <button className="ed-action">Confirmer mon relevé</button>
        </form>
      </Sheet>}
    </section>
    <Workshop v={car} topic={tab==="Pneus"?"tyres":tab==="Rappels"?"problems":tab==="Batterie"?"battery":"maintenance"}
      reading={confirmed?size:undefined} edit={()=>setSheet("size")}
      href={tab==="Entretien"?garage:vehicleUrl(car,tab==="Batterie"?"battery":"problems")}/></>
  );
}
