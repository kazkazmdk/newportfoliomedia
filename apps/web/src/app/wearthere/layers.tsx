"use client";
import {Icon} from "@/components/edition";
import {useState, type ReactNode} from "react";

type Piece = {id:string;weight_kg:number;volume_l:number};
type Props = {
  title:string; period:string; low:number; high:number; rain:number;
  link:string; action:string; choices?:Piece[]; worn?:string; wear?:(id:string)=>void;
  item?:(id:string)=>ReactNode; kg?:number; litres?:number;
};
const looks = [
  ["Chapeau et haut léger","Un chapeau à larges bords protège les yeux. Laissez de l’air entre la peau et le tissu. Pensez à couvrir vos épaules au soleil.",43,6],
  ["Manches retroussées","Une chemise ample passe du matin au déjeuner. Retroussez les manches quand il fait chaud et redescendez-les à l’ombre.",34,36],
  ["Une maille sur la chemise","Le pull garde le buste au chaud. Choisissez-le assez souple pour pouvoir plier les bras avec une chemise dessous.",57,29],
  ["Le col bien couvert","Glissez une maille sous le manteau et fermez le col. Par grand froid, ajoutez des gants, un bonnet et une couche thermique.",50,19],
  ["La capuche dégagée","Fermez la veste sur vos autres couches. Tournez la tête des deux côtés pour vérifier que la capuche laisse le champ de vision libre.",42,10],
  ["Une couche facile à retirer","La surchemise se porte ouverte sur un haut léger. Gardez-la à portée de main pour les transports climatisés et le retour.",37,24],
] as const;
const shoeNames:Record<string,string>={sneakers:"Baskets",boots:"Bottines",sandals:"Sandales"};
const n=(x:number)=>x.toLocaleString("fr-FR",{maximumFractionDigits:2});
function outfit(c:number){return c<8?3:c<15?2:c<20?5:c<26?1:0;}

export function Layers({title,period,low,high,rain,link,action,choices,worn,wear,item,kg,litres}:Props) {
  const [index,pick]=useState(0);
  const clothes=[outfit(low),outfit(high),4];
  const repeated=clothes[0]===clothes[1];
  const active=index===1&&repeated?0:index;
  const pose=clothes[active];
  const [heading,tip,x,y]=looks[pose];
  const shoes=choices?.find(p=>p.id===worn);
  const packing=!!(choices?.length && wear && item);
  const same=repeated && active===0;
  return <section className="wt-layers" id="en-pratique" aria-label="Adapter sa tenue au climat">
    <div className="wt-layer-intro">
      <p>{title} · {period}</p>
      <h2>{packing?"À porter ou à ranger ?":"Du matin au soir"}</h2>
    </div>
    <div className="wt-layer-show" role="group" aria-label="Exemples de tenues">
      {clothes.map((cell,i)=>i===1 && repeated ? null : <button type="button" key={i} onClick={()=>pick(i)} aria-pressed={i===active}
        aria-label={["Heures fraîches","Heures chaudes","En cas de pluie"][i]+" · "+looks[cell][0]}>
        <span className="wt-portrait" style={{backgroundPosition:(cell%3*50)+"% "+(cell>2?100:0)+"%"}}>
          {i===active && <i style={{left:x+"%",top:y+"%"}}/>}
        </span>
        <span>{i===2?"Averse":repeated?low+" à "+high+" °C":(i===0?low:high)+" °C"}</span>
      </button>)}
    </div>
    <div className="wt-layer-text">
      <div key={index} aria-live="polite">
        <h3>{heading}</h3>
        <p>{same?"Gardez la même base toute la journée. ":""}{tip}</p>
        {active===2 && <p>{rain<1?"Moins d’un jour":rain+" jour"+(rain===1?"":"s")} de pluie par mois en moyenne{low<8?" · Prévoyez une protection chaude sous la veste.":"."}</p>}
      </div>
      {packing && <div className="wt-transfer">
        <div><span>Dans le sac</span><strong>{n(kg??0)} kg · {n(litres??0)} L</strong></div>
        <div className="wt-shoe-track" aria-hidden="true">
            <span>Dans la valise</span><span>Aux pieds</span>
            <i data-worn={!!shoes}>{item((shoes??choices[0]).id)}</i>
          </div>
          <div role="group" aria-label="Paire portée pendant le trajet">
          <button type="button" aria-pressed={!worn} onClick={()=>wear("")}>Tout ranger</button>
          {choices.map(p=><button type="button" key={p.id} aria-pressed={p.id===worn} onClick={()=>wear(p.id===worn?"":p.id)}>
            {item(p.id)}{shoeNames[p.id]}
          </button>)}
        </div>
        <p aria-live="polite">{shoes ? "Aux pieds, cette paire libère "+Math.round(shoes.weight_kg*1000)+" g et "+n(shoes.volume_l)+" L." : "Choisissez une paire à porter pour alléger le sac."}</p>
      </div>}
      <a className="wt-layer-go" href={link}>{action} <Icon name="upRight"/></a>
      <small>Silhouettes illustrées par IA · Climat habituel, à ajuster selon la météo et vos vêtements.{packing?" Poids estimé du contenu seul.":""}</small>
    </div>
  </section>;
}
