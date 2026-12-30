// Node 24, no network or writes to Cloudflare. Run after building the five Workers.
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {randomUUID} from "node:crypto";
import assert from "node:assert/strict";

export function memory(){
  const local=new DatabaseSync(":memory:");
  local.exec(readFileSync(new URL("./observations.sql",import.meta.url),"utf8"));
  return {prepare(sql){
    return {bind(...args){
      const statement=local.prepare(sql);
      return {all:()=>({results:statement.all(...args)}),first:()=>statement.get(...args),run:()=>statement.run(...args)};
    }};
  },batch:async list=>list.map(x=>x.run())};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const env={DATA:memory(),FIELD_RATE:{limit:async()=>({success:true})}};
  for(const [site,entity,variant] of [["fixcode","fix:samsung:washer:4c","maintenance"],["chargematch","iphone-16/apple-20w","c1:apple-usbc-60w:"]]){
    const {default:worker}=await import(pathToFileURL(resolve(process.argv[2],site+".mjs")));
    const origin="https://"+site+".test";
    const route=origin+"/api/observations";
    const post=(body,method="POST",host=origin)=>worker.fetch(new Request(route,{method,headers:{origin:host,"content-type":"application/json"},body:JSON.stringify(body)}),env);
    const list=async()=>await (await worker.fetch(new Request(route+"?"+new URLSearchParams({entity,variant})),env)).json();
    const row={entity,variant,amount:900,month:new Date().toISOString().slice(0,7),consent:true,receipt:randomUUID()};
    assert.equal((await post({...row,consent:false})).status,400);
    assert.equal((await post({...row,amount:-20})).status,400);
    assert.equal((await post({...row,variant:"junk"})).status,400);
    assert.equal((await post({...row,extra:"private"})).status,400);
    assert.equal((await post(row,"POST","https://unrelated.test")).status,403);
    assert.equal((await post(row)).status,200);
    await post(row);
    assert.deepEqual(await list(),{count:1});
    await post({...row,amount:1700,receipt:randomUUID()});
    assert.deepEqual(await list(),{count:2});
    await post({...row,amount:1200,receipt:randomUUID()});
    assert.deepEqual(await list(),{count:3,median:1200});
    await post({receipt:row.receipt},"DELETE");
    assert.deepEqual(await list(),{count:2});
    console.log(site,"consentement, champs, origine, médiane, retrait OK");
  }
}
