"use client";
import {useState} from "react";
import {DEVICES,type DeviceProfile,type ChargerProfile,type CableProfile} from "@penta/chargematch";
import {SaveNote} from "@/components/edition/save-note";
import {SaveCase} from "@/components/edition/saved";
import {hardwareName} from "./labels";
import {options,baseline,testCable} from "./cables";
import {twoPorts} from "./two-ports";

const devices=DEVICES.filter(item=>item.connector==="USB-C");
const cableName=(wire:CableProfile)=>wire===testCable?"USB-C 100 W · simulation":wire.tag==="UNKNOWN"?"Sans marquage · 60 W supposés":hardwareName(wire.name);
export function Tandem({device,charger,cable,port,initial}:{
  device:DeviceProfile;charger:ChargerProfile;cable:CableProfile;port:string;initial:Record<string,string|string[]|undefined>;
}){
  const [partner,pick]=useState(devices.find(x=>x.slug===initial.other)?.slug??"");
  const [wire,change]=useState(options.find(x=>x.slug===initial.wire2)?.slug??baseline.slug);
  const other=devices.find(x=>x.slug===partner);
  const cable2=options.find(x=>x.slug===wire)!;
  const plan=other?twoPorts(charger,{device,cable},{device:other,cable:cable2},port):null;
  const {best,swapped}=plan??{};
  const items=other?[device,other]:[];
  const result=items.map((item,i)=>{
    const test=best?(i?best.two:best.one):plan?.alone[i];
    const label=hardwareName(item.name);
    const text=test?test.id.toUpperCase()+" · "+test.watts+" W":"Puissance à vérifier";
    return {label,text,wire:cableName(i?cable2:cable),line:label+" · "+text+" · "+cableName(i?cable2:cable)};
  });
  const title=best?"Ensemble · "+best.total+" W":plan?.alone.every(Boolean)?"L’un après l’autre":"Compatibilité à vérifier";
  const address="/chargematch/"+device.slug+"/with/"+charger.slug+"?"+new URLSearchParams({port,cable:cable.slug,other:partner,wire2:wire})+"#duo";
  return <section className="in-section in-split cm-two" id="duo" data-nosnippet="">
    <div className="in-stack">
      <p className="in-kicker">{hardwareName(charger.name)}</p>
      <h2>Et à deux sur ce bloc ?</h2>
      <p>Gardez votre {hardwareName(device.name)} et le câble sélectionné plus haut. Choisissez ce qui doit charger en même temps.</p>
      <label>Deuxième appareil USB-C
        <select value={partner} onChange={event=>pick(event.target.value)}>
          <option value="">Choisir un appareil</option>
          {devices.map(d=><option key={d.id} value={d.slug}>{hardwareName(d.name)}</option>)}
        </select>
      </label>
      <label>Câble du deuxième appareil
        <select value={wire} onChange={event=>change(event.target.value)}>
          {options.map(c=><option key={c.id} value={c.slug}>{cableName(c)}</option>)}
        </select>
      </label>
      <small>Simulation indépendante pour deux appareils seulement. Les autres ports sont libres. Les puissances sont des plafonds estimés.</small>
    </div>
    <div className="cm-routing in-stack" aria-live="polite">
      {!plan?<><h3>Votre premier appareil</h3><b>{hardwareName(device.name)} · {cableName(cable)}</b><p>Le calcul essaie les deux sens de branchement pour chaque paire de ports USB-C documentée et vérifie le minimum de chaque appareil.</p></>:<>
        <h3>{title}</h3>
        {result.map((r,i)=><div className="cm-path" key={i}>
          <div><b>{r.label}</b><small>{r.wire}</small></div>
          <strong>{r.text}</strong>
        </div>)}
        {best&&swapped?<p>En inversant les prises, le premier appareil passerait à {swapped.one.watts} W et le second à {swapped.two.watts} W. {swapped.ok?best.total===swapped.total?"Même puissance totale.":"Le plan proposé gagne "+(best.total-swapped.total)+" W au total.":"Au moins un appareil passerait sous son minimum."}</p>:
        <p>{plan.slots<2?"Ce bloc a moins de deux sorties USB-C.":!plan.tested.length?"Aucun partage entre deux ports USB-C n’est documenté sur ce bloc.":"Aucun partage testé ne couvre les deux minimums."} Chaque ligne indique le résultat avec un seul appareil branché.</p>}
        <SaveCase label="Garder mon duo" site="chargematch" name={result.map(r=>r.label).join(" + ")} detail={hardwareName(charger.name)+" · "+title} lines={result.map(r=>r.line)} url={address}/>
        <SaveNote label="Télécharger le plan de branchement" title={"ChargeMatch · "+hardwareName(charger.name)} lines={[title,...result.map(r=>r.line),"Plafonds estimés avec les autres prises libres. Vérifiez la référence exacte du bloc et des câbles."]}/>
      </>}
    </div>
  </section>;
}
