import {getCharger,getDevice} from "@penta/chargematch";
import {resourceCopy,type Copy} from "@/lib/search-copy";
import {hardwareName} from "./labels";

export function searchCopy(path:string):Copy{
  const [device,,charger]=path.split("/").slice(2);
  if(!device)return {title:"Testez votre câble USB-C et votre chargeur | ChargeMatch",description:"Sélectionnez le bloc et les câbles de vos appareils. Comparez les prises pour savoir si vous pouvez charger les deux en même temps."};
  if(device==="kit")return {title:"Mon kit • Répartir mes appareils sur un chargeur | ChargeMatch",description:"Choisissez vos appareils, votre câble et votre priorité. Comparez les blocs et retrouvez le plan de branchement sur cet appareil."};
  const d=getDevice(device), c=charger?getCharger(charger):undefined;
  const block=c?hardwareName(c.name).replace(" · modèle indicatif","").replace(/\(type (.+)\)/,"$1"):"";
  if(device==="mac-mini-m4")return {title:"Mac mini M4"+(block?" et "+block:"")+" • Alimentation secteur",description:(block?block+" · ":"")+"Le Mac mini M4 a besoin de son cordon secteur. Un bloc USB-C ne sert pas à alimenter cet ordinateur."};
  if(!d)return resourceCopy("chargematch",device);
  const name=hardwareName(d.name),usb=d.connector==="USB-C";
  const pair=name+(c?" + "+block:"");
  const short=pair.length>51?pair.replace(" pouces","″").replace(" (boîtier USB-C)"," USB-C").replace(/(\d+) ports USB-C/,"$1 × C").replace("à deux ports USB-C","2 × C"):pair;
  const ports=c?.ports.filter(p=>!/^a/i.test(p.id)).length??0;
  const pairable=c?.allocations.some(a=>a.ports.length===2&&a.ports.every(p=>!/^a/i.test(p)));
  const action=!usb?d.connector==="Watch"?"Quel galet ?":"Quel câble Lightning ?":!c?"Quel chargeur pour votre câble ?":pairable?"Charge à deux":ports?"Puissance et câble":"Vérifier la prise";
  const test=pairable?"Ajoutez un second appareil et son câble. Comparez les deux sens de branchement et gardez le plan des ports.":ports?"Comparez la simulation avec votre relevé au testeur USB-C. Vérifiez la puissance disponible pour chaque appareil.":"Vérifiez la prise du bloc avant de choisir un câble pour votre appareil.";
  return {title:short+" • "+action,
    description:pair+". "+(usb?c?test:"Comparez les ports et les chargeurs avec votre câble pour estimer la puissance disponible.":"Vérifiez la prise, l’accessoire de charge et le type de fiche à brancher sur votre bloc.")};
}
