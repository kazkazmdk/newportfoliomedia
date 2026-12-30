import {isGarment,moments} from "./fitting-looks";

// A saved look can only refer to catalogue pieces. It cannot contain blobs,
// personal attributes, prompts or links to an image.
export function readLook(value:unknown,start?:string,end?:string){
  if(typeof value!=="string"||value.length>240)return;
  const [period,day,...items]=value.split(",");
  if(!/^[0-3]$/.test(period)||!moments[+period])return;
  if(day!==""&&(!start||!end||day<start||day>end||!/^\d{4}-\d{2}-\d{2}$/.test(day)
    ||!Number.isFinite(Date.parse(day))||new Date(day).toISOString().slice(0,10)!==day))return;
  if(items.length>7||!items.every(isGarment)||new Set(items).size!==items.length)return;
  const count=(ids:string[])=>items.filter(id=>ids.includes(id)).length;
  const clothes=items.includes("dress")?0:1;
  if(count(["shirt","linen","tee"])!==clothes||count(["jeans","trousers","shorts","skirt"])!==clothes||
    count(["sandals","sneakers","boots"])!==1||count(["knit","hoodie"])>1||count(["raincoat","overshirt","wool-coat"])>1)return;
  return {moment:+period,day:day||start||"",items};
}
