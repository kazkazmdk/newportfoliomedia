import {getVehicle,VEHICLES} from "@penta/autospec";
import {resourceCopy,type Copy} from "@/lib/search-copy";
const subjects:Record<string,[string,string]>={
  tyres:["Vérifiez vos pneus","Comparez le marquage du flanc avec la monte de référence, puis convertissez la pression indiquée sur la porte."],
  battery:["Identifier votre batterie","Relevez les caractéristiques de la batterie et les points à vérifier sur l’étiquette avant remplacement."],
  maintenance:["Quand prévoir la révision ?","Reprenez la date et le kilométrage de la facture. Estimez la prochaine révision et ajoutez un rappel à votre agenda."],
  problems:["Rappels et contrôles","Identifiez les points de vigilance et les informations nécessaires pour vérifier votre véhicule auprès du constructeur."],
  oil:["Huile moteur et vidange","Repérez la spécification de l’huile et estimez l’échéance dans votre garage avec le dernier kilométrage de vidange."],
};
const name=(v:typeof VEHICLES[number])=>[v.make,v.model.replace("3 Series","Série 3"),v.generation,v.variant].join(" ");
const labels=VEHICLES.map(name);
export function searchCopy(path:string):Copy{
  const [make,model,gen,variant,topic]=path.split("/").slice(2);
  if(!make)return {title:"Pneus et entretien • Trouvez votre véhicule | AutoSpec",description:"Choisissez votre motorisation, comparez le marquage de vos pneus et calculez vos prochaines révisions selon votre kilométrage."};
  if(make==="garage")return {title:"Mon garage • Carnet d’entretien et dépenses | AutoSpec",description:"Gardez le détail de vos factures et du kilométrage. Calculez la prochaine intervention et exportez votre carnet sur cet appareil."};
  const v=variant&&getVehicle(make,model,gen,variant);
  if(!v)return resourceCopy("autospec",make);
  const base=name(v);
  const label=base+(labels.indexOf(base)!==labels.lastIndexOf(base)?" "+v.years[0]+"–"+v.years.at(-1):"");
  if(topic==="oil"&&!v.oil.capacity_liters)return {title:label+" • Pas de vidange moteur",description:label+". Cette version électrique ne nécessite pas d’huile moteur. Retrouvez son calendrier de contrôles."};
  if(topic==="tyres")return {title:label+" • Vérifier la taille de mes pneus",description:label+". Référence avant indicative "+v.tyres.front+". Importez une photo, recopiez la dimension et comparez-la à la fiche de chaque essieu."};
  const [action,detail]=Object.hasOwn(subjects,topic)?subjects[topic]:["Pneus et entretien","Comparez le marquage de vos pneus et calculez le prochain entretien avec votre dernière facture et le compteur actuel."];
  return {title:label+" • "+action,description:label+". "+detail};
}
