import {BRANDS,getError,getSymptom,diagnose,initialState} from "@penta/fixcode";
import {resourceCopy,type Copy} from "@/lib/search-copy";
import {fr,meaning} from "./french";

export function searchCopy(path:string):Copy{
  const [brand,appliance,slug]=path.split("/").slice(2);
  if(!brand)return {title:"Code d’erreur électroménager • Diagnostic guidé | FixCode",description:"Choisissez la marque, le type d’appareil et le code affiché. Identifiez les gestes sûrs et préparez un relevé pour le réparateur."};
  if(brand==="diagnose")return {title:"Diagnostic, relevé de panne et devis | FixCode",description:"Partez des signes déjà observés, préparez un relevé pour le réparateur et comparez le devis au prix d’un appareil neuf."};
  const name=BRANDS.find(b=>b.slug===brand)?.name;
  if(!name)return resourceCopy("fixcode",brand);
  if(!appliance)return {title:name+" • Retrouvez le code de votre appareil | FixCode",description:"Sélectionnez votre appareil "+name+" pour retrouver le code affiché et accéder aux consignes de sécurité du guide."};
  const label=fr(appliance)+" "+name;
  const entry=slug&&(getError(brand,appliance,slug)??getSymptom(brand,appliance,slug));
  if(!entry)return {title:label+" • Rechercher un code ou un symptôme | FixCode",description:label+". Repérez le message de l’afficheur ou partez d’un symptôme pour ouvrir le guide correspondant."};
  const report=diagnose(entry,initialState(entry));
  const stop=report.self_service_blocked||report.safety_ceiling==="STOP_USE"||
    (brand==="bosch"&&appliance==="dishwasher"&&["e15-error","leaking"].includes(slug));
  const subject="code" in entry?"Erreur "+entry.code:fr(entry.symptom);
  const product=subject+" · "+label;
  const issue="code" in entry?meaning(entry.meaning):"";
  const intro=issue&&issue.length<=43&&issue!=="Vérifier la référence du modèle"?issue+" · "+product:product;
  const specific=issue&&issue!=="Vérifier la référence du modèle"&&product.length+issue.length<64;
  return {title:product+(stop?" • Mise en sécurité":specific?" • "+issue:" • Diagnostic et devis"),
    description:intro+". "+(stop?"Précautions à prendre à distance, relevé pour le technicien et comparaison du devis avec le prix du neuf.":"Préparez le diagnostic, comparez le devis au prix du neuf et consultez les montants déclarés par intervention.")};
}
