const day=86400000;
export function localDate(now:Date) {
  return new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10);
}
const iso=(stamp:number)=>new Date(stamp).toISOString().slice(0,10);
export function maintenanceDate(previous:string,today:string,kmThen:number,kmNow:number,months:number,interval:number) {
  const start=Date.parse(previous);
  const end=Date.parse(today);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(previous)||!Number.isFinite(start)||iso(start)!==previous||
    previous<"1950-01-01"||!Number.isFinite(end)||start>end||![kmThen,kmNow,months,interval].every(Number.isSafeInteger)||
    kmThen<0||kmNow<kmThen||kmNow>2000000||months<1||interval<1)return null;
  const then=new Date(start);
  const year=then.getUTCFullYear(),month=then.getUTCMonth()+months;
  const lastDay=new Date(Date.UTC(year,month+1,0)).getUTCDate();
  const byTime=Date.UTC(year,month,Math.min(lastDay,then.getUTCDate()));
  const driven=kmNow-kmThen;
  const left=interval-driven;
  const ageDays=(end-start)/day;
  const byDistance=left<=0?end:ageDays>=7&&driven>0?end+Math.floor(left*ageDays/driven)*day:Infinity;
  const target=Math.min(byTime,byDistance);
  const reached=byTime<=end||left<=0;
  return {date:iso(target),calendar:iso(byTime),nextKm:kmThen+interval,left,reached,
    basis:byDistance<byTime?"km":"date",projection:Number.isFinite(byDistance)&&left>0,
    reminder:iso(Math.max(end,target-14*day))};
}
function fold(text:string){
  const encode=new TextEncoder();
  let output="",length=0;
  for(const char of text){
    const bytes=encode.encode(char).length;
    if(length+bytes>75){output+="\r\n ";length=1;}
    output+=char;length+=bytes;
  }
  return output;
}
export function eventFile(reminder:string,subject:string,note:string,now:Date,uid:string) {
  const escape=(s:string)=>s.replace(/([\\,;])/g,"\\$1").replace(/[\r\n]+/g," ");
  return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//AutoSpec//Entretien//FR","BEGIN:VEVENT",
    "UID:"+uid+"@autospec","DTSTAMP:"+now.toISOString().slice(0,19).replace(/[-:]/g,"")+"Z",
    "DTSTART;VALUE=DATE:"+reminder.replaceAll("-",""),"SUMMARY:"+escape(subject),
    "DESCRIPTION:"+escape(note),"TRANSP:TRANSPARENT","END:VEVENT","END:VCALENDAR",""].map(fold).join("\r\n");
}
