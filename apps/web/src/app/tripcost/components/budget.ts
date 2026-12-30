import { compareRoute, railSource, type RouteRecord } from "@penta/tripcost";

type Search = {get:(key:string)=>string|null};
export const inputs = ["arrive","startAt","margin","cap","consumption","wear","parking","tolls","fuel","train","backFare","return","rail","ferry","delay","access","exit"] as const;
export function budgetParams(search: Search) {
  const values = new URLSearchParams();
  for (const key of inputs) {
    const raw = search.get(key);
    if (raw === null || !raw.trim()) continue;
    if(key==="arrive"||key==="startAt"){
      if(/^([01]\d|2[0-3]):[0-5]\d$/.test(raw))values.set(key,raw);
      continue;
    }
    if(key==="margin" && !["0","15","30","45","60"].includes(raw))continue;
    if (key === "wear" || key === "return") {
      if (raw === "1") values.set(key,raw);
      continue;
    }
    const value = Number(raw);
    if (key==="cap" && (!/^\d+(?:\.\d{1,2})?$/.test(raw)||value<=0))continue;
    if (key==="consumption" && (value<0.1 || value>100)) continue;
    if ((key==="access" || key==="exit") && (!Number.isInteger(value)||value<0||value>360)) continue;
    if (key==="delay" && (!Number.isInteger(value)||value<0||value>1440)) continue;
    if (key==="rail" && (!Number.isInteger(value)||value<1||value>4320)) continue;
    if (Number.isFinite(value) && value >= 0 && value <= 100000 && (key !== "train" || value >= 0.01)) values.set(key,String(["train","backFare","parking","tolls","ferry","consumption"].includes(key)?Math.round(value*100)/100:value));
  }
  return values;
}
export function tripBudget(route:RouteRecord,search:Search) {
  const params = budgetParams(search);
  return {...route,
    parking_eur:Number(params.get("parking") ?? route.parking_eur),
    fuel_l_per_100:Number(params.get("consumption") ?? route.fuel_l_per_100),
    fuel_eur_per_l:Number(params.get("fuel") ?? route.fuel_eur_per_l),
    tolls_eur:Number(params.get("tolls") ?? route.tolls_eur)+(crossChannel(route)?Number(params.get("ferry")):0),
    train_minutes:Number(params.get("rail") ?? route.train_minutes),
    train_eur_pp:route.train_eur_pp > 0 ? Number(params.get("train") ?? route.train_eur_pp) : 0,
  };
}

export const crossChannel=(route:RouteRecord)=>(route.from.country==="UK")!==(route.to.country==="UK");
export function crossingStatus(route:RouteRecord | undefined, params:URLSearchParams) {
  const crosses = !!route && crossChannel(route);
  const fareMissing = crosses && !params.has("ferry");
  const timeMissing = crosses && !params.has("delay");
  const incomplete = fareMissing || timeMissing;
  const pending = (mode:string) => incomplete && (mode==="car" || mode==="ev");
  const missing = fareMissing && timeMissing ? "le prix de la traversée et le temps à prévoir"
    : fareMissing ? "le prix de la traversée" : timeMissing ? "le temps d’attente et de traversée" : "";
  return {crosses, fareMissing, timeMissing, incomplete, pending, missing};
}
export function travelTiming(route:RouteRecord | undefined,params:URLSearchParams) {
  const factor=params.has("return") ? 2 : 1;
  const back=route && factor===2 ? railSource({...route,from:route.to,to:route.from}) : undefined;
  const outward=route && railSource(route);
  const checkinDelta=back && outward ? back.checkin-outward.checkin : 0;
  const trainDelta=back && outward && !params.has("rail") ? back.minutes-outward.minutes : 0;
  const access=Number(params.get("access") ?? 20);
  const exit=Number(params.get("exit") ?? 20);
  const delay=route && crossChannel(route) ? Number(params.get("delay")) : 0;
  const door=(m:{mode:string;minutes_door:number})=>m.minutes_door*factor+
    (m.mode==="train" ? trainDelta+checkinDelta+(access+exit-40)*factor : m.mode==="car"||m.mode==="ev" ? delay*factor : 0);
  return {door,trainDelta,checkinDelta,delay,back,access,exit};
}


// The UI multiplies each per-leg quote by the number of legs. Keep fractional
// cents until the end so a stay costing 15.01 € is counted exactly once.
export function journeyQuotes(route: RouteRecord, params: URLSearchParams, people: number) {
  const legs=params.has("return") ? 2 : 1;
  const outbound=route.train_eur_pp;
  const inbound=legs===2 ? Number(params.get("backFare") ?? outbound) : 0;
  // Estimate energy and wear per leg to the nearest euro. Preserve the
  // actual cents entered for parking, tolls, tickets and the crossing.
  const modes=compareRoute(route,people).modes.map(m=>{
    const electric=m.mode==="ev";
    const road=m.mode==="car" || electric;
    const energy=route.km/100*(electric?route.ev_kwh_per_100*route.ev_eur_per_kwh:route.fuel_l_per_100*route.fuel_eur_per_l);
    const cash=m.mode==="train" ? (Math.round(outbound*100)+Math.round(inbound*100))*people/(100*legs)
      : road ? Math.round(energy)+route.tolls_eur+route.parking_eur/legs : m.cash_eur;
    const wear=road?Math.round(route.km*(electric?0.05:route.wear_eur_per_km)):0;
    return {...m,cash_eur:cash,true_eur:cash+wear,per_person_cash:cash/people};
  });
  const metric=(m:typeof modes[number])=>params.has("wear")?m.true_eur:m.cash_eur;
  const best=[...modes].sort((a,b)=>metric(a)-metric(b))[0].mode;
  return {modes,best,outbound,inbound};
}

// Assign the remaining cents once, so the amounts always add up to the total.
export function splitRoadCost(total:number, people:number) {
  const cents = Math.round(total*100);
  const base = Math.floor(cents/people);
  const rest = cents%people;
  return [{count:people-rest,amount:base/100}, {count:rest,amount:(base+1)/100}].filter(p=>p.count>0);
}
