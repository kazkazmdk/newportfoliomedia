"use client";
import {useState,useEffect,type FormEvent} from "react";
import type {VehicleIdentity} from "@penta/autospec";
import {localDate} from "./calendar";
import {jobs,validVisit,exportVisits,fitsClock,type Visit} from "./history";
import {fee} from "../fixcode/quote";
const euro=(n:number)=>(n/100).toLocaleString("fr-FR",{style:"currency",currency:"EUR"});
const num=(n:number)=>n.toLocaleString("fr-FR");
export function Logbook({v,km}:{v:VehicleIdentity;km?:number}){
  const key="penta.autospec.log.v1."+v.id;
  const [book,setBook]=useState<Visit[]>([]);
  const [notice,setNotice]=useState("");
  const [editing,edit]=useState("");
  const [remove,ask]=useState("");
  const [when,date]=useState("");
  const [amount,paid]=useState("");
  const [reading,record]=useState("");
  const [kind,pick]=useState(jobs[0]);
  const [note,write]=useState("");
  const [ready,enable]=useState(false);
  useEffect(()=>{
    function read(){
      try{
        const list=JSON.parse(localStorage.getItem(key)??"[]");
        if(!Array.isArray(list)||!list.every(row=>validVisit(row,localDate(new Date()))))throw Error();
        setBook(list);enable(true);
      }catch{enable(false);setNotice("Impossible de lire ce carnet sur cet appareil.");}
    }
    read();window.addEventListener("storage",read);
    return ()=>window.removeEventListener("storage",read);
  },[key]);
  function fill(row?:Visit){
    edit(row?.id??"");date(row?.when??"");paid(row?.paid==null?"":String(row.paid/100).replace(".",","));write(row?.note??"");
    record(row?String(row.km):"");pick(row?.job??jobs[0]);ask("");setNotice("");
  }
  function save(list:Visit[],message:string){
    try{
      if(!ready)return;
      if((localStorage.getItem(key)??"[]")!==JSON.stringify(book))return setNotice("Le carnet a changé. Rechargez la page.");
      if(list.length)localStorage.setItem(key,JSON.stringify(list));else localStorage.removeItem(key);
      setBook(list);fill();setNotice(message);
    }catch{setNotice("Espace local indisponible. Exportez votre carnet avant de continuer.");}
  }
  function submit(e:FormEvent){
    e.preventDefault();
    const cost=fee(amount);
    const entry={id:editing||crypto.randomUUID(),when,km:Number(reading),job:kind,paid:cost,note:note.trim()};
    if(!/^\d+$/.test(reading)||!validVisit(entry,localDate(new Date()))||amount&&cost===null)return setNotice("Vérifiez la date passée, le kilométrage entier et le prix TTC.");
    if(!fitsClock(book,entry))return setNotice("Le compteur est incohérent avec un relevé plus ancien ou plus récent. Vérifiez la facture.");
    const next=[entry,...book.filter(row=>row.id!==editing)].sort((a,b)=>b.when.localeCompare(a.when)||b.km-a.km);
    save(next,editing?"Intervention mise à jour.":"Intervention enregistrée sur cet appareil.");
  }
  function download(){
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([exportVisits(book)],{type:"text/csv;charset=utf-8"}));
    a.download="carnet-"+v.make_slug+"-"+v.model_slug+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  const total=book.reduce((sum,row)=>sum+(row.paid??0),0);
  return <section id="carnet" className="in-section in-split as-journal" data-nosnippet="">
    <form className="in-stack" onSubmit={submit}>
      <p className="in-kicker">{v.make} {v.model} · {v.generation} · {v.variant}</p>
      <h2>Carnet de bord</h2>
      <p>Gardez la trace de chaque passage au garage. Reprenez la date et les montants de la facture.</p>
      <label>Intervention réalisée<select value={kind} onChange={e=>pick(e.target.value)}>{jobs.map(job=><option key={job}>{job}</option>)}</select></label>
      <label>Date de facturation<input required type="date" min="1950-01-01" value={when} onChange={e=>date(e.target.value)}/></label>
      <div className="as-odometers">
        <label>Compteur relevé (km)<input required inputMode="numeric" placeholder={km?String(km):"km"} maxLength={7} value={reading} onChange={e=>record(e.target.value)}/></label>
        <label>Montant payé (€)<input inputMode="decimal" maxLength={9} placeholder="Facultatif" value={amount} onChange={e=>paid(e.target.value)}/></label>
      </div>
      <label>Note personnelle<input maxLength={300} value={note} placeholder="Ex. plaquettes avant" onChange={e=>write(e.target.value)}/></label>
      <div className="in-actions"><button className="ed-action" disabled={!ready}>{editing?"Valider les corrections":"Inscrire au carnet"}</button>
        {editing&&<button type="button" className="ed-text" onClick={()=>fill()}>Annuler</button>}</div>
      <small role="status">{notice||"Ce carnet est propre à cette version du véhicule et à ce navigateur. Aucune facture n’est envoyée."}</small>
    </form>
    <div className="as-history in-stack">
      <span>Dépenses renseignées</span>
      <strong>{book.some(row=>row.paid!=null)?euro(total):"À renseigner"}</strong>
      {!book.length?<p>Votre première intervention apparaîtra ici, avec le kilométrage relevé ce jour-là.</p>:<>
        <p>{book.length} relevé{book.length>1?"s":""}{book.length>1?" · "+num(book[0].km-book[book.length-1].km)+" km entre les relevés":""}</p>
        <button type="button" className="ed-text" onClick={download}>Exporter le carnet (.csv)</button>
        {book.map(row=><article key={row.id}><small>{row.when.split("-").reverse().join("/")} · {num(row.km)} km</small>
          <div className="in-row"><b>{row.job}</b><b>{row.paid===null?"Sans montant":euro(row.paid)}</b></div>
          {row.note&&<p>{row.note}</p>}
          <div className="in-actions">
            <button type="button" className="ed-text" onClick={()=>{fill(row);document.getElementById("carnet")?.scrollIntoView();}}>Modifier</button>
            {remove===row.id?<><button type="button" className="ed-text" onClick={()=>save(book.filter(r=>r.id!==row.id),"Intervention supprimée.")}>Confirmer la suppression</button>
              <button type="button" onClick={()=>ask("")}>Annuler</button></>:<button type="button" className="ed-text" onClick={()=>ask(row.id)}>Supprimer</button>}
          </div></article>)}
      </>}
    </div>
  </section>;
}
