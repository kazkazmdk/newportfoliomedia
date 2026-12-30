"use client";
import {useState} from "react";
import {SaveNote} from "@/components/edition/save-note";
import {compareQuote,fee} from "./quote";

const euro=(cents:number)=>(cents/100).toLocaleString("fr-FR",{style:"currency",currency:"EUR"});
export function QuoteView({subject,stop}:{subject:string;stop:boolean}){
  const [values,set]=useState(["","",""]);
  const [credit,decide]=useState("");
  const q=compareQuote(values[0],values[1],values[2],credit);
  const invalid=values.some(v=>v!==""&&fee(v)===null);
  const warning=stop?"Laissez l’appareil à l’arrêt et restez à distance.":"Ne démontez rien pour remplir ce formulaire.";
  const questions=[
    "Bonjour, je vous contacte au sujet de mon appareil ("+subject+").",
    "Pouvez-vous me confirmer le montant TTC pour les pièces, la main-d’œuvre et les déplacements, ainsi que la garantie sur l’intervention ?",
    "Quel montant restera dû si je refuse la réparation ? Les frais de diagnostic et de déplacement sont-ils déduits si j’accepte le devis ?",
    "Merci de me préciser aussi les éventuels frais pour une seconde visite."
  ];
  const verdict=q&&(q.gap===0?"Même coût immédiat":euro(Math.abs(q.gap))+" de moins "+(q.gap>0?"en réparant":"en remplaçant"));
  return <section className="in-section in-split fc-quote" id="devis" data-nosnippet="">
    <div className="in-stack">
      <p className="in-kicker">{subject} · Après le diagnostic</p>
      <h2>Réparer ou remplacer ?</h2>
      <p>{warning} Utilisez les montants TTC du devis et le prix livré du nouvel appareil.</p>
      {["Réparation, pièces et main-d’œuvre (€)","Frais de visite si je refuse (€)","Appareil neuf, livraison et pose incluses (€)"].map((text,i)=>
        <label key={text}>{text}
          <input value={values[i]} inputMode="decimal" maxLength={9} placeholder={i===1?"0 si gratuit":"Montant TTC"} aria-invalid={!!values[i]&&fee(values[i])===null}
            onChange={event=>set(values.map((v,j)=>i===j?event.target.value:v))}/>
        </label>)}
      <label>Si j’accepte la réparation, les frais de visite sont…
        <select value={credit} onChange={event=>decide(event.target.value)}>
          <option value="">À vérifier sur le devis</option>
          <option value="yes">Inclus ou déduits intégralement</option>
          <option value="no">Facturés en plus</option>
        </select>
      </label>
      <small>En cas de déduction partielle, demandez le total TTC après déduction et indiquez ce total comme réparation, frais inclus.</small>
    </div>
    <div className="fc-receipt in-stack" aria-live="polite">
      <p className="in-kicker">Ce que vous paierez au total</p>
      {q?<><h3>{verdict}</h3>
        <p>Si j’accepte <b>{euro(q.accept)}</b></p>
        <p>Si je remplace <b>{euro(q.refuse)}</b></p>
        <small>Dont {euro(q.call)} de visite en cas de refus. À {euro(q.threshold)} sur la ligne « Réparation », les deux solutions coûtent autant.</small>
        <SaveNote label="Télécharger mon comparatif" title={"FixCode · "+subject} lines={[warning,"Réparer · "+euro(q.accept),"Remplacer · "+euro(q.refuse),"Visite en cas de refus · "+euro(q.call),verdict||"","Coût immédiat hors prise en charge. Vérifier la garantie."]}/>
      </>:<p>{invalid?"Vérifiez les prix. Entrez un montant positif ou nul avec deux décimales au maximum.":"Indiquez les trois montants et le traitement des frais de visite. Un devis incomplet ? Demandez ces précisions au réparateur."}</p>}
      <details><summary>Préparer ma demande au réparateur</summary>
        {questions.map(line=><p key={line}>{line}</p>)}
        <SaveNote title={"Demande de devis · "+subject} lines={questions} label="Télécharger le message"/>
      </details>
      <small>Coût immédiat uniquement. Avant d’accepter, vérifiez la garantie, les aides éventuelles et la durée de vie attendue. Le code seul ne permet pas de confirmer la pièce à changer.</small>
    </div>
  </section>;
}
