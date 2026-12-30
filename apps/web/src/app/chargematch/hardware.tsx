import { Photo } from "@/components/edition/photo";
import { Tile } from "@/components/edition/tile";

export function Hardware({slug,connector}:{slug:string;connector:string}){
  if(slug==="galaxy-watch7")return <Photo id="charge-510" fit="cover" caption="Samsung Galaxy Watch7 · Vue du cadran"/>;
  if(slug==="apple-watch")return <Photo id="charge-318" fit="contain" caption="Apple Watch · Exemple Series 10"/>;
  if(connector==="Lightning")return <Photo id="charge-302" caption="Côté appareil · Fiche Lightning"/>;
  if(slug==="iphone-16")return <Photo id="charge-68" fit="contain" caption="iPhone 16 · Bleu outremer"/>;
  if(slug==="steam-deck")return <Photo id="charge-64" fit="contain" caption="Steam Deck · Vue avant"/>;
  if(slug==="airpods-max-usbc")return <Photo id="charge-59" fit="contain" caption="AirPods Max · Port non visible"/>;
  if(slug==="nintendo-switch")return <Photo id="charge-25" fit="contain" caption="Nintendo Switch · Console seule"/>;
  if(slug.startsWith("macbook-air-15"))return <Photo id="charge-299" fit="contain" caption="MacBook Air 15 pouces · Exemple de format"/>;
  if(slug.includes("macbook"))return <Photo id="charge-54" caption="Prise USB-C sur un MacBook · Exemple"/>;
  const cell= /book|laptop|framework|xps|thinkpad|yoga|surface-pro|spectre/.test(slug) ? 0 :
    /headphones|wh-1000|airpods-max|quietcomfort|bose|beats/.test(slug) ? 1 :
    /deck|switch|ally|legion-go|portal/.test(slug) ? 2 :
    /ipad|tablet|galaxy-tab/.test(slug) ? 3 : null;
  if(cell!==null) return <Tile sheet="bench" cell={cell} alt={["Ordinateur portable","Casque audio","Console portable","Tablette"][cell]+" · illustration"}/>;
  const small=connector==="Watch" ? 2 : /buds|airpods/.test(slug) ? 3 :
    /iphone|galaxy|pixel|xiaomi|oneplus|nothing|fairphone|motorola/.test(slug) ? 0 : null;
  if(small===null)return <Photo id="charge-11" caption="Côté chargeur · Embout USB-C"/>;
  return <Tile sheet="charge" cell={small} alt={["Téléphone","","Montre","Écouteurs"][small]+" · illustration"}/>;
}
