"use client";
import {type ReactNode,useEffect,useState} from "react";
import {fee} from "@/app/fixcode/quote";
const repairs:Record<string,string>={component:"Pièce mécanique remplacée",electrical:"Électricité ou électronique",seal:"Joint ou étanchéité",maintenance:"Entretien ou débouchage",other:"Autre réparation",inspection:"Diagnostic seul, sans réparation"};
type Props={children?:ReactNode;site:"fixcode"|"chargematch";entity:string;title:string;setup?:string;estimate?:number};
type Reading={receipt:string;amount:number;month:string;sent:boolean};
type Stats={count:number;median?:number};
const decimal=(v:string)=>/^\d{1,3}([,.]\d{1,3})?$/.test(v)?Number(v.replace(",",".")):0;
export function Reports({children,site,entity,title,setup,estimate}:Props){
  const fix=site==="fixcode";
  const [work,choose]=useState("component");
  const variant=setup??work;
  const [price,setPrice]=useState("");
  const [volt,voltage]=useState("");
  const [amp,current]=useState("");
  const [date,month]=useState("");
  const [consent,agree]=useState(false);
  const [busy,wait]=useState(false);
  const [stats,count]=useState<Stats|null>(null);
  const [saved,record]=useState<Reading|null>(null);
  const [status,say]=useState("");
  const storage="penta."+site+".measure.v1."+entity+"."+variant;
  const amount=fix?fee(price):Math.round(decimal(volt)*decimal(amp)*100);
  const unit=(n:number)=>(n/100).toLocaleString("fr-FR",{maximumFractionDigits:2})+(fix?" €":" W");
  const endpoint="/api/observations";
  const yearAgo=new Date(Date.now()-365*86400000).toISOString().slice(0,7);
  const now=new Date().toISOString().slice(0,7);
  useEffect(()=>{
    try{
      const data=JSON.parse(localStorage.getItem(storage)??"null");
      if(data?.receipt&&Number.isInteger(data.amount)&&typeof data.month==="string")record(data);
      else record(null);
    }catch{say("Stockage local indisponible sur cet appareil.");}
    count(null);agree(false);
  },[storage]);
  async function check(){
    wait(true);say("");
    try{
      const res=await fetch(endpoint+"?"+new URLSearchParams({entity,variant}),{cache:"no-store"});
      if(!res.ok)throw Error();
      const info=await res.json();
      if(!Number.isInteger(info.count))throw Error();
      count(info);
    }catch{say("Comparaison indisponible pour le moment. Votre relevé reste utilisable ici.");}
    finally{wait(false);}
  }
  async function submit(action:"save"|"publish"|"delete"){
    say("");
    if(action==="save"&&(!amount||amount>(fix?500000:24000)||!fix&&(decimal(volt)>50||decimal(amp)>5)||!/^\d{4}-(0[1-9]|1[0-2])$/.test(date)||date<yearAgo||date>now)){
      say(fix?"Indiquez un montant payé supérieur à zéro, jusqu’à 5 000 €, et un mois des douze derniers mois.":"Vérifiez les valeurs positives du testeur (jusqu’à 50 V, 5 A et 240 W) et le mois sur les douze derniers mois.");return;
    }
    wait(true);
    try{
      if(action==="save"){
        const row={receipt:crypto.randomUUID(),amount:amount!,month:date,sent:false};
        localStorage.setItem(storage,JSON.stringify(row));record(row);say("Relevé privé enregistré dans ce navigateur.");return;
      }
      if(!saved||action==="publish"&&!consent)return;
      if(action==="publish"||saved.sent){
        const res=await fetch(endpoint,{method:action==="publish"?"POST":"DELETE",headers:{"Content-Type":"application/json"},
          body:JSON.stringify(action==="publish"?{receipt:saved.receipt,entity,variant,amount:saved.amount,month:saved.month,consent:true}:{receipt:saved.receipt})});
        if(!res.ok)throw Error("server");
      }
      if(action==="delete"){
        localStorage.removeItem(storage);record(null);setPrice("");voltage("");current("");month("");say(saved.sent?"Participation retirée et relevé supprimé.":"Relevé supprimé.");
      }else{
        const row={...saved,sent:true};record(row);localStorage.setItem(storage,JSON.stringify(row));say("Contribution reçue. Les résultats restent déclaratifs.");
      }
      agree(false);count(null);
    }catch{say("Opération non confirmée. Conservez les données de ce navigateur et réessayez.");}
    finally{wait(false);}
  }
  return <section className={"in-section in-split field-log "+(fix?"field-cost":"field-power")} id={fix?"facture":"mesure"} data-nosnippet="">
    <div className="in-stack">
      <p className="in-kicker">{title}</p>
      <h2>{fix?"Combien avez-vous payé ?":"Que dit le testeur USB-C ?"}</h2>
      <p>{fix?"Reprenez la somme effectivement réglée au réparateur après les aides et remises, déplacement compris. Laissez de côté les devis.":"Recopiez les volts et les ampères affichés au même instant par votre testeur USB-C. La tension imprimée sur le bloc indique ses capacités."}</p>
      {fix&&<label>Intervention facturée<select value={work} disabled={busy} onChange={event=>{choose(event.target.value);say("");record(null);setPrice("");month("");}}>
        {Object.entries(repairs).map(([id,name])=><option value={id} key={id}>{name}</option>)}</select></label>}
      {!saved?<>
        {fix?<label>Reste à charge TTC (€)<input inputMode="decimal" maxLength={8} value={price} onChange={event=>setPrice(event.target.value)}/></label>:
        <div className="field-pair"><label>Tension (V)<input inputMode="decimal" maxLength={6} value={volt} onChange={e=>voltage(e.target.value)}/></label>
          <label>Intensité (A)<input inputMode="decimal" maxLength={5} value={amp} onChange={e=>current(e.target.value)}/></label></div>}
        <label>{fix?"Mois de la facture":"Mois de la mesure"}<input type="month" placeholder="AAAA-MM" value={date} onChange={e=>month(e.target.value)}/></label>
        <button type="button" className="ed-action" disabled={busy} onClick={()=>submit("save")}>Enregistrer mon relevé privé</button>
      </>:<>
        <p>Relevé de {saved.month.split("-").reverse().join("/")} · {saved.sent?"partagé":"sur cet appareil"}</p>
        {!saved.sent&&<><label className="field-consent"><input type="checkbox" checked={consent} disabled={busy} onChange={e=>agree(e.target.checked)}/>Je confirme ce relevé réel et j’accepte de partager le montant ou la puissance, le mois et {fix?"la fiche et le type d’intervention":"le matériel et le branchement"} pour calculer des statistiques.</label>
          <button type="button" disabled={!consent||busy} className="ed-action" onClick={()=>submit("publish")}>Contribuer à la base</button></>}
        <button type="button" className="ed-text" disabled={busy} onClick={()=>submit("delete")}>{saved.sent?"Retirer ma contribution et supprimer":"Supprimer mon relevé privé"}</button>
        <small>Participation facultative, conservée un an au maximum. Pour la retirer, revenez sur cette configuration avec ce navigateur avant d’effacer les données du site.</small>
      </>}
      <p role="status">{status}</p>
    </div>
    <div className="in-stack field-result" aria-live="polite">
      <p>{fix?repairs[work]:"Puissance instantanée · volts × ampères"}</p>
      <strong>{saved?unit(saved.amount):amount&&amount>0&&amount<=(fix?500000:24000)&&(fix||decimal(volt)<=50&&decimal(amp)<=5)?unit(amount):"À renseigner"}</strong>
      {!fix&&<p>{estimate!==undefined?"Plafond simulé du branchement · "+estimate+" W. ":""}Une lecture ponctuelle dépend aussi de la température et du niveau de batterie.</p>}
      <button type="button" className="ed-text" disabled={busy} onClick={check}>Voir les relevés partagés</button>
      {stats&&<p>{stats.count<3?"Moins de trois relevés sur cette configuration. Médiane indisponible.":"Médiane de "+stats.count+" relevés · "+unit(stats.median!)+(saved?" · Écart absolu avec votre relevé "+unit(Math.abs(saved.amount-stats.median!)):"")}</p>}
      <small>Au moins trois déclarations pour afficher une médiane. Jusqu’aux 200 plus récentes sur un an. Ces contributions ne sont pas vérifiées {fix?"par un professionnel.":"en laboratoire."}</small>
      {children}
    </div>
  </section>;
}
