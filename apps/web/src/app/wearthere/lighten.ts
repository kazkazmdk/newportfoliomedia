type Piece={id:string;weight_kg:number};
export const grams=(kg:number)=>Math.round(kg*1000);
export const weight=(g:number)=>(g/1000).toLocaleString("fr-FR",{maximumFractionDigits:3})+" kg";
export function lighten(items:Piece[],quantity:(id:string)=>number,worn:string,excess:number){
  const pair=items.filter(p=>["boots","sneakers","sandals"].includes(p.id)).sort((a,b)=>b.weight_kg-a.weight_kg)[0];
  const initial=items.find(p=>p.id===worn)?.weight_kg??0;
  let gain=0;
  let wear="";
  if(excess>0&&pair&&pair.weight_kg>initial){
    gain=grams(pair.weight_kg)-grams(initial);
    wear=pair.id;
  }
  // Take only duplicates, preferring fewer changes. Keep at least one of every selected item.
  const drop:Record<string,number>={};
  const duplicates=items.filter(p=>quantity(p.id)>1).sort((a,b)=>b.weight_kg-a.weight_kg);
  for(const item of duplicates) {
    if(gain>=excess)break;
    const g=grams(item.weight_kg);
    if(!g)continue;
    const n=Math.min(quantity(item.id)-1,Math.ceil((excess-gain)/g));
    gain+=n*g;
    drop[item.id]=n;
  }
  return {wear,drop,gain,remaining:Math.max(0,excess-gain)};
}
