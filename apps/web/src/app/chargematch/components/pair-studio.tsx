"use client";
import {Lab} from "../lab";
import {Reports} from "@/components/edition/field-reports";
import {Tandem} from "../tandem";
import { SaveCase } from "@/components/edition/saved";


import { PowerDemo } from "./power-demo";
import { MotionGuide } from "@/components/edition/motion-guide";
import { hardwareName } from "../labels";
import { baseline, options, testCable } from "../cables";
import { CHARGERS, DEVICES, allocate, compatibility, powerChain, type ChargerProfile, type DeviceProfile } from "@penta/chargematch";
import { useState } from "react";
import Link from "next/link";
import { PowerSource } from "@/components/edition/reference";
import { Photo } from "@/components/edition/photo";
import { compareCables } from "../cable-comparison";
import { Hardware } from "../hardware";
import { NextAction } from "@/components/next-action";
import { Feedback } from "@/components/feedback";

const limits = {device:"l’appareil",port:"le port",allocation:"le partage entre les ports",protocol:"le protocole de charge",cable:"le câble"};

export function PairStudio({ device, charger, official, initial={} }: {
  initial?: Record<string,string|string[]|undefined>;
  device: DeviceProfile;
  charger: ChargerProfile;
  official?: {href:string;label:string;sourceName:string};
}) {
  const [port, setPort] = useState(charger.ports.find(p => p.id === initial.port)?.id ?? charger.ports[0].id);
  const [extra, setExtra] = useState<string[]>(charger.ports.map(p=>p.id).filter(id => id !== port && typeof initial.used === "string" && initial.used.split(",").includes(id)));
  const [wire, setWire] = useState(options.find(c=>c.slug === initial.cable)?.slug ?? baseline.slug);
  const cable = options.find(c => c.slug === wire)!;
  const used = [port,...extra];
  const multi = allocate(charger, used);
  const documented = multi.ports.length === used.length && used.every(id => multi.ports.includes(id));
  const result = compatibility(device, charger, cable,used);
  const chain = powerChain({ device, charger, cable, selectedPort:port, usedPorts:used });
  const weak = chain.watts < device.min_watts;
  const blocked = device.connector !== "USB-C" || /^a/i.test(port) || weak;
  const accessory = device.connector!=="USB-C";
  const socket = /^a/i.test(port)?"USB-A":"USB-C";
  const reason = device.connector === "Watch" ? `Utilisez le galet magnétique de la montre. Pour ce port, son câble doit se terminer par une fiche ${socket}.` :
    device.connector !== "USB-C" ? `Il faut un câble ${/^a/i.test(port)?"USB-A":"USB-C"} vers ${device.connector}. La fiche USB-C du câble testé ne rentre pas dans l’appareil.` :
    /^a/i.test(port) ? "Ce câble a deux fiches USB-C. Sur ce bloc USB-A, il vous faut un câble USB-A vers USB-C ou un autre chargeur." :
    !documented ? "Répartition inconnue. Libérez les autres ports." :
    chain.cableCap < device.min_watts ? `Le câble limite la charge à ${chain.cableCap} W. Cet appareil demande au moins ${device.min_watts} W.` :
    `Puissance insuffisante. Il faut au moins ${device.min_watts} W avec un protocole compatible. Essayez un autre port ou un autre bloc.`;
  const values = [["Appareil",chain.deviceCap],["Câble",chain.cableCap],["Port",chain.portCap],["Part disponible",chain.allocationCap],["Protocole",chain.protocolCap]] as const;
  const nextCable=weak && device.connector==="USB-C" && documented && !/^a/i.test(port)
    ? options.filter(c=>c.tag!=="UNKNOWN" && powerChain({device,charger,cable:c,selectedPort:port,usedPorts:used}).watts>=device.min_watts).sort((a,b)=>a.max_watts-b.max_watts)[0] : undefined;
  const single=powerChain({device,charger,cable,selectedPort:port,usedPorts:[port]});
  const alternative=powerChain({device,charger,cable:testCable,selectedPort:port,usedPorts:used});
  const advice = used.length>1 && single.watts>chain.watts
    ? `En débranchant les autres appareils, vous pourriez passer de ${chain.watts} à ${single.watts} W sur ${port.toUpperCase()}.`
    : alternative.watts>chain.watts && cable.tag!=="UNKNOWN"
    ? `Le câble limite la charge. Avec un câble USB-C de 100 W, vous pourriez atteindre ${alternative.watts} W sur ce port.`
    : device.slug==="iphone-16" && chain.watts>=20 ? "Vous atteignez les 20 W recommandés par Apple pour la charge rapide filaire. Le pic réellement absorbé reste inconnu."
    : chain.watts===chain.deviceCap ? "Ce branchement atteint la valeur de référence de l’appareil. Un bloc plus puissant ne change pas cette estimation."
    : `La puissance est limitée par ${limits[chain.limitingComponent]}.`;
  const forecasts=documented ? compareCables(device,charger,port,used) : [];
  const peak=Math.max(0,...forecasts.map(f=>f.watts));
  const topCable=forecasts.find(f=>f.watts===peak)?.cable;
  const entity = device.id + "+" + charger.id;
  const reportKey=port+":"+cable.slug+":"+extra.slice().sort().join(",");
  const meter=!accessory&&socket==="USB-C"&&cable!==testCable;
  return <main data-page-title={hardwareName(device.name)+" avec "+hardwareName(charger.name)}>
    <section className="cm-unit">
      <figure className="cm-hardware">
        <Hardware slug={device.slug} connector={device.connector}/>
        <figcaption className="cm-board">{charger.ports.map(socket=>
          <button aria-label={"Choisir le port "+socket.label} key={socket.id} aria-pressed={port===socket.id} onClick={()=>{setPort(socket.id);setExtra([]);}}>
            <span className={/^a/i.test(socket.id) ? "socket-a" : ""} aria-hidden="true"/>
            {socket.label} · {used.includes(socket.id) ? (documented ? multi.byPort?.[socket.id]+" W" : "?") : "libre"}
          </button>)}</figcaption>
      </figure>
      <div className="in-stack">
        <p className="in-kicker">Simulation · Port {port.toUpperCase()}</p>
        <h1>{hardwareName(device.name)}</h1>
        <p className="in-big">{hardwareName(charger.name)}</p>
        <div className="cm-verdict in-stack" data-nosnippet="" aria-live="polite">
          {blocked ? <p><b>Branchement à revoir.</b> {reason}</p> : !documented ? <p>Cette combinaison de ports n’est pas documentée. Essayez un autre branchement.</p> : <>
            <strong className="cm-watts">{chain.watts} W</strong>
            <p>{advice}</p>
          </>}
        </div>
        {!accessory && <p>{cable === testCable ? "Simulation USB-C 100 W" : cable.tag === "UNKNOWN" ? "Câble sans marquage" : hardwareName(cable.name)} · {used.length === 1 ? "Un seul port utilisé" : used.length+" ports utilisés"}</p>}
        {nextCable ? <button className="ed-action" onClick={()=>setWire(nextCable.slug)}>Tester le câble {nextCable.max_watts} W</button> :
          <a className="ed-action" href="#branchement">Tester un autre branchement</a>}
        {!accessory&&<a href="#duo" className="ed-text cm-quick">Ajouter un deuxième appareil USB-C</a>}
      </div>
    </section>
    <PowerDemo inResult key={port} device={device} charger={charger} port={port} cable={cable} extra={extra} setExtra={setExtra} setCable={setWire}/>
    <section className="in-section in-split" id="branchement">
      <div className="in-stack">
        <h2>Mon branchement</h2>
        {!accessory && <label>Câble<select aria-label="Câble" value={wire} onChange={e => setWire(e.target.value)}>
          {options.map(c => <option key={c.id} value={c.slug}>{c === testCable ? "USB-C 100 W · simulation" : c.tag === "UNKNOWN" ? "Câble sans marquage" : hardwareName(c.name)}</option>)}
        </select></label>}
        {!accessory && cable !== testCable && cable.tag === "UNKNOWN" && <p>Limite supposée de 60 W. Vérifiez le marquage avant utilisation.</p>}
        <h3>Prise du chargeur</h3>
        {used.length === 1 && !charger.allocations.some(a=>a.ports.length === 1 && a.ports[0] === port) &&
          <p>Estimation d’après la puissance nominale du port utilisé seul. Vérifiez la fiche du chargeur.</p>}
        <div className="in-actions">{charger.ports.map(p => <button key={p.id} className="cm-port" aria-pressed={p.id === port} onClick={() => {setPort(p.id);setExtra([]);}}>{p.label} · {p.watts} W</button>)}</div>
        {charger.ports.length > 1 && <>
          <h3>Autres ports utilisés</h3>
          <div className="in-actions">{charger.ports.filter(p => p.id !== port).map(p =>
            <button key={p.id} className="cm-port" aria-pressed={extra.includes(p.id)} onClick={() => setExtra(extra.includes(p.id) ? extra.filter(id => id !== p.id) : [...extra,p.id])}>{p.label} · {extra.includes(p.id) ? "Occupé" : "Libre"}</button>)}</div>
          {documented && <div aria-live="polite">{multi.ports.map(id => <p className="in-row" key={id}>{id.toUpperCase()}<b>{multi.byPort?.[id]} W disponibles</b></p>)}</div>}
        </>}
        {topCable && <section className="cm-compare in-stack">
          <p className="in-kicker">Même prise · {port.toUpperCase()} · {used.length===1?"autres ports libres":"puissance partagée"}</p>
          <h3>Un autre câble changerait-il la charge ?</h3>
          <div className="cm-trials">{forecasts.map(f=>
            <button type="button" key={f.cable.slug} aria-pressed={wire===f.cable.slug} onClick={()=>setWire(f.cable.slug)}>
              <span>Câble {f.cable.max_watts} W</span><strong>{f.watts} W</strong>
              <small>{wire===f.cable.slug ? "Sélectionné" : "Essayer"}</small>
            </button>
          )}</div>
          <p aria-live="polite">{peak<device.min_watts
            ? "Même le meilleur résultat reste sous le minimum de "+device.min_watts+" W. Vérifiez la puissance de la prise avant de changer de câble."
            : peak===forecasts[0].watts
            ? "Les trois câbles donnent le même plafond. Si votre câble de 60 W fonctionne, gardez-le."
            : "Le câble de "+topCable.max_watts+" W suffit pour atteindre "+peak+" W sur ce branchement. "+(peak>chain.watts?"Gain possible sur votre sélection · "+(peak-chain.watts)+" W.":"Votre sélection atteint déjà ce plafond.")}</p>
          <small>Chaque bouton indique la puissance estimée pour l’appareil. Le modèle de 100 W est un exemple de calcul.</small>
        </section>}
        {device.slug==="galaxy-watch7" && <div className="cm-guide in-stack">
          <h3>Quel galet pour la Galaxy Watch7 ?</h3>
          <p>Utilisez le galet fourni avec la Watch7 ou un modèle qui cite explicitement cette montre. Un galet d’Apple Watch ne convient pas.</p>
          <p>{socket==="USB-A" ? "Si le câble du galet se termine par une fiche ovale USB-C, choisissez un autre port. La prise rectangulaire sélectionnée est en USB-A." : "Le câble du galet doit avoir une fiche USB-C côté bloc. Posez le dos de la montre au centre du galet et vérifiez que le témoin de charge apparaît."}</p>
        </div>}
        {device.slug.startsWith("apple-watch") && <div className="cm-guide in-stack">
          <figure><Photo id="charge-321" fit="contain" caption="Dos de trois Apple Watch"/></figure>
          <h3>De quel côté poser la montre ?</h3>
          <p>Posez le dos de la montre au centre du galet. L’écran reste visible. Le dessin des capteurs varie selon la génération. Pour la charge rapide, vérifiez la référence du câble et la génération de votre montre.</p>
        </div>}
        {device.connector==="Lightning" && <div className="cm-guide in-stack">
          <figure><Photo id="charge-271" caption="Exemple de prise Lightning sur un iPhone 14 Plus" fit="contain"/></figure>
          <h3>Que faut-il lire sur la boîte ?</h3>
          <p>Cherchez « {socket} vers Lightning ». Le côté {socket} va sur ce bloc. Le côté Lightning se branche sur le téléphone. Si vous avez déjà ce câble, essayez-le avant d’en acheter un autre.</p>
        </div>}
        {meter?<a href="#mesure" className="ed-text">Comparer à une mesure USB-C</a>:!accessory&&<small>Pour enregistrer une mesure, sélectionnez un port USB-C et un câble physique, hors simulation.</small>}
        <SaveCase site="chargematch" label="Garder ce branchement"
          name={hardwareName(device.name)+" · "+hardwareName(charger.name)}
          detail={port.toUpperCase()+" · "+(!accessory?hardwareName(cable.name)+" · ":"")+(used.length>1?used.length+" ports utilisés":"port seul")+" · "+(!documented?"répartition à vérifier":blocked?"branchement à vérifier":chain.watts+" W maximum estimés")}
          url={`/chargematch/${device.slug}/with/${charger.slug}?`+new URLSearchParams({port,cable:wire,used:extra.join(",")})+"#branchement"}/>
        <div className="in-actions"><Link className="ed-action" href={`/chargematch/${device.slug}?cable=${wire}`}>Changer de chargeur</Link>
        <Link className="ed-text" href={"/chargematch/kit?devices="+device.slug+"&cable="+wire}>Préparer mon kit</Link></div>
      </div>
      <div className="in-panel in-stack" aria-live="polite">
        <h2>{blocked || !documented ? "À vérifier" : device.slug==="iphone-16" ? "Calcul en USB-C" : `Jusqu’à ${chain.watts} W`}</h2>
        {blocked ? <p>{accessory ? socket==="USB-A" ? "Le port rectangulaire du chargeur attend une fiche USB-A. Vérifiez la forme du câble côté bloc avant tout achat." : "Le port ovale du bloc reçoit une fiche USB-C dans les deux sens. La forme de la prise ne suffit pas à garantir la charge rapide." : reason}</p> : !documented ? <p>Répartition inconnue.</p> : values.map(([label,cap]) =>
          <div key={label} className="cm-reading"><div>{label}<b>{cap} W</b></div>
          <meter max={Math.max(...values.map(v => v[1]))} min={0} value={cap} aria-label={label+" en watts"} /></div>)}
        <p className="in-muted">{accessory ? "Pour cet accessoire, le simulateur vérifie les connecteurs. La puissance reçue reste inconnue." : "Une batterie chaude ou presque pleine peut charger plus lentement. Les valeurs sont calculées pour le branchement choisi."}</p>
        <PowerSource device={device.slug}/>
        <details><summary>Profils électriques des ports</summary>
          <p>{charger.pd_version} · {chain.protocol} · {result.rule_version}</p>
          {charger.ports.map(p => <p className="in-row" key={p.id}>{p.label} · {p.pdos.map(x => `${x.volts} V / ${x.amps} A · ${x.watts} W`).join(" · ")}</p>)}
          <p>Multipliez la tension en volts par l’intensité en ampères pour lire une ligne. Par exemple, 9 V × 2 A donnent 18 W. Chaque ligne décrit un mode distinct.</p>
        </details>
      </div>
    </section>
    {meter&&<Reports key={reportKey} site="chargematch" entity={device.slug+"/"+charger.slug} setup={reportKey} estimate={documented?chain.watts:undefined}
      title={hardwareName(device.name)+" · "+hardwareName(charger.name)+" · "+port.toUpperCase()+" · "+hardwareName(cable.name)+(extra.length?" · Autres ports "+extra.join(", ").toUpperCase() :" · Seul")}><Lab device={device.slug} charger={charger.slug}/></Reports>}
    {!accessory&&<Tandem key={device.id+"-"+charger.id} device={device} charger={charger} cable={cable} port={port} initial={initial}/>}
    {!accessory && socket==="USB-C" && <MotionGuide site="chargematch"/>}
    <section className="in-section in-split">
      <form className="in-stack" onSubmit={e => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        window.location.assign(`/chargematch/${data.get("device")}/with/${data.get("charger")}?cable=${wire}&port=${port}&used=${extra.join(",")}`);
      }}>
        <h2>Autre combinaison</h2>
        <label>Appareil<select name="device" defaultValue={device.slug}>{DEVICES.map(d => <option key={d.id} value={d.slug}>{hardwareName(d.name)}</option>)}</select></label>
        <label>Chargeur<select name="charger" defaultValue={charger.slug}>{CHARGERS.map(c => <option key={c.id} value={c.slug}>{hardwareName(c.name)}</option>)}</select></label>
        <button className="ed-action">Comparer</button>
      </form>
      <div><NextAction site="chargematch" entityId={entity} official={official} /><Feedback site="chargematch" entityId={entity} /></div>
    </section>
  </main>;
}
