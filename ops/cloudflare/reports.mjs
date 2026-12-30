// No free text, photographs, addresses or contact information are accepted.
function supportedEntry(site,engine,entity,variant) {
  if(typeof entity!=="string"||typeof variant!=="string"||entity.length>180||variant.length>160)return false;
  if(site==="fixcode")return ["maintenance","component","electrical","seal","other","inspection"].includes(variant)&&
    (engine.ALL_ERRORS.some(p=>p.id===entity)||engine.ALL_SYMPTOMS.some(p=>p.id===entity));
  const [device,block,extra]=entity.split("/");
  const [port,cable,neighbours,overflow]=variant.split(":");
  const source=engine.getCharger(block);
  const taken=neighbours?neighbours.split(","):[];
  return site==="chargematch"&&extra===undefined&&overflow===undefined&&neighbours!==undefined&&
    engine.getDevice(device)?.connector==="USB-C"&&!!source&&
    source.ports.some(p=>p.id===port&&!/^a/i.test(port))&&
    new Set([port,...taken]).size===1+taken.length&&taken.every(id=>source.ports.some(p=>p.id===id))&&
    taken.slice().sort().join(",")===neighbours&&engine.CABLES.some(c=>c.slug===cable);
}
async function fieldReports(request,env,site,engine) {
  const reply=(value,status=200)=>Response.json(value,{status,headers:{"Cache-Control":"no-store","X-Robots-Tag":"noindex"}});
  if(!env.DATA)return reply({error:"offline"},503);
  const url=new URL(request.url);
  const now=Date.now();
  const cutoff=now-365*86400000;
  if(request.method==="GET"){
    const entity=url.searchParams.get("entity"),variant=url.searchParams.get("variant");
    if(!supportedEntry(site,engine,entity,variant))return reply({error:"entry"},400);
    const rows=await env.DATA.prepare("SELECT amount FROM field_reports WHERE site=? AND entity=? AND variant=? AND created>=? ORDER BY created DESC LIMIT 200").bind(site,entity,variant,cutoff).all();
    const values=rows.results.map(r=>r.amount).sort((a,b)=>a-b);
    const n=values.length;
    return reply(n<3?{count:n}:{count:n,median:(values[Math.floor((n-1)/2)]+values[Math.floor(n/2)])/2});
  }
  if(!["POST","DELETE"].includes(request.method))return reply({error:"method"},405);
  if(request.headers.get("origin")!==url.origin||request.headers.get("content-type")?.split(";")[0]!=="application/json")return reply({error:"origin"},403);
  if(!env.FIELD_RATE||!(await env.FIELD_RATE.limit({key:request.headers.get("cf-connecting-ip")||"unknown"})).success)return reply({error:"rate"},429);
  if(!request.body||Number(request.headers.get("content-length"))>1300)return reply({error:"size"},413);
  const reader=request.body.getReader();
  let length=0,raw="";
  const decode=new TextDecoder();
  while(true){
    const {value,done}=await reader.read();
    if(done)break;
    length+=value.byteLength;
    if(length>1300){await reader.cancel();return reply({error:"size"},413);}
    raw+=decode.decode(value,{stream:true});
  }
  let body;
  try{body=JSON.parse(raw+decode.decode());}catch{return reply({error:"json"},400);}
  if(!body||typeof body.receipt!=="string"||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(body.receipt))return reply({error:"receipt"},400);
  const receipt=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(body.receipt))),x=>x.toString(16).padStart(2,"0")).join("");
  if(request.method==="DELETE"){
    await env.DATA.prepare("DELETE FROM field_reports WHERE site=? AND receipt=?").bind(site,receipt).run();
    return reply({deleted:true});
  }
  const {entity,variant,month,amount}=body;
  if(body.consent!==true||Object.keys(body).some(k=>!["entity","variant","month","amount","receipt","consent"].includes(k))||
    !supportedEntry(site,engine,entity,variant)||!Number.isSafeInteger(amount)||amount<1||amount>(site==="fixcode"?500000:24000)||
    typeof month!=="string"||!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)||
    month<new Date(cutoff).toISOString().slice(0,7)||month>new Date(now).toISOString().slice(0,7))return reply({error:"values"},400);
  await env.DATA.prepare("INSERT INTO field_reports(receipt,site,entity,variant,amount,event_month,created) VALUES(?,?,?,?,?,?,?) ON CONFLICT(receipt) DO UPDATE SET amount=excluded.amount,event_month=excluded.event_month,created=excluded.created WHERE field_reports.site=excluded.site AND field_reports.entity=excluded.entity AND field_reports.variant=excluded.variant").bind(receipt,site,entity,variant,amount,month,now).run();
  return reply({recorded:true});
}
