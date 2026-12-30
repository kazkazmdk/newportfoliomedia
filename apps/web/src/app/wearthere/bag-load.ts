type Piece={id:string;weight_kg:number;volume_l:number};
export function bagLoad(items:Piece[],quantity:(id:string)=>number,wornId:string) {
  const worn=items.find(item=>item.id===wornId && ["boots","sneakers","sandals"].includes(item.id));
  let grams=0,ml=0,packed=0;
  for(const item of items) {
    const count=Math.max(0,quantity(item.id)-(item===worn?1:0));
    grams+=Math.round(item.weight_kg*1000)*count;
    ml+=Math.round(item.volume_l*1000)*count;
    packed+=count;
  }
  return {kg:grams/1000,litres:ml/1000,packed,worn};
}
