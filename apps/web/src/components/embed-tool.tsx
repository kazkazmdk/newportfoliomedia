"use client";

import { useEffect, useState } from "react";
import type { SiteId } from "@penta/monetization";
import { fr } from "@/app/fixcode/french";
import { SaveNote } from "./edition/save-note";
import { Wordmark } from "./edition";

const widgets: Record<SiteId,{title:string; path:string; fields:[string,string,string][]}> = {
  fixcode: {
    title:"Lire un code",path:"diagnose",
    fields:[["brand","Marque","samsung"],["appliance","Type d’appareil","washer"],["error","Code d’erreur","4C"]],
  },
  wearthere: {
    title:"Préparer ma valise",path:"packing",
    fields:[["destination","Destination","rome"],["month","Mois de départ (1 à 12)","7"]],
  },
  autospec: {
    title:"Identifier ma voiture",path:"vehicle",
    fields:[["make","Marque","peugeot"],["model","Modèle","208"],["generation","Génération","p21"],["variant","Motorisation","1-2-puretech"]],
  },
  chargematch: {
    title:"Vérifier la charge",path:"compatibility",
    fields:[["device","Appareil","macbook-air-13-m3"],["charger","Chargeur","anker-100w-2c"]],
  },
  tripcost: {
    title:"Comparer un trajet",path:"compare",
    fields:[["origin","Départ","paris"],["destination","Arrivée","lyon"],["travellers","Voyageurs","2"]],
  },
};

const examples: Record<SiteId,[string,string[]][]> = {
  fixcode:[["Samsung 4C",["samsung","washer","4C"]],["Bosch E15",["bosch","dishwasher","E15"]],["Samsung 5C",["samsung","washer","5C"]]],
  autospec:[["Peugeot 208",["peugeot","208","p21","1-2-puretech"]],["BMW 320d",["bmw","3-series","g20","320d-b47"]],["Tesla Model 3",["tesla","model-3","highland","rwd"]]],
  chargematch:[["MacBook Air",["macbook-air-13-m3","anker-100w-2c"]],["iPhone 16",["iphone-16","apple-20w"]],["Apple Watch",["apple-watch","apple-20w"]]],
  wearthere:[["Rome en juillet",["rome","7"]],["Lisbonne en octobre",["lisbon","10"]],["Sydney en janvier",["sydney","1"]]],
  tripcost:[["Paris – Lyon",["paris","lyon","2"]],["Paris – Lille",["paris","lille","3"]],["Berlin – Munich",["berlin","munich","4"]]],
};
// Les noms affichés restent lisibles. Seuls les identifiants sont envoyés au calculateur.
const display:Record<string,string>={
  samsung:"Samsung",bosch:"Bosch",washer:"Lave-linge",dishwasher:"Lave-vaisselle",fridge:"Réfrigérateur",dryer:"Sèche-linge",oven:"Four",
  rome:"Rome",lisbon:"Lisbonne",sydney:"Sydney",paris:"Paris",lyon:"Lyon",lille:"Lille",london:"Londres",berlin:"Berlin",munich:"Munich",
  peugeot:"Peugeot",bmw:"BMW",tesla:"Tesla","3-series":"Série 3","model-3":"Model 3",p21:"P21",g20:"G20",highland:"Highland",
  "1-2-puretech":"1.2 PureTech","320d-b47":"320d B47",rwd:"Propulsion","macbook-air-13-m3":"MacBook Air 13 pouces (M3)",
  "anker-100w-2c":"Anker 100 W · 2 ports USB-C","iphone-16":"iPhone 16","apple-20w":"Apple 20 W","apple-watch":"Apple Watch"
};
function readable(id:string){
  return Object.hasOwn(display,id)?display[id]:id;
}
function asId(value:string,key:string){
  if(key==="error")return value.trim().toUpperCase();
  const normalized=value.trim().toLocaleLowerCase("fr-FR");
  return Object.keys(display).find(id=>display[id].toLocaleLowerCase("fr-FR")===normalized) ?? normalized;
}
// Only offer a hand-off for the exact parameters that returned a result.
function continueTo(site:SiteId,input:Record<string,string|number>){
  const q=(values:Record<string,string|number>)=>new URLSearchParams(Object.entries(values).map(([k,v])=>[k,String(v)])).toString();
  const part=(key:string)=>encodeURIComponent(String(input[key]));
  switch(site){
    case "fixcode":return ["/fixcode/diagnose?"+q({brand:input.brand,appliance:input.appliance,code:input.error}),"Continuer le diagnostic"];
    case "autospec":return ["/autospec/garage?"+q({make:input.make,model:input.model,gen:input.generation,var:input.variant}),"Calculer ma prochaine révision"];
    case "wearthere":return ["/wearthere/"+part("destination")+"/"+("january february march april may june july august september october november december".split(" ")[Number(input.month)-1])+"/packing#essayage","Essayer les tenues"];
    case "chargematch":return ["/chargematch/"+part("device")+"/with/"+part("charger")+"#branchement","Choisir ma prise et mon câble"];
    case "tripcost":return ["/tripcost/"+part("origin")+"/to/"+part("destination")+"?"+q({travellers:input.travellers})+"#mon-budget","Vérifier mon budget"];
  }
}
function summarize(site:SiteId, data:Record<string,unknown>) {
  switch(site) {
    case "autospec": return `Moteur ${data.engine} · ${Array.isArray(data.schedule) ? data.schedule.length : 0} opérations d’entretien`;
    case "fixcode": {
      const question = data.next_question as {text:string} | null;
      if (data.risk === "STOP_USE" || data.self_service_blocked || (!question && data.risk === "PROFESSIONAL_ONLY")) return "Interrompez les vérifications et contactez un technicien.";
      return question ? `${fr(question.text)} Observez sans démontage. En cas de fuite ou d’odeur de brûlé, arrêtez l’appareil et contactez un technicien.` : "Consultez les consignes de sécurité du guide avant toute intervention.";
    }
    case "wearthere": return `${Array.isArray(data.pieces) ? data.pieces.length : 0} pièces · ${Number(data.weight_kg).toLocaleString("fr-FR")} kg estimés`;
    case "chargematch": return data.compatible ? `Câble ${data.cable_watts} W · ${data.comparison_only ? "Référence filaire" : "Puissance maximale estimée"} · ${data.max_power} W` : "Cette combinaison n’est pas compatible.";
    case "tripcost": {
      const mode = Array.isArray(data.modes) && data.modes.find(m => m.mode === data.best);
      const labels:Record<string,string> = {car:"Voiture",ev:"Voiture électrique",train:"Train",bus:"Bus",rideshare:"VTC",flight:"Avion"};
      return mode ? `${labels[mode.mode]} · ${mode.cash_eur} € estimés pour le groupe · ${Math.floor(mode.minutes_door/60)} h ${String(mode.minutes_door%60).padStart(2,"0")} · Tarif à vérifier` : "Aucune comparaison disponible.";
    }
  }
}

async function log(site:SiteId, name:string) {
  await fetch("/api/v1/events", {method:"POST",headers:{"content-type":"application/json"},
    body:JSON.stringify({name,site,path:`/embed/${site}`})}).catch(() => undefined);
}
export function EmbedTool({site,query,inline=false}: {site: SiteId;query:Record<string,string|string[]|undefined>;inline?:boolean}) {
  const [result,setResult] = useState<Record<string,unknown> | null>(null);
  const [next,setNext]=useState<string[]>([]);
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);
  const widget = widgets[site];
  const [values,setValues]=useState(()=>widget.fields.map(([id,,fallback])=>{
    const v=query[id]; return readable((Array.isArray(v)?v[0]:v)||fallback);
  }));
  function select(next:string[]){
    setValues(next); setResult(null); setMessage("");
  }
  useEffect(() => { void log(site,"widget_loaded"); },[site]);
  return <div className={inline ? "demo-inline in-stack" : ""}>
    {!inline && <div className="in-head"><Wordmark site={site}/></div>}
    <form className="in-stack" onSubmit={async e => {
      e.preventDefault();
      const values = new FormData(e.currentTarget);
      const body = Object.fromEntries(widget.fields.map(([k]) => [k,["month","travellers"].includes(k) ? Number(values.get(k)) : asId(String(values.get(k)??""),k)]));
      setResult(null);
      setMessage("");
      setBusy(true);
      try {
        const response = await fetch(`/api/${site}/${widget.path}`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});
        if (!response.ok) {
          setMessage(response.status === 404 ? "Aucun résultat pour cette combinaison. Sélectionnez un exemple au-dessus du formulaire pour repartir de valeurs reconnues." : "Service indisponible. Réessayez plus tard.");
          return;
        }
        setNext(continueTo(site,body));
        setResult(await response.json());
        void log(site,"widget_completed");
      } catch {
        setMessage("Connexion impossible. Réessayez plus tard.");
      } finally {setBusy(false);}
    }}>
      {inline ? <h2>{widget.title}</h2> : <h1>{widget.title}</h1>}
      <p>{({
        fixcode:"Recopiez le code tel qu’il apparaît sur l’écran. Un 5 peut ressembler à un S.",
        autospec:"Une même voiture existe avec plusieurs moteurs. Pour la 208 de cet exemple, cherchez P21 et 1.2 PureTech.",
        wearthere:"Choisissez une ville puis changez le mois. Entrez 1 pour janvier ou 7 pour juillet.",
        chargematch:"Les boutons remplissent les deux références. Le résultat suppose que les autres ports du chargeur sont libres.",
        tripcost:"Commencez par une liaison proposée. Modifiez le nombre de voyageurs entre 1 et 6 pour comparer le prix total."
      })[site]}</p>
      <div className="demo-presets">{examples[site].map(([label,fields])=><button type="button" disabled={busy} key={label} aria-pressed={fields.every((v,i)=>readable(v)===values[i])} onClick={()=>select(fields.map(readable))}>{label}</button>)}</div>
      {widget.fields.map(([key,label],i) => {
        const max = key === "month" ? 12 : key === "travellers" ? 6 : undefined;
        return <label key={key}>{label}<input required name={key} type={max ? "number":"text"} min={max ? 1:undefined} max={max} readOnly={busy} value={values[i]} onChange={event=>select(values.map((v,j)=>j===i ? event.target.value : v))}/></label>;
      })}
      <button className="ed-action" disabled={busy}>{busy ? "Calcul…" : "Voir le résultat"}</button>
      <div data-nosnippet="" role="status">{result ? summarize(site,result) : message}</div>
      {result && next.length>0 && <a className="ed-text" href={next[0]} target={inline?undefined:"_blank"} rel="noopener">{next[1]} →</a>}
      {result && inline && <SaveNote title={site+" · exemple de réponse"} label="Télécharger la réponse" lines={[JSON.stringify(result,null,2)]}/>}
      {result && <div data-nosnippet=""><details><summary>Données techniques</summary><pre>{JSON.stringify(result,null,2)}</pre></details></div>}
    </form>
  </div>;
}
