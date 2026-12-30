// Run against the locally built Worker. Uses a synthetic test image. No external API calls.
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from "node:module";
const sharp=createRequire(import.meta.url)("sharp");
const {default:worker,FittingQuota}=await import(pathToFileURL(resolve(process.argv[2],"wearthere.mjs")));
const pixels=await sharp({create:{width:320,height:480,channels:3,background:"#daafa1"}}).jpeg().toBuffer();
const origin="https://wearthere.example";
const photo=new Blob([pixels],{type:"image/jpeg"});
function request({consent=true,source=origin,garments="shirt,jeans,knit,wool-coat,boots",portrait=photo,ref="wool-coat",fit="170,94,76,102"}={}){
  const body=new FormData();
  if(fit)body.set("fit",fit);
  body.set("person",portrait,"exemple-original.jpg");
  body.set("pieces",garments);
  body.append(ref,photo,"ref-original.jpg");
  return new Request(origin+"/api/wearthere/try-on",{body,method:"POST",headers:{origin:source,...(consent?{"X-WearThere-Consent":"adult-fit-v2"}:{})}});
}
const db=new Map();
const quota=new FittingQuota({storage:{transaction:handler=>handler({get:k=>db.get(k),put:(k,v)=>db.set(k,v)})}});
let calls=0;
const env={
 FIT_RATE:{limit:async()=>({success:true})},
 FIT_QUOTA:{idFromName:s=>s,get:()=>quota},
 AI:{run:async(model,{multipart})=>{
  calls++;
  assert.equal(model,"@cf/black-forest-labs/flux-2-klein-4b");
  const parts=await new Response(multipart.body,{headers:{"Content-Type":multipart.contentType}}).formData();
  assert.deepEqual([...parts.keys()],["input_image_0","input_image_1","prompt","width","height"]);
  assert.equal(parts.get("input_image_0").name,"image-0.jpg");
  assert.equal(parts.get("input_image_1").name,"image-1.jpg");
  assert.match(parts.get("prompt"),/image 1 as the clothing reference for the long dark navy wool coat/);
  assert.match(parts.get("prompt"),/stature 170, chest circumference 94, waist circumference 76, hip circumference 102/);
  return {image:pixels.toString("base64")};
 }}
};
for(const [params,status] of [
 [{fit:""},400],[{fit:"170,94,76,102;extra"},400],[{fit:"17,94,76,102"},400],[{consent:false},403],[{source:"https://other.example"},403],[{ref:"dress"},400],
 [{garments:"shirt,jeans,wool-coat,external-prompt"},400],
 [{portrait:new Blob([pixels],{type:"image/png"})},400],
 [{portrait:new Blob([new Uint8Array(1160000)],{type:"image/jpeg"})},413]
]){
  const r=await worker.fetch(request(params),env);
  assert.equal(r.status,status);
  assert.match(r.headers.get("cache-control"),/no-store/);
}
assert.equal((await worker.fetch(request(),{})).status,503);
assert.equal((await worker.fetch(request(),{...env,FIT_RATE:{limit:async()=>({success:false})}})).status,429);
assert.equal(calls,0);
for(let i=0;i<16;i++){
 const r=await worker.fetch(request(),env);
 assert.equal(r.status,200);
 assert.equal(r.headers.get('content-type'),"image/jpeg");
 assert.match(r.headers.get("cache-control"),/no-store/);
 assert.deepEqual(Buffer.from(await r.arrayBuffer()),pixels);
}
const denied=await worker.fetch(request(),env);
assert.equal(denied.status,429);
assert.equal((await denied.json()).code,"daily");
assert.equal(calls,16);
assert.deepEqual([...db.keys()],["usage"]);
assert.deepEqual(Object.keys(db.get("usage")),["day","count"]);
db.set("usage",{day:"2025-01-01",count:16});
assert.equal((await worker.fetch(request(),env)).status,200);
console.log("WearThere · envoi, consentement, format, quota, remise à zéro et absence de cache vérifiés.");
