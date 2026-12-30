import { SaveCase } from "@/components/edition/saved";
import { Workshop } from "./workshop";
import { MotionGuide } from "@/components/edition/motion-guide";
import { VEHICLES, fitmentScopeOf, vehicleUrl, type VehicleIdentity } from "@penta/autospec";
import { Photo } from "@/components/edition/photo";
import type {PhotoId} from "@/components/edition/photos";
import { Reference,sources } from "@/components/edition/reference";
import { Tile } from "@/components/edition/tile";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { vehicleMediaOf } from "@/lib/media-catalog";
import { NextAction } from "@/components/next-action";
import { technicalLabel, dimensions, precision, readingNotes } from "./technical-fr";
import { Feedback } from "@/components/feedback";

import { PressureReader } from "./pressure-reader";
import { TyreDate } from "./tyre-date";

const topics: Record<string,string> = { oil:"Huile moteur", tyres:"Pneus", battery:"Batterie", maintenance:"Entretien", problems:"Points de vigilance" };
import {services} from "./service-names";
export {services};
export function garageUrl(v: VehicleIdentity) {
  return "/autospec/garage?" + new URLSearchParams({make:v.make_slug, model:v.model_slug, gen:v.generation_slug, var:v.variant_slug});
}
function TechnicalPlate({v,topic}:{v:VehicleIdentity;topic?:string}) {
  const oil = v.oil.capacity_liters > 0;
  const service = Math.min(...v.services.map(s => s.interval_km));
  const [label,value] = topic === "battery" ? ["Batterie auxiliaire",v.battery.ah ? v.battery.ah+" Ah" : technicalLabel(v.battery.type)] :
    topic === "oil" ? ["Huile moteur",v.oil.capacity_liters.toLocaleString("fr-FR")+" L"] :
    topic === "maintenance" && Number.isFinite(service) ? ["Intervalle le plus court",service.toLocaleString("fr-FR")+" km"] :
    ["Pneus avant",v.tyres.front];
  return <figure className="as-plate">
    <svg viewBox="0 0 640 370" role="img" aria-label={label+" · "+value}>
      <g transform="translate(320 212)">
        <circle r="175" stroke="#616161" fill="#141414" strokeWidth="1"/>
        <circle r="156" stroke="#353535" fill="none" strokeWidth="22"/>
        {Array.from({length:101},(_,i)=><path key={i} d={i%10 ? "M0 -148v9" : "M0 -147v21"} transform={`rotate(${i*2.7-135})`} strokeWidth={i%10 ? 2 : 5} stroke={i<78 ? "#fff" : "#ff4221"}/>)}
        <g textAnchor="middle" fill="#fff">
          <text y="-66" fontSize="16" letterSpacing="2">{v.generation_slug.toUpperCase()}</text>
          <text y="3" fontFamily="Anton,Impact,sans-serif" fontSize="46" textLength="213" lengthAdjust="spacingAndGlyphs">{value}</text>
          <text y="39" fontSize="17">{label}</text>
          <path d="M-60 62H60" stroke="#f7250d" strokeWidth="6"/>
          <text y="97" fontSize="16" letterSpacing="2">{oil ? "MOTEUR" : "ÉLECTRIQUE"}</text>
        </g>
      </g>
    </svg>
    <figcaption>{v.make} · {v.model} · Référence à confirmer</figcaption>
  </figure>;
}

export function VehicleBanner({v,topic,children}: {v:VehicleIdentity;topic?:string;children?:ReactNode}) {
  const photo = vehicleMediaOf(v.make_slug,v.generation_slug);
  const modelShot:Partial<Record<string,PhotoId>>={"peugeot/p21":"auto-79","bmw/g20":"auto-143","tesla/highland":"auto-99","renault/5":"auto-55","ford/mk4":"auto-114"};
  const portrait = modelShot[v.make_slug+"/"+v.generation_slug];
  const autoPhoto=portrait==="auto-79" ?
    topic==="problems" ? "auto-66" : children || topic==="maintenance" ? "auto-80" : portrait :
    portrait==="auto-55" && (topic==="problems"||children) ? "auto-52" :
    portrait==="auto-143" && (topic==="maintenance"||children) ? "auto-155" : portrait;
  const partPhoto:PhotoId|undefined = topic==="tyres" ? "auto-416" : v.oil.capacity_liters > 0
    ? topic==="oil" ? "auto-215" : topic==="battery" ? "auto-245" : topic==="maintenance" && !autoPhoto ? "auto-212" : undefined
    : undefined;
  const wheel = topic === "tyres" && v.make_slug === "peugeot" && v.tyres.front.replace(" ","") === "195/55R16";
  const component = topic === "oil" ? 0 : topic === "battery" ? 1 : topic === "maintenance" ? 2 : topic === "tyres" && !wheel ? 3 : null;
  const src = wheel ? "/signatures/autospec.webp" : photo?.src ?? "/signatures/atelier.webp";
  return <section className="as-car">
    <div className="in-stack">
      <p className="in-kicker">{children ? "Mon garage" : topic ? topics[topic] : "Fiche véhicule"} · {v.generation} · {v.years[0]}–{v.years.at(-1)}</p>
      <h1>{v.make} {v.model.replace("3 Series","Série 3")}</h1>
      <p className="in-big">{v.variant} · {v.oil.capacity_liters ? v.engine_code : "Électrique"}</p>
      {children ?? <Link className="ed-action" href={garageUrl(v)}>Ajouter à mon garage</Link>}
      <a className="ed-text" href="#agenda">Prévoir ma prochaine intervention</a>
      <a className="ed-text" href="#carnet">Inscrire une facture au carnet</a>
    </div>
    {partPhoto ? <figure className="as-real">
      <Photo id={partPhoto} fit={topic==="battery"?"contain":"cover"} caption={topic==="tyres"?"Gonflage · Compresseur portatif":topic==="battery"?"Exemple de batterie · Référence à vérifier":topic==="oil"?"Appoint · Vérifiez le niveau sur sol plat":"Entretien en atelier · Exemple"}/>
    </figure> : autoPhoto && (topic!=="battery" || !v.oil.capacity_liters) ? <figure className="as-real">
      <Photo id={autoPhoto} caption={autoPhoto==="auto-52"?"Clio V restylée en 2023 · Exemple de carrosserie":autoPhoto==="auto-66"?"Habitacle GT Line · Conduite à droite":v.make+" "+v.model.replace("3 Series","Série 3")+" · Finition indicative"}/>
    </figure> : component !== null ? <figure>
      <Tile sheet="atelierparts" cell={component} alt={["Filtre à huile et jauge","Batterie auxiliaire","Disque et étrier de frein","Bande de roulement"][component]}/>
      <figcaption>Illustration technique · Pièce à confirmer selon la version</figcaption>

    </figure> : wheel || photo ? <figure>
      <Image src={src} width={1420} height={870} loading="eager" unoptimized alt={wheel ? "Peugeot 208 et marquage du pneu" : photo?.alt ?? "Détail de roue illustratif"} style={wheel ? {objectFit:"contain"} : undefined} />
      <figcaption>{wheel ? "Exemple de lecture du flanc" : photo?.credit ?? "Illustration de roue · modèle non représenté"}</figcaption>
    </figure> : <TechnicalPlate v={v} topic={topic}/>}
  </section>;
}

function WorkshopNote({v,topic}:{v:VehicleIdentity;topic:string}) {
  if (topic==="tyres") {
    const tyre = /^(\d+)\s*\/\s*(\d+)\s*R(\d+)/i.exec(v.tyres.front);
    return <>
      <p>{v.tyres.front === v.tyres.rear
        ? "La fiche indique la même dimension aux deux essieux. Sur l’étiquette de porte, repérez la ligne correspondant à vos pneus et à la charge du véhicule."
        : `La monte indiquée change entre l’avant (${v.tyres.front}) et l’arrière (${v.tyres.rear}). Lisez les deux flancs du même côté avant de choisir une pression.`}</p>
      {tyre && <p>Sur le pneu avant, {tyre[1]} donne la largeur en millimètres. Le flanc représente {tyre[2]} % de cette largeur, soit environ {Math.round(Number(tyre[1])*Number(tyre[2])/100)} mm. La jante mesure {tyre[3]} pouces.</p>}
    </>;
  }
  if (topic==="battery") return v.oil.capacity_liters===0
    ? <p>La batterie auxiliaire alimente les équipements de bord. Sa tension varie selon la version. Avant de commander, demandez au garage la référence exacte à partir du numéro de série. Si une alerte s’affiche, photographiez son libellé et suivez les consignes du véhicule. N’intervenez pas sur le circuit de traction.</p>
    : <p>Photographiez l’étiquette et les deux bornes dans le même cadre. Relevez la technologie, la capacité en Ah, le courant de démarrage en A et la position du +. Vérifiez les dimensions du bac avec le vendeur.</p>;
  return <>
    <p>Relevez dans le carnet la norme demandée pour le moteur {v.engine_code}. Cherchez ensuite cette référence sur le bidon. Deux huiles de même viscosité peuvent avoir des homologations différentes.</p>
    <p>Les {v.oil.capacity_liters.toLocaleString("fr-FR")} L indiqués correspondent à une vidange {v.oil.with_filter ? "avec changement du filtre" : "selon la fiche moteur"}. Pour un simple appoint, partez du niveau mesuré selon la notice. Ne versez jamais la capacité totale pour compléter le niveau.</p>
  </>;
}

function MaintenanceNote({v}:{v:VehicleIdentity}) {
  const oil=v.services.find(item=>item.id==="oil");
  if(!oil)return <p>Reprenez les dates et les kilométrages sur vos factures. Pour chaque ligne, retenez la première limite atteinte. Vérifiez les consignes du constructeur pour cette version.</p>;
  return <p>Une vidange faite à 20 000 km donnerait ici une prochaine échéance à {(20000+oil.interval_km).toLocaleString("fr-FR")} km ou {oil.interval_months} mois après l’intervention, selon la première limite atteinte. Comparez cet exemple au carnet du véhicule.</p>;
}

export function Schedule({v, due}: {v:VehicleIdentity;due?:(VehicleIdentity["services"][number] & {km_left:number})[]}) {
  return <div className="as-service">
    {(due ?? v.services).map(item => {
      const left = due?.find(s => s.id === item.id)?.km_left;
      return <div className="in-row" key={item.id}>
        <div><strong>{services[item.id] ?? item.name}</strong><small>{item.spec && technicalLabel(item.spec)}</small></div>
        <div>
          <span>Tous les {item.interval_km.toLocaleString("fr-FR")} km ou {item.interval_months} mois</span>
          {left != null && <span className={left <= 5000 ? "as-due" : undefined}>{left ? `Dans ${left.toLocaleString("fr-FR")} km` : "Échéance atteinte"}</span>}
        </div>
      </div>;
    })}
  </div>;
}

function recallPortal(v:VehicleIdentity) {
  const local: Record<string,{href:string;sourceName:string}>={
    peugeot:{href:sources.peugeot2,sourceName:"Peugeot France"},bmw:{href:sources.bmw2,sourceName:"BMW Group"},renault:{href:sources.renault2,sourceName:"Renault France"}
  };
  return local[v.make_slug];
}
export function Recalls({v}: {v:VehicleIdentity}) {
  return <div className="in-stack">
    <h2>Rappels et alertes</h2>
    <p>Le numéro de série (VIN) est indispensable. Seul le constructeur peut confirmer les rappels en cours. Si un voyant rouge s’allume, arrêtez-vous en sécurité.</p>
    {v.make_slug==="bmw" || v.make_slug==="renault" ? <Reference source={v.make_slug==="bmw"?"bmw2":"renault2"}
      title={"Vérifier le numéro de série chez "+v.make} body="Le VIN comporte 17 caractères. Sur une carte grise française, il se trouve en case E. Le contrôle se fait sur le site du constructeur." link={"Ouvrir le contrôle "+v.make}/> :
      v.make_slug==="peugeot" ? <Reference source="peugeot2" title="Votre Peugeot est-elle concernée ?"
      body="Retrouvez les 17 caractères du VIN sur la carte grise. Saisissez-les uniquement chez Peugeot. Les interventions de rappel sont gratuites." link="Vérifier chez Peugeot France"/> :
      v.recalls.map(r => <a className="ed-text" key={r.id} href={r.source_url}>{r.source_url.includes("nhtsa.gov") ? "NHTSA · véhicules du marché américain uniquement (anglais)" : "Site du constructeur · "+v.make}</a>)}
    {v.issues.map((issue,i) => {
      const note=readingNotes.get(issue.id);
      return <article className="as-caution" key={issue.id}>
        <h3>{note?.title ?? `Note technique ${i+1}`}</h3>
        {note && <p>{note.body}</p>}
        <details><summary>Lire la note d’origine en anglais</summary>
          <div lang="en"><strong>{issue.title}</strong><p>{issue.summary}</p><p>{issue.when_to_stop}</p></div>
        </details>
      </article>;
    })}
  </div>;
}

export function VehicleFile({v,topic,tyre}: {v:VehicleIdentity;topic?:string;tyre?:string}) {
  const measured = typeof tyre === "string" && /^\d{3}\/\d{2}R\d{2}$/.test(tyre) ? tyre : "";
  const matches = measured === v.tyres.front.replaceAll(" ","");
  const query = measured ? "?tyre="+encodeURIComponent(measured) : "";
  const vehicleLink = (section?:string) => vehicleUrl(v,section)+query;
  const scope = fitmentScopeOf(v);
  const related = VEHICLES.find(other => other.id !== v.id && other.make_slug === v.make_slug &&
    other.model_slug === v.model_slug && other.generation_slug === v.generation_slug && other.variant === v.variant);
  const years = (car:VehicleIdentity) => car.years[0]+"–"+car.years.at(-1);
  const source = v.recalls[0];
  const portal=recallPortal(v);
  const oil = v.oil.capacity_liters > 0;
  const items = Object.keys(topics).filter(t => t !== "oil" || oil);
  const values = {
    oil: [[technicalLabel(v.oil.viscosity),"Viscosité"],[technicalLabel(v.oil.spec),"Norme"],[v.oil.capacity_liters.toLocaleString("fr-FR")+" L",v.oil.with_filter ? "Avec filtre" : "Capacité"]],
    tyres:[[v.tyres.front,"Dimension avant"],[measured && !matches ? "À relever" : v.tyres.pressure_bar_front.toLocaleString("fr-FR")+" bar","Avant · à confirmer"],[v.tyres.rear,"Dimension arrière"],[measured && !matches ? "À relever" : v.tyres.pressure_bar_rear.toLocaleString("fr-FR")+" bar","Arrière · à confirmer"]],
    battery:[[oil ? technicalLabel(v.battery.type) : "Basse tension",oil ? "Technologie" : "Batterie auxiliaire"],[v.battery.ah ? v.battery.ah+" Ah" : "À vérifier","Capacité"]],
  };
  const relevant = topic && Object.hasOwn(values,topic) ? values[topic as keyof typeof values] : null;
  return <main data-page-title={`${v.make} ${v.model} ${v.variant} · ${v.generation} ${years(v)} · ${topic ? topics[topic] : "Fiche véhicule"}`}>
    <VehicleBanner v={v} topic={topic}/>
    {related && <aside className="as-match">
      <div>
        <strong>Deux fiches portent le nom {v.model} {v.variant}.</strong>
        <p>{v.engine_code !== related.engine_code
          ? `Ici, le moteur ${v.engine_code} est associé à des pneus ${v.tyres.front}. Sur l’autre fiche, le moteur ${related.engine_code} est associé à des ${related.tyres.front}.`
          : `Les années se chevauchent. Cette fiche couvre ${years(v)}, l’autre ${years(related)}. Les données d’entretien peuvent différer.`}
          {" "}Faites confirmer la version avec le numéro de série avant de choisir une pièce, une huile ou une pression.</p>
      </div>
      <Link href={vehicleUrl(related,topic)+query} className="ed-text">Voir la fiche {related.engine_code} · {years(related)}</Link>
    </aside>}
    {measured && <div className="as-comparison" role="status"><strong>Votre relevé · {measured}</strong>
      <p>Référence avant · {v.tyres.front}. {matches ? "La dimension correspond au catalogue. Confirmez-la sur l’étiquette de porte." : "Dimensions différentes. N’utilisez pas les pressions du catalogue pour cette monte. Vérifiez l’homologation et la pression auprès du constructeur."}</p></div>}
    <nav className="in-nav" aria-label="Fiche technique">
      <Link aria-current={!topic ? "page" : undefined} href={vehicleLink()}>Vue d’ensemble</Link>
      {items.map(t => <Link key={t} aria-current={t === topic ? "page" : undefined} href={vehicleLink(t)}>{topics[t]}</Link>)}
    </nav>
    {!topic && <section className="as-values in-section" id="systems">
      {oil && <Link href={vehicleLink("oil")}><strong>{v.oil.capacity_liters.toLocaleString("fr-FR")} L</strong>Huile moteur<small>{technicalLabel(v.oil.spec)}</small></Link>}
      <Link href={vehicleLink("tyres")}><strong>{v.tyres.front}</strong>Pneus avant<small>{measured && !matches ? "Monte à vérifier" : v.tyres.pressure_bar_front.toLocaleString("fr-FR")+" bar · à confirmer"}</small></Link>
      <Link href={vehicleLink("battery")}><strong>{oil ? technicalLabel(v.battery.type) : "Basse tension"}</strong>Batterie<small>{v.battery.ah ? v.battery.ah + " Ah" : "Vérifier l’étiquette"}</small></Link>
      <Link href={vehicleLink("maintenance")}><strong>{v.services.length}</strong>Opérations d’entretien</Link>
    </section>}
    {relevant && <section className="as-values in-section">{relevant.map(([value,label]) =>
      <div key={label}><strong>{value}</strong>{label}</div>)}</section>}
    <div className="in-section">
      <SaveCase site="autospec" label="Garder cette fiche" name={v.make+" "+v.model+" · "+v.generation+" · "+v.variant}
        detail={(topic?topics[topic]:"Vue d’ensemble")+(measured?" · "+measured:"")+" · "+years(v)}
        url={vehicleLink(topic)}/>
    </div>
    <Workshop v={v} topic={topic} reading={measured} href={!topic?vehicleLink("tyres"):topic==="maintenance"?garageUrl(v):undefined}/>
    {topic==="tyres" && v.make_slug==="peugeot" && v.model==="308" && <MotionGuide site="autospec"/>}
    <section className="in-section in-split">
      {!topic || topic === "maintenance" ? <div className="in-stack"><h2>Intervalles d’entretien</h2><p>Ces repères du catalogue sont indicatifs. Vérifiez le plan d’entretien à jour de votre {v.make} {v.model} avant de prendre rendez-vous.</p><MaintenanceNote v={v}/><Schedule v={v}/></div> :
        topic === "problems" ? <Recalls v={v}/> :
        <div className="in-stack"><h2>{topic === "tyres" ? "Avant de gonfler" : topic === "battery" ? "Avant le remplacement" : "Avant la vidange"}</h2>
          <WorkshopNote v={v} topic={topic}/>
          {topic==="tyres" && <Reference source="pressure" title="Quand mesurer la pression ?" body="Michelin conseille de mesurer à froid, après deux heures à l’arrêt ou moins de 3 km à faible vitesse. Retenez la pression donnée par le constructeur sur l’étiquette du véhicule." link="Conseils Michelin"/>}
          {topic==="tyres" && <><PressureReader/><TyreDate/></>}
          <Link className="ed-text" href={vehicleLink("maintenance")}>Consulter le calendrier d’entretien</Link>
        </div>}
      <aside className="in-panel in-stack">
        <h2>Est-ce ma version ?</h2>
        <p>{v.make} {v.model} · {v.generation} · {v.variant}{oil && " · "+v.engine_code}</p>
        <p>Marchés · {v.market.map(m=>m==="EU"?"Union européenne":m==="US"?"États-Unis":m).join(", ") || "À confirmer"}</p>
        <p>{oil ? "Sur la facture d’entretien, cherchez le code "+v.engine_code+"." : "Relevez l’année de fabrication et la version de votre véhicule."} Le garage peut retrouver la configuration avec le numéro de série, en case E de la carte grise française.</p>
        <details><summary>Quels critères restent à vérifier ?</summary>
          <p>Version · {precision[scope.confidence]}</p>
          <p>Critères · {scope.requiredDimensions.map(key=>dimensions[key]).join(", ")}</p>
          <p>Informations manquantes · {scope.missingDimensions.map(key=>dimensions[key]).join(", ") || "Aucun champ manquant"}</p>
          <p>{scope.trim?.join(", ")} {scope.wheelConfig}</p>
        </details>
        <Link className="ed-action" href={garageUrl(v)+(measured ? "&tyre="+encodeURIComponent(measured) : "")}>Renseigner mon kilométrage</Link>
      </aside>
    </section>
    <section className="in-section in-split">
      {topic !== "problems" ? <Recalls v={v}/> : <Link className="ed-text" href={vehicleLink()}>Revoir la fiche technique</Link>}
      <div><NextAction site="autospec" entityId={v.id} official={portal ? {...portal,label:"Vérifier les rappels"} : source?.source_url ? {href:v.make_slug==="peugeot" ? sources.peugeot2 : source.source_url,label:"Vérifier les rappels avec le VIN",sourceName:v.make_slug==="peugeot" ? "Peugeot France" : source.source_url.includes("nhtsa.gov") ? "NHTSA · États-Unis" : v.make} : undefined}/>
      <Feedback site="autospec" entityId={v.id}/></div>
    </section>
  </main>;
}
