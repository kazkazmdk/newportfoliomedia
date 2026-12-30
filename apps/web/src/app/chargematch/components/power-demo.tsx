"use client";
import {Icon} from "@/components/edition";
import {useState} from "react";
import {allocate,powerChain,type ChargerProfile,type DeviceProfile,type CableProfile} from "@penta/chargematch";
import {baseline,testCable,options} from "../cables";
import {hardwareName} from "../labels";

type Setup = {
  charger:ChargerProfile; device:DeviceProfile; port:string; cable:CableProfile;
  inResult?:boolean; extra?:string[]; setExtra?:(ids:string[])=>void; setCable?:(id:string)=>void;
};
const explain={
  cable:"Le câble fixe la limite",
  port:"Le port fixe la limite",
  device:"L’appareil fixe la limite",
  allocation:"Le bloc partage sa puissance",
  protocol:"Le protocole fixe la limite",
};
const plugs={Watch:"Galet",Lightning:"Lightning",MagSafe:"MagSafe","USB-C":"USB-C"};
type Stage = {title:string; value:string; text:string};

export function PowerDemo({charger,device,port,cable,extra,setExtra,setCable,inResult}:Setup) {
  const [near,share]=useState<string[]>([]);
  const [wire,change]=useState(cable.slug);
  const [stage,select]=useState<number|null>(null);
  const line=setCable?cable:options.find(c=>c.slug===wire)??cable;
  const occupied=extra??near;
  const usedPorts=[port,...occupied];
  const info=allocate(charger,usedPorts);
  const known=info.ports.length===usedPorts.length && info.ports.every(id=>usedPorts.includes(id));
  const calculate=(c:CableProfile,used=usedPorts)=>powerChain({device,charger,cable:c,selectedPort:port,usedPorts:used});
  const chain=calculate(line);
  const single=calculate(line,[port]);
  const more=calculate(testCable).watts-calculate(baseline).watts;
  const socket=/^a/i.test(port)?"USB-A":"USB-C";
  const accessory=device.connector!=="USB-C" || socket==="USB-A";
  const end=plugs[device.connector]??device.connector;
  const label=port.toUpperCase();
  const required=device.connector==="Watch"?"un galet compatible avec la montre":device.connector==="Lightning"?"un câble Lightning":"un câble vers "+end;
  const portName=charger.ports.find(p=>p.id===port)?.label??label;
  const marked=line===testCable||line.tag!=="UNKNOWN";
  const speed=known&&!accessory;
  const limiting=accessory?1:!known?0:chain.limitingComponent==="cable"?1:chain.limitingComponent==="device"?2:0;
  const focus=stage??limiting;
  const show=(n:number)=>n+" W";
  const left=socket==="USB-A";
  const steps:Stage[]=accessory?[
    {title:"Côté bloc",value:socket,text:left?"La prise rectangulaire du chargeur reçoit une fiche USB-A. Vérifiez le côté bloc du câble.":"La prise ovale du bloc reçoit une fiche USB-C. Vérifiez maintenant l’autre extrémité."},
    {title:"Liaison",value:device.connector==="Watch"?"Galet":"Câble",text:"Pour cette prise "+socket+", cherchez "+required+" avec une fiche "+socket+" côté chargeur."},
    {title:"Côté appareil",value:end,text:device.connector==="Watch"?"Vérifiez la génération de la montre avant de choisir le galet. La compatibilité magnétique varie selon le modèle.":"Comparez la fiche "+end+" avec la prise de votre appareil. La puissance fournie dépendra aussi du câble."}
  ]:[
    {title:label+(occupied.length?" partagé":" seul"),value:known?show(chain.allocationCap):"?",text:!known?"Partage non documenté pour ces prises. Libérez les autres ports pour retrouver une estimation.":
      occupied.length?"Seul sur "+label+", cet appareil pourrait recevoir jusqu’à "+show(single.watts)+". Avec le partage, la simulation donne "+show(chain.watts)+".":"Ce port peut fournir "+show(chain.portCap)+" seul. La puissance inscrite sur le bloc couvre l’ensemble des sorties."},
    {title:marked?"Câble":"Supposition",value:show(chain.cableCap),text:!marked?"Le marquage est inconnu. Le calcul suppose 60 W. Vérifiez la référence avant de compter sur cette puissance.":
      !known?"Le câble seul ne permet pas de déduire la puissance reçue.":more>0?"Sur ce branchement, passer de 60 à 100 W permettrait de gagner jusqu’à "+show(more)+".":"Un câble de 100 W ne donne aucun gain face au 60 W avec ce branchement."},
    {title:"Appareil",value:show(chain.deviceCap),text:device.slug==="iphone-16"?"Apple indique un adaptateur de 20 W ou plus pour la charge rapide. Le pic réellement absorbé reste inconnu.":
      "Le calcul s’arrête à "+show(chain.deviceCap)+" pour cet appareil. "+(chain.watts<device.min_watts && known?"Il demande au moins "+show(device.min_watts)+".":"Une batterie presque pleine peut charger plus lentement.")}
  ];
  const limitText=!known?"Partage inconnu":chain.watts<device.min_watts?"Puissance insuffisante":device.slug==="iphone-16"&&chain.watts>=20?"Repère Apple atteint":explain[chain.limitingComponent];
  const drill=chain.limitingComponent==="protocol" && focus===0 && speed?" Les profils communs à l’appareil et au bloc permettent "+show(chain.protocolCap)+".":"";
  const reset=()=>select(null);
  return <section className="cm-flow" id="en-pratique" aria-label="Simulation de la chaîne de charge">
    <div className="cm-flow-heading">
      <p>{hardwareName(device.name)} · {hardwareName(charger.name)} · {portName}</p>
      <h2>{accessory?"Les deux extrémités":limitText}</h2>
    </div>
    <div className="cm-flow-path">
      <div className="cm-flow-hero" aria-live="polite">
        <b className={accessory?"cm-adapter":undefined}>{accessory?socket+" → "+end:speed?show(chain.watts):"—"}</b>
        <span>{accessory?"Raccord nécessaire":!known?"Puissance inconnue":device.slug==="iphone-16"?"Repère de comparaison":"Puissance estimée"}</span>
      </div>
      <div className="cm-sockets" role="group" aria-label="Inspecter un élément">
        <div className="cm-wire" key={[port,...occupied,line.slug,device.slug].join("-")} data-active={speed && chain.watts>0}/>
        {steps.map((s,i)=><button type="button" key={i} aria-pressed={i===focus} onClick={()=>select(i)}>
          <span className="cm-jack" aria-hidden="true">
            {i===0?<span className={left?"cm-socket-a":"cm-socket-c"}/>:
              i===1?<span className={device.connector==="Watch"?"cm-puck":"cm-fiche"}/>:
              <span className={device.connector==="Watch"?"cm-watch":/book|laptop|thinkpad|framework|xps|spectre/.test(device.slug)?"cm-laptop":"cm-terminal"}>ϟ</span>}
          </span>
          <span>{s.title}</span><b>{s.value}</b>
        </button>)}
      </div>
      {speed && occupied.length>0 && <div className="cm-division">
        <p>Répartition du bloc</p>
        <div key={usedPorts.join("/")} className="cm-shares">
          {usedPorts.map(id=><i key={id} style={{flex:info.byPort?.[id]??0}}/>)}
        </div>
        <div>{usedPorts.map(id=><small key={id}>{id.toUpperCase()} · {info.byPort?.[id]} W</small>)}</div>
      </div>}
      <p className="cm-flow-advice" aria-live="polite" key={focus}>{steps[focus].text}{drill}</p>
    </div>
    <div className="cm-simulation">
      {accessory ? <p>Il faut un autre accessoire pour relier ces deux prises. Sélectionnez chaque extrémité du schéma pour identifier le bon accessoire.</p> : <>
        <h3>Changer le câble</h3>
        <div className="cm-test-pills">{options.filter(c=>c===line||c===testCable||c.tag!=="UNKNOWN").sort((a,b)=>a.max_watts-b.max_watts).map(c=>
          <button type="button" key={c.id} aria-pressed={c.slug===line.slug} onClick={()=>{(setCable??change)(c.slug);reset();}}>
            {c===testCable?"100 W":c.tag==="UNKNOWN"?"Sans marquage":show(c.max_watts)}
          </button>)}</div>
        {charger.ports.length>1 && <>
          <h3>Partager le bloc</h3>
          <div className="cm-test-pills">
            <button type="button" aria-pressed={!occupied.length} onClick={()=>{(setExtra??share)([]);reset();}}>{label} seul</button>
            {charger.ports.filter(q=>q.id!==port).map(q=>
              <button type="button" key={q.id} aria-pressed={occupied.includes(q.id)} onClick={()=>{
                (setExtra??share)(occupied.includes(q.id)?occupied.filter(x=>q.id!==x):[...occupied,q.id]);reset();
              }}>Avec {q.id.toUpperCase()}</button>)}
          </div>
        </>}
        <p>{!known?"Choisissez une combinaison documentée.":chain.watts<device.min_watts?"Cet appareil demande au moins "+show(device.min_watts)+".":occupied.length&&single.watts>chain.watts?
          "Libérer les autres prises rendrait jusqu’à "+show(single.watts-chain.watts)+" disponibles en plus.":focus===1 ? (more>0 ? "Le gain suppose un câble compatible et un appareil qui accepte cette puissance." : "Vérifiez les autres limites avant de changer de câble.") : steps[1].text}</p>
        <small>Simulation USB-C · Le câble 100 W est un exemple. La puissance instantanée varie pendant la charge.</small>
      </>}
      <a className="ed-text" href={inResult?"#branchement":"/chargematch/"+device.slug+"/with/"+charger.slug+"?"+new URLSearchParams({port,cable:line.slug,used:occupied.join(",")})}>{inResult?"Retour aux prises":"Inspecter ce branchement"} <Icon name="upRight"/></a>
    </div>
  </section>;
}
