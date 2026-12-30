// Local only. Deliberately use synthetic fixtures instead of contacting the feeds.
import {memory} from "./check-reports.mjs";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import assert from "node:assert/strict";

const {default:worker}=await import(pathToFileURL(resolve(process.argv[2],"tripcost.mjs")));
const env={DATA:memory()};
const requests=[];
const original=globalThis.fetch;
const current=Date.now();
const hour=3600000;
const day=24*hour;
const url="https://tripcost.test/api/prices?";
const lookup=params=>worker.fetch(new Request(url+params),env);
let offline=false;
globalThis.fetch=async input=>{
  const u=new URL(input);
  requests.push(u);
  if(offline)return new Response("",{status:503});
  if(u.hostname==="data.sncf.com"){
    if(!u.pathname.endsWith("/records"))return Response.json({metas:{default:{description:"02/01/2027",modified:new Date(current).toISOString(),license:"ODbL"}}});
    return Response.json({results:[{transporteur:"Test",gare_origine:"PARIS",gare_destination:"LYON",prix_minimum:11,prix_maximum:70}]});
  }
  assert.equal(u.hostname,"data.economie.gouv.fr");
  assert.match(u.searchParams.get("where"),/10km/);
  const recent=new Date(current-hour).toISOString();
  return Response.json({results:[
    {id:1,e10_prix:1.75,e10_maj:recent,gazole_prix:1.8,gazole_maj:recent},
    {id:2,e10_prix:1.50,e10_maj:new Date(current-8*day).toISOString()},
    {id:3,e10_prix:1.60,e10_maj:recent,e10_rupture_debut:recent},
    {id:4,e10_prix:1.70,e10_maj:recent}
  ]});
};
try{
  assert.equal((await lookup("city=inconnue")).status,400);
  assert.equal((await lookup("city=paris&to=constructor")).status,400);
  assert.equal(requests.length,0);
  const first=await (await lookup("city=paris&to=lyon")).json();
  assert.deepEqual(first.fuel.items.map(r=>r.id),["4","1","1"]);
  assert.equal(first.rail.items.rows[0].min,11);
  assert.equal(first.rail.items.effective,"02/01/2027");
  assert.equal(requests.length,3);
  assert.equal((await lookup("city=paris&to=lyon")).status,200);
  assert.equal(requests.length,3);
  const {DATA}=env;
  const seed=age=>DATA.prepare("INSERT OR REPLACE INTO prices(name,hour,payload) VALUES(?,?,?)")
    .bind("fuel:tours",Math.floor((current-age)/hour),JSON.stringify({checked:current-age,items:first.fuel.items})).run();
  offline=true;
  seed(8*hour);
  assert.equal((await (await lookup("city=tours")).json()).fuel.archived,true);
  assert.equal((await lookup("city=nice")).status,503);
  DATA.prepare("DELETE FROM prices WHERE name=?").bind("fuel:tours").run();
  seed(9*day);
  assert.equal((await lookup("city=tours")).status,503);
  offline=false;
  DATA.prepare("INSERT INTO field_reports VALUES(?,?,?,?,?,?,?)").bind("test","fixcode","demo","other",1,"2022-01",current-366*day).run();
  await worker.scheduled({},env);
  assert.equal(DATA.prepare("SELECT COUNT(DISTINCT name) n FROM prices WHERE name LIKE ?").bind("fuel:%").first().n,15);
  assert.equal(DATA.prepare("SELECT COUNT(*) n FROM prices WHERE hour<?").bind((current-8*day)/hour).first().n,0);
  assert.equal(DATA.prepare("SELECT COUNT(*) n FROM field_reports").bind().first().n,0);
  console.log("TripCost · 15 villes, cache, dates, ruptures, indisponibilité, SNCF et purge vérifiés.");
}finally{
  globalThis.fetch=original;
}
