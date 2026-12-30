// Relative time zones of the current European cities outside a clock change.
function offset(country:string) {
  return ["UK","IE","PT"].includes(country) ? 0 : country==="FI" ? 120 : 60;
}
export function localShift(from:string,to:string) {
  return offset(to)-offset(from);
}
export function clockMinutes(raw:string) {
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(raw))return null;
  return Number(raw.slice(0,2))*60+Number(raw.slice(3));
}
export function leaveBy(arrival:number,duration:number,shift:number,buffer:number) {
  const end=arrival-Math.ceil(duration)-shift-buffer;
  const day=Math.floor(end/1440);
  const local=end-day*1440;
  const label=String(Math.floor(local/60)).padStart(2,"0")+" h "+String(local%60).padStart(2,"0");
  return {end,label:label+(day===-1?" la veille":day<0?" à J"+day:day>0?" à J+"+day:"")};
}
export function schedule<T extends {total:number;missing:boolean;minutes:number}>(
  quotes:T[],people:number,cents:number|null,arrival:number,start:number|null,shift:number,buffer:number
){
  const rows=quotes.map(quote=>{
    const {end,label}=leaveBy(arrival,quote.minutes,shift,buffer);
    const late=start!==null&&end<start;
    const over=cents!==null && Math.round(quote.total*100)>cents*people;
    return {quote,end,label,late,over,ok:!quote.missing&&!late&&!over};
  });
  const choice=rows.filter(row=>row.ok).sort((a,b)=>a.quote.total-b.quote.total||b.end-a.end)[0];
  return {rows,choice};
}
