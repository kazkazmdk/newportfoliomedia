"use client";
import {Logbook} from "./logbook";
import {Planner} from "./planner";
import {TyrePhoto} from "./tyre-photo";
import {useState} from "react";
import type {VehicleIdentity} from "@penta/autospec";
import {technicalLabel} from "./technical-fr";

type Props={v:VehicleIdentity; topic?:string; reading?:string; edit?:()=>void; href?:string; km?:number; last?:number};
const num=(n:number)=>n.toLocaleString("fr-FR",{maximumFractionDigits:1});
const parse=(txt:string)=>/^(\d{3})\s*\/\s*(\d{2})\s*R\s*(\d{2})$/i.exec(txt);
const clean=(txt:string)=>txt.toUpperCase().replaceAll(" ","");

function Wheel({step,measure}:{step:number;measure:string}){
  const front=step===0;
  const [x1,y1,x2,y2]=front?[205,148,485,148]:step===1?[347,9,347,55]:[172,234,520,234];
  const mid=(x1+x2)/2;
  const right=step===1;
  return <svg viewBox="0 0 690 460" aria-hidden="true" className="as-wheel">
    <defs>
      <linearGradient id="rubber">
        {["#080809","#535156","#28272b","#3e3d40","#121213"].map((c,i)=><stop key={c} offset={i*.25} stopColor={c}/>)}
      </linearGradient>
    </defs>
    {front && <g>
      <rect width="690" height="460" fill="#130504b8"/>
      <rect x="205" y="12" width="280" height="436" rx="54" fill="url(#rubber)" stroke="#7f7f7f" strokeWidth="2"/>
      {[254,312,378,436].map(x=><path key={x} d={`M${x} 20V440`} stroke="#101013" strokeWidth="11"/>)}
      {Array.from({length:11},(_,i)=><path key={i} transform={"translate(0 "+(i*35+39)+")"} d="M209 18l40-15m10 17 47-17m11 1 28 12 27-12m12 0 46 16m12-16 38 14" strokeWidth="7" stroke="#131316" fill="none"/>)}
    </g>}
    <g key={step} className="as-dimension">
      {step===2 && <circle cx="346" cy="234" r="175" stroke="#fff" strokeWidth="4" fill="none" strokeDasharray="9 6"/>}
      <path d={right?"M313 9h68M313 55h68":"M"+x1+" "+(y1-28)+"v56M"+x2+" "+(y2-28)+"v56"} stroke="#fff" strokeWidth="5"/>
      <line x1={x1} y1={y1} x2={x2} y2={y2} pathLength={1} stroke="#ff432a" strokeWidth="9" strokeLinecap="round"/>
      {[x1,x2].map((x,i)=><circle key={i} cx={x} cy={i?y2:y1} r="8" fill="#fff"/>)}
      {right && <path d="M347 32 466 97h74" fill="none" stroke="white" strokeWidth="3"/>}
      <g transform={right?"translate(526 99)":"translate("+mid+" "+(y1+70)+")"}>
        <rect x="-116" y="-35" width="232" height="70" fill="#fa3920" rx="5"/>
        <text fill="white" textAnchor="middle" y="15" fontFamily="Anton,Impact,sans-serif" fontSize="39">{measure}</text>
      </g>
    </g>
  </svg>;
}

function Tyres({v,reading,edit,href}:Props) {
  const hasReading=reading && parse(reading);
  const [axle,change]=useState(hasReading?"Relevé":"Avant");
  const [step,select]=useState(1);
  const size=axle==="Relevé" && hasReading ? reading! : axle==="Arrière"?v.tyres.rear:v.tyres.front;
  const tokens=parse(size);
  if(!tokens)return null;
  const [,width,ratio,diameter]=tokens;
  const side=Number(width)*Number(ratio)/100;
  const measure=[width+" mm",num(side)+" mm",diameter+" pouces"][step];
  const back=axle==="Arrière";
  const reference=back?v.tyres.rear:v.tyres.front;
  const different=hasReading && clean(reading!)!==clean(reference);
  const same=v.tyres.front===v.tyres.rear;
  const copies=[
    "De flanc à flanc, le pneu mesure "+width+" mm de largeur nominale. Lisez le nombre avant la barre oblique.",
    "Le flanc mesure "+ratio+" % de la largeur. Ici, "+width+" × "+ratio+" ÷ 100 donne "+num(side)+" mm de hauteur environ.",
    "R indique une construction radiale. Le diamètre de la jante est de "+diameter+" pouces, soit "+num(Number(diameter)*25.4)+" mm."
  ];
  return <section className="as-lab" id="en-pratique" aria-label="Lecture des dimensions de pneu">
    <div className="as-lab-head">
      <p>{v.make} {v.model} · {same?"Même taille avant et arrière":"Deux montes différentes"}</p>
      <h2>Lire le flanc</h2>
      <div className="as-axle">{["Avant","Arrière",...(hasReading?["Relevé"]:[])].map(label=>
        <button key={label} aria-pressed={axle===label} onClick={()=>change(label)}>{label}</button>)}</div>
    </div>
    <div className="as-lab-visual" key={axle}>
      <Wheel step={step} measure={measure}/>
      <small>{step===0?"Vue de face":"Vue de côté"} · Illustration hors échelle</small>
    </div>
    <div className="as-lab-copy">
      <div className="as-numbers" role="group" aria-label="Choisir une mesure">
        {[width,ratio,"R"+diameter].map((value,i)=><button type="button" aria-pressed={step===i} key={i} onClick={()=>select(i)}>
          <b>{value}</b>{["Largeur","Flanc","Jante"][i]}</button>)}
      </div>
      <p aria-live="polite" key={step}>{copies[step]}</p>
      {different && <p className="as-diff">Écart entre le relevé et {back?"l’arrière":"l’avant"} · {["largeur", "rapport hauteur/largeur", "jante"].filter((_,i)=>hasReading[i+1]!==parse(reference)?.[i+1]).join(", ")}.</p>}
      <small>{hasReading?(different?"Faites confirmer la monte et la pression par le constructeur.":"Dimensions identiques au relevé. Vérifiez aussi les indices de charge et de vitesse."):same?"Comparez les deux essieux et vérifiez les indices de charge et de vitesse sur la fiche constructeur.":"Avant · "+v.tyres.front+" / Arrière · "+v.tyres.rear+". Vérifiez chaque essieu avant de choisir la pression."}</small>
      {edit?<button className="ed-text" onClick={edit}>Saisir mon marquage</button>:href?<a className="ed-text" href={href}>Voir la fiche des pneus</a>:null}
    </div>
    <TyrePhoto vehicle={v} reading={reading}/>
  </section>;
}

function LabelReader({v,topic,href}:Props) {
  const [step,choose]=useState(0);
  const battery=topic==="battery",vin=topic==="problems";
  const values=vin?[
    ["D.1","Marque","Comparez la marque avec celle du véhicule avant de consulter les rappels."],
    ["D.3","Modèle","Vérifiez la dénomination commerciale. La finition et le moteur peuvent varier pour un même modèle."],
    ["E","Numéro de série","La case E contient les 17 caractères du VIN. Saisissez-les uniquement sur le portail du constructeur pour vérifier les rappels."]
  ]:battery?[
    ["Technologie",technicalLabel(v.battery.type),"Vérifiez la technologie de la batterie auxiliaire dans la notice. Sur une électrique, ne touchez pas au circuit de traction."],
    ["Capacité",v.battery.ah?v.battery.ah+" Ah":"À confirmer","Ah indique la capacité. Le courant de démarrage est exprimé en ampères (A). Demandez la référence exacte au garage."],
    ["Polarité","Borne +","Comparez sur une photo la position du + avec la fiche de la pièce. Faites aussi confirmer les dimensions et la fixation."]
  ]:[
    ["Viscosité",technicalLabel(v.oil.viscosity),"Trouvez cette suite de chiffres et la lettre W sur le bidon. Vérifiez ensuite la norme demandée pour votre moteur."],
    ["Norme",technicalLabel(v.oil.spec),"Comparez la référence complète de la notice et celle du bidon. Deux huiles de même viscosité peuvent avoir des homologations différentes."],
    ["Vidange",num(v.oil.capacity_liters)+" L","Capacité indicative pour une vidange"+(v.oil.with_filter?" avec changement du filtre":"")+". Pour un appoint, suivez le niveau mesuré selon la notice."]
  ];
  return <section className="as-lab" id="en-pratique" aria-label="Repères à vérifier">
    <div className="as-lab-head"><p>{v.make} {v.model} · {v.generation}</p>
      <h2>{vin?"Carte grise":battery?"Batterie auxiliaire":"Choisir l’huile"}</h2></div>
    <div className="as-lab-visual as-annotated">
      <div className="as-document">
        <b>{vin?"Certificat d’immatriculation":battery?"Batterie · repères":"Carnet · "+v.engine_code}</b>
        {values.map(([k,val],i)=><button key={k} aria-pressed={i===step} onClick={()=>choose(i)}><span>{k}</span><b>{val}</b></button>)}
      </div>
      <small>{vin?"Exemple français · clé de lecture":"Repères du catalogue · à confirmer"}</small>
    </div>
    <div className="as-lab-copy">
      <div className="as-axle">{values.map(([k],i)=><button key={k} aria-pressed={step===i} onClick={()=>choose(i)}>{k}</button>)}</div>
      <p key={step} aria-live="polite">{values[step][2]}</p>
      {href && <a className="ed-text" href={href}>Ouvrir la fiche détaillée</a>}
    </div>
  </section>;
}

function ServiceLimit({v,km,last,href}:Props) {
  const oil=v.services.find(s=>s.id==="oil");
  const service=oil??v.services.find(s=>s.id==="tyres");
  const [months,setMonths]=useState(0);
  const [distance,setDistance]=useState(0);
  if(!service)return null;
  const {interval_months:limit,interval_km:max}=service;
  const observed=oil&&km!=null&&last!=null&&km>=last?km-last:null;
  const driven=observed??distance;
  const alert=months>=limit || driven>=max;
  return <section className="as-lab" id="en-pratique" aria-label="Simuler une échéance">
    <div className="as-lab-head"><p>{v.make} {v.model} · {oil?"Vidange":"Contrôle des pneus"} · Simulation</p>
      <h2>{alert?"Limite atteinte":"Quand prévoir l’entretien ?"}</h2></div>
    <div className="as-lab-visual as-deadline">
      {[[driven,max,"km"],[months,limit,"mois"]].map(([n,bound,unit])=><div key={unit}>
        <b>{num(Number(n))} {unit}</b><span> / {num(Number(bound))} {unit}</span>
        <div><i style={{width:Math.min(100,Number(n)*100/Number(bound))+"%"}}/></div>
      </div>)}
      <small>Intervalles indicatifs · Vérifiez le carnet constructeur</small>
    </div>
    <div className="as-lab-copy">
      {observed===null?<label>Distance depuis le dernier entretien<input type="range" min="0" max={max} step="100" value={distance} onChange={e=>setDistance(Number(e.target.value))}/></label>
        :<small>Distance calculée d’après vos deux relevés.</small>}
      <label>Mois écoulés depuis l’intervention<input type="range" min="0" max={limit} value={months} onChange={e=>setMonths(Number(e.target.value))}/></label>
      <p role="status">{alert?"La première limite atteinte suffit. Vérifiez la date de la facture avant de prendre rendez-vous.":"Dans cet exemple, il reste "+num(max-driven)+" km ou "+(limit-months)+" mois. Retenez la première limite atteinte."}</p>
      {href && <a className="ed-text" href={href}>Calculer avec mon kilométrage</a>}
    </div>
  </section>;
}

export function Workshop(props:Props){
  const tool=props.topic==="maintenance"?<ServiceLimit {...props}/>:!props.topic||props.topic==="tyres"?<Tyres key={props.reading} {...props}/>:<LabelReader key={props.topic} {...props}/>;
  return <>{tool}<Planner key={props.v.id+"-"+props.topic} v={props.v} topic={props.topic} reading={props.km} last={props.last}/><Logbook key={props.v.id} v={props.v} km={props.km}/></>;
}
