// Official open data only. Coordinates represent city centres, never a visitor's GPS.
const centres={
  paris:[2.352,48.857],lyon:[4.835,45.764],marseille:[5.37,43.296],rouen:[1.099,49.443],
  lille:[3.058,50.63],tours:[.688,47.394],dijon:[5.041,47.322],rennes:[-1.677,48.117],
  nantes:[-1.553,47.218],strasbourg:[7.752,48.573],grenoble:[5.724,45.189],montpellier:[3.877,43.611],
  nice:[7.262,43.71],toulouse:[1.444,43.605],bordeaux:[-.58,44.837]
};
const stationFeed="https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/prix-des-carburants-en-france-flux-instantane-v2/records";
const railFeed="https://data.sncf.com/api/explore/v2.1/catalog/datasets/tarifs-tgv-inoui-ouigo";
const hourMs=3600000;
async function official(url){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),11500);
  try{
    const res=await fetch(url,{headers:{Accept:"application/json","User-Agent":"TripCost/1.0 (+https://tripcost.aetheriapro.workers.dev/tripcost/data)"},signal:controller.signal,redirect:"manual"});
    if(!res.ok)throw Error("http-"+res.status);
    return await res.json();
  }finally{clearTimeout(timer);}
}
async function petrol(city){
  const [lon,lat]=centres[city];
  const options=new URLSearchParams({select:"id,cp,ville,adresse,e10_prix,e10_maj,gazole_prix,gazole_maj,e10_rupture_debut,gazole_rupture_debut",
    where:"within_distance(geom,geom'POINT("+lon+" "+lat+")',10km)",order_by:"e10_maj DESC",limit:"100"});
  const data=await official(stationFeed+"?"+options);
  const items=[];
  for(const s of data.results){
    for(const kind of ["e10","gazole"]){
      const price=s[kind+"_prix"],date=s[kind+"_maj"];
      const age=Date.now()-Date.parse(date);
      if(!s[kind+"_rupture_debut"]&&typeof price==="number"&&price>0&&price<10&&age>=-hourMs&&age<=168*hourMs){
        items.push({kind,id:String(s.id),address:[s.adresse,s.cp,s.ville].filter(Boolean).join(" · "),price,date});
      }
    }
  }
  if(!items.length)throw Error("old");
  return items.sort((a,b)=>a.price-b.price).filter((row,i,list)=>list.slice(0,i).filter(x=>x.kind===row.kind).length<5);
}
async function railPrices(from,to){
  const station=city=>city==="lille"?"LILLE":city.toUpperCase();
  const options=new URLSearchParams({where:'gare_origine like "'+station(from)+'%" AND gare_destination like "'+station(to)+'%" AND classe="2" AND profil_tarifaire="Tarif Normal"',limit:"40"});
  const [source,data]=await Promise.all([official(railFeed),official(railFeed+"/records?"+options)]);
  const meta=source.metas.default;
  const effective=meta.description?.match(/\b\d{2}\/\d{2}\/\d{4}\b/)?.[0]??"";
  if(!meta.license?.includes("ODbL"))throw Error("terms");
  return {effective,updated:meta.modified,rows:data.results.filter(x=>x.gare_origine&&x.gare_destination&&x.prix_minimum>0&&x.prix_maximum>=x.prix_minimum)
    .map(x=>({from:x.gare_origine,to:x.gare_destination,brand:x.transporteur,min:x.prix_minimum,max:x.prix_maximum})).slice(0,8)};
}
function capture(db,name,items){
  return db.prepare("INSERT OR REPLACE INTO prices(name,hour,payload) VALUES(?,?,?)")
    .bind(name,Math.floor(Date.now()/hourMs),JSON.stringify({checked:Date.now(),items}));
}
async function priceSnapshot(db,name,getter,ttl,issues){
  const prev=await db.prepare("SELECT payload FROM prices WHERE name=? ORDER BY hour DESC LIMIT 1").bind(name).first();
  const data=prev?JSON.parse(prev.payload):null;
  if(data&&Date.now()-data.checked<ttl*hourMs)return data;
  try{
    const items=await getter();
    await capture(db,name,items).run();
    return {checked:Date.now(),items};
  }catch(error){
    const code=/^(http-\d{3}|old|terms)$/.test(error.message)?error.message:error.name;
    issues[name.split(':')[0]]=code;
    return data&&Date.now()-data.checked<24*hourMs?{...data,archived:true}:null;
  }
}
async function priceLookup(request,env){
  const params=new URL(request.url).searchParams;
  const city=params.get("city"),to=params.get("to");
  const reply=(v,status=200)=>Response.json(v,{status,headers:{"X-Robots-Tag":"noindex","Cache-Control":"no-store"}});
  if(request.method!=="GET"||!Object.hasOwn(centres,city)||to&&!Object.hasOwn(centres,to))return reply({error:"query"},400);
  if(!env.DATA)return reply({error:"offline"},503);
  const issues={};
  const [fuel,rail]=await Promise.all([
    priceSnapshot(env.DATA,"fuel:"+city,()=>petrol(city),4,issues),
    to&&to!==city?priceSnapshot(env.DATA,"rail:"+city+":"+to,()=>railPrices(city,to),24,issues):null
  ]);
  if(!fuel&&!rail)return reply({error:"unavailable",issues},503);
  return reply({city,fuel,rail,issues});
}
async function updateStations(env){
  const at=Math.floor(Date.now()/hourMs);
  const batch=[
    env.DATA.prepare("DELETE FROM prices WHERE hour<?").bind(at-24*8),
    env.DATA.prepare("DELETE FROM field_reports WHERE created<?").bind(Date.now()-365*86400000)
  ];
  const names=Object.keys(centres);
  for(let i=0;i<names.length;i+=4){
    const jobs=await Promise.allSettled(names.slice(i,i+4).map(async city=>capture(env.DATA,"fuel:"+city,await petrol(city))));
    for(const job of jobs)if(job.status==="fulfilled")batch.push(job.value);
  }
  await env.DATA.batch(batch);
  if(batch.length===2)throw Error("No fuel observations");
}
