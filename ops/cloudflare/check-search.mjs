// Run from the repository root with its package resolution and TS loader.
import {ALL_ERRORS,ALL_SYMPTOMS,BRANDS} from "@penta/fixcode";
import {VEHICLES,vehicleUrl} from "@penta/autospec";
import {DEVICES,CHARGERS} from "@penta/chargematch";
import {ROUTES} from "@penta/tripcost";
import {DESTINATIONS,MONTHS,destinationSurfaces} from "@penta/wearthere";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {writeFileSync} from "node:fs";
import assert from "node:assert/strict";

const inventory={
  fixcode:["diagnose",...BRANDS.map(b=>b.slug),...ALL_ERRORS.flatMap(e=>[e.brand_slug+"/"+e.appliance_slug,e.brand_slug+"/"+e.appliance_slug+"/"+e.code_slug]),
    ...ALL_SYMPTOMS.filter(s=>s.brand_slug).map(s=>s.brand_slug+"/"+s.appliance_slug+"/"+s.symptom_slug)],
  autospec:["garage",...VEHICLES.flatMap(v=>["","battery","maintenance","tyres","oil","problems"].map(t=>vehicleUrl(v,t||undefined).slice("/autospec/".length)))],
  wearthere:["trip",...DESTINATIONS.flatMap(d=>[d.slug,...[...MONTHS,...destinationSurfaces(d).map(s=>s.slug)].flatMap(p=>["packing","what-to-wear"].map(page=>[d.slug,p,page].join("/")))])],
  chargematch:["kit",...[...DEVICES.map(d=>d.slug),"mac-mini-m4"].flatMap(id=>[id,...CHARGERS.map(c=>id+"/with/"+c.slug)])],
  tripcost:ROUTES.flatMap(r=>["","/driving-cost"].map(end=>r.from.slug+"/to/"+r.to.slug+end)),
};
const base=resolve(process.argv[2]);
const rows=[["Site","Chemin","Titre","Description"]];
const duplicate=[];
for(const [site,items] of Object.entries(inventory)){
  const {default:worker}=await import(pathToFileURL(resolve(base,site+".mjs")));
  const urls=new Set(["",...items,"api","business","contact-sales","data","developers","docs","widgets"].map(p=>"/"+site+(p?"/"+p:"")));
  for(const other of ["/privacy","/terms","/cookies","/embed/"+site])urls.add(other);
  const titles=new Map();
  const descriptions=new Set();
  for(const path of urls){
    const res=await worker.fetch(new Request("https://example.test"+path+"?note=SECRET-20"),{});
    assert.equal(res.status,200,path);
    assert.equal(res.headers.get("x-robots-tag"),"noindex, nofollow");
    const html=await res.text();
    const title=html.match(/<title>([^<]+)<\/title>/)?.[1];
    const desc=html.match(/<meta name="description" content="([^"]+)"/)?.[1];
    assert.ok(title&&desc&&!/undefined|SECRET-20|introuvable|\[object|\bNaN\b/i.test(title+" "+desc),path);
    assert.equal((html.match(/<title>/g)||[]).length,1);
    assert.ok(html.includes('property="og:title" content="'+title+'"'),path);
    if(titles.has(title))duplicate.push([title,path,titles.get(title)]);
    titles.set(title,path);
    assert.ok(!descriptions.has(desc),"Description réutilisée sur "+path);
    descriptions.add(desc);
    rows.push([site,path,title,desc]);
  }
  const bad=await worker.fetch(new Request("https://example.test/"+site+"/inconnu-__test"),{});
  assert.equal(bad.status,404);
  console.log(site,urls.size,"pages,",titles.size,"titres");
}
if(process.argv[3])writeFileSync(process.argv[3],"\uFEFF"+rows.map(row=>row.map(v=>'"'+v.replaceAll('"','""')+'"').join(";")).join("\r\n"));
if(duplicate.length)console.log(duplicate.slice(0,6));
assert.equal(duplicate.length,0);
console.log(rows.length-1,"pages contrôlées");
