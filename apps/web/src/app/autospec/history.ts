export const jobs=["Révision","Vidange","Pneus","Freins","Batterie","Contrôle technique","Réparation","Achat","Assurance","Contrôle du compteur","Autre"];
export type Visit={id:string;when:string;km:number;job:string;paid:number|null;note:string};
export function validVisit(row:Visit,today:string) {
  return row&&typeof row.id==="string"&&/^[a-z0-9-]{1,60}$/i.test(row.id)&&
    /^\d{4}-\d{2}-\d{2}$/.test(row.when)&&row.when>="1950-01-01"&&row.when<=today&&
    Number.isFinite(Date.parse(row.when))&&new Date(row.when).toISOString().slice(0,10)===row.when&&
    Number.isSafeInteger(row.km)&&row.km>=0&&row.km<=2000000&&
    (row.paid===null||(Number.isSafeInteger(row.paid)&&row.paid>=0&&row.paid<=1000000000))&&
    jobs.includes(row.job)&&typeof row.note==="string"&&row.note.length<=300;
}
export function fitsClock(rows:Visit[],item:Visit){
  return rows.every(row=>row.id===item.id||row.when===item.when||
    (row.when<item.when?row.km<=item.km:row.km>=item.km));
}
export function exportVisits(rows:Visit[]){
  const quote=(s:string)=>'"'+(/^[\s]*[=+@-]/.test(s)?"'":"")+s.replaceAll('"','""')+'"';
  return "\ufeff"+[["Date","Compteur (km)","Type","Montant réglé (€)","Note"],...rows.map(row=>
    [row.when,String(row.km),row.job,row.paid===null?"":(row.paid/100).toFixed(2).replace(".",","),row.note]
  )].map(row=>row.map(quote).join(";")).join("\r\n");
}
