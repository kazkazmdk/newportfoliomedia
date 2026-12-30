"use client";
import { SaveCase } from "@/components/edition/saved";


import { hardwareName } from "./labels";
import { planPorts } from "./port-plan";
import { baseline,options,testCable } from "./cables";
import { SaveNote } from "@/components/edition/save-note";
import { CABLES, CHARGERS, DEVICES } from "@penta/chargematch";
import { useState } from "react";
import Link from "next/link";
import { Photo } from "@/components/edition/photo";
import { Feedback } from "@/components/feedback";

const goals = {MINIMUM_WEIGHT:"Puissance minimale", PORTS:"Nombre de ports", FASTEST_CHARGING:"Rapidité"};

export function KitApp({initial={}}:{initial?:Record<string,string|string[]|undefined>}) {
  const requested=typeof initial.devices==="string"?initial.devices.split(","):[];
  const known=DEVICES.filter(d=>requested.includes(d.slug)).map(d=>d.slug);
  const preference=Object.keys(goals).find(id=>id===initial.goal) as keyof typeof goals|undefined;
  const [goal, setGoal] = useState<keyof typeof goals>(preference??"MINIMUM_WEIGHT");
  const [chosen,setChosen] = useState(known.length?known:["iphone-16","macbook-air-13-m3","steam-deck","airpods-pro-usbc","apple-watch"]);
  const [wire,changeWire] = useState(options.find(c=>c.slug===initial.cable)?.slug??baseline.slug);
  const cable=options.find(c=>c.slug===wire)!;
  const [query,filter] = useState("");
  const listed = DEVICES.filter(d=>hardwareName(d.name).toLowerCase().includes(query.trim().toLowerCase()));
  const devices = DEVICES.filter(d => chosen.includes(d.slug) && d.connector === "USB-C");
  const ranked=devices.length ? CHARGERS.map(c=>planPorts(devices,c,cable)).filter(row=>row.plugs.length) : [];
  ranked.sort((a,b)=>b.plugs.length-a.plugs.length || (goal==="PORTS" ? b.ports-a.ports :
    goal==="FASTEST_CHARGING" ? b.total-a.total : a.charger.total_watts-b.charger.total_watts) || b.total-a.total);
  const first=ranked[0];
  const pending=devices.filter(d=>!first?.plugs.some(p=>p.device===d));
  return <main>
    <div className="cm-unit">
      <Photo id="charge-253" caption="Blocs secteur USB · Exemples de formats"/>
      <div className="in-stack">
        <p className="in-kicker">Mon kit · {chosen.length} appareil{chosen.length > 1 ? "s" : ""}</p>
        <h1>Quel appareil sur quel port ?</h1>
        <p>Vous partez avec un seul chargeur ? Cochez les appareils à recharger ensemble pour savoir où brancher chacun.</p>
        <a className="ed-action" href="#selection">Composer mon kit</a>
      </div>
    </div>
    <section className="in-section in-split" id="selection">
      <div className="in-stack">
        <h2>Dans mon sac</h2>
        <label>Rechercher un appareil<input type="search" value={query} placeholder="iPhone, Galaxy, MacBook…" onChange={e=>filter(e.target.value)}/></label>
        <div className="cm-filter">{!listed.length && <p>Aucun appareil trouvé.</p>}{listed.map(d => <label className="in-row" key={d.id}>
          <span><input type="checkbox" checked={chosen.includes(d.slug)} onChange={e => setChosen(e.target.checked ? [...chosen,d.slug] : chosen.filter(id => id !== d.slug))}/>{hardwareName(d.name)}</span>
          <span>{d.max_watts} W</span>
        </label>)}</div>
        <a className="ed-text" href="#resultats">Voir le classement</a>
        <p>{DEVICES.filter(d=>chosen.includes(d.slug)).map(d=>hardwareName(d.name)).join(" · ")}</p>
        {chosen.length>0&&<SaveCase site="chargematch" label="Garder mon kit"
          name={chosen.length+" appareil"+(chosen.length>1?"s":"")+" · "+goals[goal].toLowerCase()}
          detail={DEVICES.filter(d=>chosen.includes(d.slug)).map(d=>hardwareName(d.name)).join(" · ")}
          url={"/chargematch/kit?"+new URLSearchParams({devices:chosen.slice().sort().join(","),goal,cable:wire})+"#resultats"}/>}
        <button className="ed-text" onClick={()=>setChosen([])}>Vider mon sac</button>
      </div>
      <div className="in-stack in-panel" id="resultats">
        <h2>Ma priorité</h2>
        <label>Câble sur chaque port<select value={wire} onChange={e=>changeWire(e.target.value)}>
          {options.map(c=><option key={c.id} value={c.slug}>{c===testCable ? "USB-C 100 W · simulation" : c.tag==="UNKNOWN" ? "Sans marquage · 60 W supposés" : hardwareName(c.name)}</option>)}
        </select></label>
        <div className="in-actions">{(Object.keys(goals) as (keyof typeof goals)[]).map(g =>
          <button key={g} className="cm-port" aria-pressed={goal === g} onClick={() => setGoal(g)}>{goals[g]}</button>)}</div>
        <div aria-live="polite">
          {!devices.length && <p>Sélectionnez au moins un appareil USB-C.</p>}
          {devices.length>0 && !first && <p>Aucune combinaison compatible dans le catalogue. Vérifiez le câble.</p>}
          {first && <div data-nosnippet="" className="cm-plan" key={first.charger.slug+first.plugs.map(p=>p.device.slug+p.port+p.watts).join(",")}>
            <span>Charge simultanée · {first.plugs.length} sur {devices.length} appareils USB-C</span>
            <h3>{hardwareName(first.charger.name)}</h3>
            <div className="cm-division">
              <p>{first.total} W estimés pour {first.plugs.length} appareil{first.plugs.length>1?"s":""}</p>
              <div className="cm-shares">{first.plugs.map(p=><i key={p.port} style={{flex:p.watts}}/>)}</div>
              <div>{first.plugs.map(p=><small key={p.port}>{p.port.toUpperCase()} · {p.watts} W</small>)}</div>
            </div>
            {first.plugs.map((plug,i)=><Link style={{animationDelay:i*.2+"s"}} className="cm-plug" key={plug.port} href={`/chargematch/${plug.device.slug}/with/${first.charger.slug}?port=${plug.port}&cable=${wire}&used=${first.plugs.filter(p=>p!==plug).map(p=>p.port).join(",")}`}>
              <b>{plug.port.toUpperCase()}</b><span>{hardwareName(plug.device.name)}</span><strong>{plug.watts} W</strong>
            </Link>)}
            {chosen.includes("iphone-16") && <small>iPhone 16 · repère filaire de 20 W. Le pic réel varie pendant la charge.</small>}
            {!!pending.length && <p>À charger séparément ou à vérifier · {pending.map(d=>hardwareName(d.name)).join(", ")}.</p>}
            <SaveNote label="Télécharger le plan de charge" title={"ChargeMatch · "+hardwareName(first.charger.name)}
              lines={["Valeurs de comparaison USB-C, hors MagSafe · câble "+cable.max_watts+" W sur chaque port",...first.plugs.map(p=>p.port.toUpperCase()+" · "+hardwareName(p.device.name)+" · "+p.watts+" W"),...pending.map(d=>"À vérifier séparément · "+hardwareName(d.name))]}/>
          </div>}
          {ranked.slice(1,3).map(row=><details key={row.charger.id}>
            <summary>{hardwareName(row.charger.name)} · {row.plugs.length} en même temps</summary>
            {row.plugs.map(p=><p key={p.port}>{p.port.toUpperCase()} · {hardwareName(p.device.name)} · {p.watts} W</p>)}
          </details>)}
        </div>
        {chosen.length > devices.length && <p>À prévoir à part · {DEVICES.filter(d=>chosen.includes(d.slug)&&d.connector!=="USB-C").map(d=>hardwareName(d.name)+(d.connector==="Watch"?" avec son galet":" avec son câble Lightning")).join(", ")}.</p>}
        <small>On privilégie le bloc qui alimente le plus d’appareils à la fois. En cas d’égalité, votre priorité départage les blocs. « Rapidité » compare les watts disponibles pour l’ensemble des appareils.</small>
        <details><summary>Lire l’étiquette d’un chargeur</summary>
          <p>Vérifiez les tensions et les intensités imprimées sur le bloc. Câbles du catalogue · {CABLES.map(c => c.tag === "UNKNOWN" ? "USB-C sans marquage" : hardwareName(c.name)).join(" · ")}</p>
        </details>
        <Feedback site="chargematch" />
      </div>
    </section>
  </main>;
}
