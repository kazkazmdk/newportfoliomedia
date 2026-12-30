type Entry = {code:string;text:string;href:string;observation?:string};
const phrases:Record<string,string> = {
  "not-draining":"vidange eau reste cuve pleine eau ne part pas evacue pompe vide vider",
  "standing-water":"vidange reste eau fond cuve pleine flaque evacuation vide vider",
  "not-filling":"remplit pas eau arrive pas robinet remplissage",
  "takes-too-long-to-fill":"trop lent remplir eau debit faible",
  "leaking":"fuite eau coule sol gouttes flaque sous appareil",
  "overfilling":"trop eau deborde trop plein", "too-many-suds":"mousse lessive",
  "wont-spin":"essorage essore linge trempe", "dead-drum":"tambour tourne plus",
  "shakes":"vibre bouge tremble bruit essorage", "door-wont-lock":"porte bloquee ferme pas verrou hublot",
  "not-heating":"chauffe pas froid", "will-not-start":"demarre pas allume plus",
  "wont-start":"demarre pas allume plus", "not-cooling":"froid refroidit plus chaud temperature",
  "not-drying":"linge seche pas humide", "takes-too-long":"long seche lent",
  "dishes-wet":"vaisselle mouillee humide seche pas"
};
const plain=(s:string)=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
const fillers=new Set("le la les ne pas plus mon ma un une dans reste de du sous sur est des qui fait il en et".split(" "));
export function findGuides(entries:Entry[],query:string) {
  const q=plain(query);
  if(!q)return entries.filter(e=>!!e.code);
  const code=q.replaceAll(" ","");
  const direct=entries.filter(e=>e.code && plain(e.code).replaceAll(" ","")===code);
  if(direct.length)return direct;
  const tokens=q.split(" ").filter(t=>t.length>1&&!fillers.has(t));
  if(!tokens.length) return entries.filter(e=>e.code && plain(e.code).startsWith(q));
  return entries.filter(e=>{
    const title=plain(e.code+" "+e.text+" "+(phrases[e.observation??""]??""));
    return tokens.every(word=>title.includes(word));
  }).sort((a,b)=>Number(!!b.observation)-Number(!!a.observation));
}
export type { Entry };
