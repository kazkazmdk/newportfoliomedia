"use client";
import { SaveCase } from "@/components/edition/saved";

import {useSearchParams} from "next/navigation";
import {useState} from "react";
import {SaveNote} from "@/components/edition/save-note";

const prompts:Record<string,string>={
  washer:"Précisez le programme, le moment de l’arrêt et tout bruit inhabituel déjà entendu.",
  dishwasher:"Quel voyant s’est allumé ? Avez-vous remarqué de l’eau au sol ?",
  dryer:"Le linge était-il encore humide ? Avez-vous senti une odeur inhabituelle ?",
  oven:"Quel mode de cuisson était sélectionné quand le four s’est arrêté ?",
  fridge:"Depuis quand le froid manque-t-il ? Y a-t-il eu une coupure de courant ?",
};

export function ServiceNote({title,appliance,history,stop}:{title:string;appliance:string;history:string[];stop:boolean}){
  const params=useSearchParams();
  const source=new URLSearchParams({brand:params.get("brand")||"samsung",appliance,code:params.get("code")||"4C"});
  const [model,setModel]=useState("");
  const [note,setNote]=useState("");
  const warning=stop ? "Appareil à laisser à l’arrêt. Intervention d’un professionnel nécessaire." : "Observations déclarées. Diagnostic à confirmer par un professionnel.";
  return <section data-nosnippet="" id="releve" className="fc-history in-stack">
    <p className="in-kicker">Relevé de panne</p>
    <h2>{history.length ? "Vos observations":"Avant d’appeler le réparateur"}</h2>
    <strong>{title}</strong>
    {history.length>0 && <ol>{history.map((line,i)=><li key={i}>{line}</li>)}</ol>}
    <label>Modèle indiqué sur la facture
      <input maxLength={70} value={model} autoComplete="off" placeholder="Référence, si vous l’avez" onChange={event=>setModel(event.target.value)}/>
    </label>
    <label>Ce que vous avez remarqué
      <small>{stop ? "Notez uniquement les signes déjà constatés, sans vous approcher de l’appareil." : prompts[appliance] ?? "Quand avez-vous constaté le défaut pour la première fois ?"}</small>
      <textarea maxLength={600} rows={4} value={note} onChange={event=>setNote(event.target.value)} />
    </label>
    <p>Restez-en à ce que vous avez déjà vu. Laissez les champs vides en cas de doute. Le relevé se télécharge sur votre appareil, sans envoi au réparateur.</p>
    <SaveCase site="fixcode" label="Garder ce relevé" name={title+(model.trim()?" · "+model.trim():"")}
      detail={warning} lines={[...history,...(note.trim()?[note.trim()]:[])]} url={"/fixcode/diagnose?"+source}/>
    <SaveNote label="Télécharger le relevé pour le technicien" title={"FixCode · "+title}
      lines={[warning,"Modèle · "+(model.trim()||"À préciser"),"",...history,...(note.trim()?["Notes personnelles",note.trim()]:[])]}/>
  </section>;
}
