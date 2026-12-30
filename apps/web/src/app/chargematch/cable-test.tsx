"use client";
import { SaveCase } from "@/components/edition/saved";


import { PowerDemo } from "./components/power-demo";
import { GuideLink } from "@/components/edition/motion-guide";
import { hardwareName } from "./labels";
import { CHARGERS, DEVICES, allocate, powerChain } from "@penta/chargematch";
import { baseline, testCable, options } from "./cables";
import Link from "next/link";
import { useState } from "react";
import { Icon, Sheet, Wordmark } from "@/components/edition";

const mac = "macbook-air-13-m3";
const anker = "anker-100w-2c";
export function CableTest() {
  const [deviceId, setDevice] = useState(mac);
  const [chargerId, setCharger] = useState(anker);
  const [portId, setPort] = useState("c1");
  const [cableId, setCable] = useState(testCable.slug);
  const [extra,setExtra] = useState<string[]>([]);
  const [panel, setPanel] = useState<"devices" | "test" | null>(null);
  const device = DEVICES.find(d => d.slug === deviceId)!;
  const charger = CHARGERS.find(c => c.slug === chargerId)!;
  const port = charger.ports.find(p => p.id === portId) ?? charger.ports[0];
  const selectedCable = options.find(c => c.slug === cableId)!;
  // The hero compares the 60 W reference with a different cable even when inspecting that reference.
  const cable = selectedCable === baseline ? testCable : selectedCable;
  const usedPorts = [port.id, ...extra];
  const allocation = allocate(charger, usedPorts);
  const known = allocation.ports.length === usedPorts.length && usedPorts.every(id => allocation.ports.includes(id));
  const setup = { device, charger, usedPorts, selectedPort: port.id };
  const current = powerChain({ ...setup, cable: baseline });
  const trial = powerChain({ ...setup, cable });
  const blocked = !known || device.connector !== "USB-C" || /^a/i.test(port.id) || !trial.watts || trial.watts < device.min_watts;
  const gain = trial.watts - current.watts;
  const reason = device.connector === "Watch" ? "La montre a besoin d’un galet de charge magnétique."
    : device.connector !== "USB-C" ? `Votre appareil utilise une connexion ${device.connector}.`
    : /^a/i.test(port.id) ? "Choisissez un port USB-C pour ce câble."
    : !known ? "Ce partage de puissance est inconnu. Libérez les autres ports pour comparer les câbles."
    : trial.cableCap < device.min_watts ? `L’appareil demande au moins ${device.min_watts} W. Ce câble est limité à ${trial.cableCap} W.`
    : `Il faut au moins ${device.min_watts} W pour ce profil. Essayez un autre port ou un autre chargeur.`;
  const unmarked = cable.tag === "UNKNOWN" && cable !== testCable;
  const accessory = unmarked ? "sans marquage" : `${cable.max_watts} W`;
  const label = deviceId === mac ? "MacBook Air M3" : hardwareName(device.name);
  return (
    <><section className="cable-test">
      <header className="ed-head">
        <Wordmark site="chargematch" />
        <GuideLink href="#en-pratique">Simuler la charge</GuideLink>
        <button className="ed-inline" onClick={() => setPanel("devices")}><Icon name="devices" /> Mes appareils</button>
      </header>
      <div className="cable-settings">
        <label><Icon name="computer" /><span>{label}</span><Icon name="down" />
          <select aria-label="Appareil" value={deviceId} onChange={e => setDevice(e.target.value)}>
            {DEVICES.map(d => <option key={d.id} value={d.slug}>{hardwareName(d.name)}</option>)}
          </select>
        </label>
        <label><Icon name="plug" /><span>{chargerId === anker ? "Anker 100 W" : hardwareName(charger.name)}</span><Icon name="down" />
          <select aria-label="Chargeur" value={chargerId} onChange={e => { setCharger(e.target.value); setPort(""); setExtra([]); }}>
            {CHARGERS.map(c => <option key={c.id} value={c.slug}>{hardwareName(c.name)}</option>)}
          </select>
        </label>
        <label><Icon name="port" /><span>Port {port.label}</span><Icon name="down" />
          <select aria-label="Port" value={port.id} onChange={e => {setPort(e.target.value); setExtra([]);}}>
            {charger.ports.map(p => <option key={p.id} value={p.id}>{p.label} · {p.watts} W</option>)}
          </select>
        </label>
      </div>
      <div className="cable-copy" aria-live="polite">
        <h1>{blocked ? "Branchement à revoir." : gain>0 ? `Jusqu’à ${gain} W de plus.` : unmarked ? "Vérifiez le câble." : "Gardez ce câble."}</h1>
        <p>{blocked ? reason : deviceId==="iphone-16" ? trial.watts>=20 ? "Les deux câbles atteignent le repère Apple de 20 W." : "Le branchement reste sous les 20 W recommandés pour la charge rapide."
          : gain>0 ? `Sur ${port.label}, le câble de 60 W freine la charge. Celui de ${accessory} permettrait d’atteindre ${trial.watts} W.`
          : `Sur ${port.label}, les deux câbles donnent le même résultat, jusqu’à ${trial.watts} W.`}</p>
        {!blocked && <div className="cable-bars">
          {[current, trial].map((chain, i) => <div key={i}>
            <div><span>{i ? `Avec un câble ${accessory}` : "Câble actuel"}</span><strong>{chain.watts} W</strong></div>
            <meter min={0} max={Math.max(current.watts, trial.watts)} value={chain.watts} aria-label={i ? "Autre câble" : "Câble actuel"} />
          </div>)}
        </div>}
        <button className="ed-action" onClick={() => setPanel(blocked ? "devices" : "test")}>
          {blocked ? "Modifier ma sélection" : `Tester le câble ${accessory}`} <Icon name="right" />
        </button>
        <small>{blocked ? "Comparaison USB-C vers USB-C" : unmarked ? "Câble sans marquage. Limite de 60 W supposée, à vérifier." : deviceId==="iphone-16" ? "Apple cite un adaptateur de 20 W ou plus. Le maximum filaire reste inconnu." : extra.length ? "Estimation avec les autres prises sélectionnées. La charge ralentit à mesure que la batterie se remplit." : "Estimation sur un seul port. La charge ralentit à mesure que la batterie se remplit."}</small>
      </div>
      {panel && <Sheet title={panel === "test" ? "Simulation USB-C" : "Mes appareils"} close={() => setPanel(null)}>
        <div className="ed-list">
          {panel === "devices" ? <>
            <label>Appareil<select value={deviceId} onChange={e => setDevice(e.target.value)}>{DEVICES.map(d => <option key={d.id} value={d.slug}>{hardwareName(d.name)}</option>)}</select></label>
            <label>Chargeur<select value={chargerId} onChange={e => { setCharger(e.target.value); setPort(""); setExtra([]); }}>{CHARGERS.map(c => <option key={c.id} value={c.slug}>{hardwareName(c.name)}</option>)}</select></label>
          </> : <>
            <p>{label} · {hardwareName(charger.name)} · {port.label}</p>
            <label>Comparer mon câble 60 W avec
              <select value={cable.slug} onChange={e => setCable(e.target.value)}>{options.filter(c=>c!==baseline).map(c => <option key={c.id} value={c.slug}>{c.slug === "unmarked-usbc" ? "USB-C sans marquage" : hardwareName(c.name)}</option>)}</select>
            </label>
            <p aria-live="polite">{gain ? `Gain théorique de ${gain} W, de ${current.watts} à ${trial.watts} W.` : "Aucun gain de puissance estimé."}</p>
            <p>{extra.length ? "Autres ports occupés dans la simulation · "+extra.join(", ").toUpperCase()+"." : "Le calcul suppose que les autres ports sont libres. Sélectionnez les prises occupées sous le schéma pour tester le partage."}</p>
          </>}
          <button className="ed-action" onClick={() => setPanel(null)}>Voir la comparaison</button>
          <Link href={`/chargematch/${device.slug}/with/${charger.slug}?port=${port.id}&cable=${cable.slug}&used=${extra.join(",")}`}>Inspecter les ports et les câbles</Link>
          <Link href={`/chargematch/${device.slug}?cable=${cable.slug}`}>Tous les chargeurs pour cet appareil</Link>
          <Link href={"/chargematch/kit?devices="+device.slug+"&cable="+cable.slug}>Préparer un kit multi-appareils</Link>
          <SaveCase site="chargematch" label="Garder la configuration" name={hardwareName(device.name)+" · "+hardwareName(charger.name)}
            detail={port.id.toUpperCase()+" · "+hardwareName(cable.name)} url={`/chargematch/${device.slug}/with/${charger.slug}?port=${port.id}&cable=${cable.slug}&used=${extra.join(",")}`}/>


        </div>
      </Sheet>}
    </section>
    <PowerDemo key={device.id+charger.id+port.id} setCable={setCable} extra={extra} setExtra={setExtra} device={device} charger={charger} port={port.id} cable={selectedCable}/></>
  );
}
