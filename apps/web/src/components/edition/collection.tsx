import { Icon } from "@/components/edition";
import Link from "next/link";
import { PhotoImage } from "./photo";
import type {PhotoId} from "./photos";
import { Tile } from "./tile";

type Shelf = {heading:string;items:[string,number,string,string][]};
const shelves:Record<string,Shelf>={
  fixcode:{heading:"Vous n’avez pas de code ?",items:[
    ["lg/washer/not-draining",0,"L’eau reste dans la cuve","Lave-linge LG"],
    ["bosch/dishwasher/leaking",1,"Fuite · Mettre l’appareil en sécurité","Lave-vaisselle Bosch"],
    ["samsung/washer/4c-error",2,"Le tambour ne se remplit pas","Lave-linge Samsung"]
  ]},
  autospec:{heading:"À l’atelier",items:[
    ["bmw/3-series/g20/320d-b47",0,"BMW Série 3","G20 · 320d"],
    ["tesla/model-3/highland/rwd",1,"Tesla Model 3","Highland · Propulsion"],
    ["renault/clio/5/1-0-tce",2,"Renault Clio","V · 1.0 TCe"],
    ["ford/focus/mk4/1-0-ecoboost",3,"Ford Focus","Mk4 · 1.0 EcoBoost"]
  ]},
  wearthere:{heading:"D’une saison à l’autre",items:[
    ["london/november/what-to-wear",0,"Londres","Novembre · sous la pluie"],
    ["reykjavik/january/what-to-wear",1,"Reykjavík","Janvier · au bord du port"],
    ["lisbon/july/packing",2,"Lisbonne","Juillet · au soleil"]
  ]},
  chargematch:{heading:"Et vos autres appareils ?",items:[
    ["iphone-16",3,"iPhone 16","Choisir un bloc"],
    ["steam-deck",2,"Steam Deck","Comparer les ports"],
    ["airpods-max-usbc",1,"AirPods Max","Vérifier la prise USB-C"]
  ]},
  tripcost:{heading:"Trois trajets depuis Paris",items:[
    ["paris/to/lille",0,"Lille","Le train ou la voiture ?"],
    ["paris/to/london",0,"Londres","Prévoir les contrôles"],
    ["paris/to/lyon",3,"Lyon","Partager les frais"]
  ]}
};
export function Collection({site,query=""}:{site:"fixcode"|"autospec"|"wearthere"|"chargematch"|"tripcost";query?:string}){
  const shelf=shelves[site];
  const shots:Partial<Record<typeof site,(PhotoId|null)[]>>={
    autospec:["auto-143","auto-99","auto-55","auto-114"],
    fixcode:["fixfr-22",null,null],
    chargematch:["charge-68","charge-64","charge-59"],
    tripcost:["trip-9","trip-18","trip-32"]
  };
  const photos=shots[site];
  return <section className="ed-collection">
    <h2>{shelf.heading}</h2>
    <div>{shelf.items.map(([path,cell,label,intro],i)=>
      <Link key={path} href={"/"+site+"/"+path+query}>
        <figure>{photos?.[i] ? <PhotoImage id={photos[i]!}/> : site==="fixcode" && i===1 ? <span className="fc-isolate-art" /> : site==="fixcode" && i===2 ? <span className="ed-faucet"/> :
          <Tile sheet={site==="fixcode"? i===0 ? "waterdetail":"interventions":site==="wearthere"?"weekends":"bench"} cell={cell} alt=""/>}
        </figure>
        <div><small>{intro}</small><strong>{label}</strong><span aria-hidden="true"><Icon name="upRight"/></span></div>
      </Link>)}</div>
  </section>;
}
