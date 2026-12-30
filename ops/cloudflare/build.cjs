// Bundle only public pages and their public calculation endpoints.
// Run from the workspace root with a prepared runtime directory.
const fs=require('node:fs'),path=require('node:path');
const {babelTransform}=require(path.dirname(require.resolve("playwright"))+"/lib/transform/babelBundle.js");
const sharp=require('sharp');
const read=p=>fs.readFileSync(p,'utf8');
const out=path.resolve(process.argv[2]), paths=JSON.parse(read('tsconfig.packages.json')).compilerOptions.paths;
const {ENGINE_ROUTES,contract}=JSON.parse(read(path.join(out,'routes.json')));
const base='apps/web/src/app/', pubs='apps/web/public/';
const source=f=>read(path.join(__dirname,f));
const brands={fixcode:'FixCode',wearthere:'WearThere',autospec:'AutoSpec',chargematch:'ChargeMatch',tripcost:'TripCost'};
const signatures={
  fixcode:'vanne interventions waterdetail appliance fix-tools steps fixcode',autospec:'models atelierparts atelier peugeot autospec',
  wearthere:'tailoring textiles silhouettes weekends escales city cloth wearthere rome-cafe rome-soir tag clothes extras garde-plus garde-robe',
  chargematch:'bench charge chargematch ports',tripcost:'escapades horizons tripcost corridor'
};
function resolve(p,from){
  if(p.endsWith('.css'))return 'style';
  if(p==='@penta/platform-api')return p;
  if(paths[p])p=paths[p][0].slice(2);
  else if(p.startsWith('@/')) p='apps/web/src/'+p.slice(2);
  else if(p.startsWith('.'))p=path.normalize(path.join(path.dirname(from),p));
  else return p;
  return [p+'.ts',p+'.tsx',p+'/index.ts',p+'/index.tsx',p].find(x=>fs.existsSync(x)&&fs.statSync(x).isFile())||p;
}
function bundle(files,site) {
  const mods=new Map();
  function add(p){
    if(mods.has(p)||!p.endsWith('.ts')&&!p.endsWith('.tsx'))return;
    mods.set(p,'');
    let body=read(p);
    if(p.endsWith('/lead-form.tsx')||p.endsWith('/feedback.tsx')){
      body=body.replace(/await fetch\("\/api\/v1\/(leads|observations)",/,'await saveRequest("$1",')
      .replace("Votre demande est enregistrée localement.","Brouillon enregistré dans ce navigateur uniquement. Aucun message envoyé.")
      .replace("J’accepte l’enregistrement local de ma demande. Aucun partenaire ne la recevra.","Sauvegarder ce brouillon sur cet appareil. Aucun envoi en ligne.")
      .replace("Enregistrer la demande","Enregistrer un brouillon")
      .replace("Merci. Votre remarque a été enregistrée comme signalement utilisateur.","Remarque sauvegardée sur cet appareil uniquement.")
      .replace("Enregistrer ma remarque","Enregistrer sur cet appareil");
    }
    if(p.endsWith('/real-map.tsx'))body=body.replace('import("maplibre-gl");','import("https://cdn.jsdelivr.net/npm/maplibre-gl@6.10.0/dist/maplibre-gl.mjs");');
    const code=babelTransform(body,path.resolve(p),false,[],[]).code.split('//# sourceMappingURL=')[0];
    mods.set(p,code.replace(/require\("([^"]+)"\)/g,(_,id)=>{const a=resolve(id,p);add(a);return 'require('+JSON.stringify(a)+')'}));
  }
  files.forEach(add);
  const src=[...mods].map(([name,code])=>JSON.stringify(name)+':function(require,module,exports){\n'+code+'\n}').join(',\n');
  const unknown=[...new Set([...src.matchAll(/require\("([^"]+)"\)/g)].map(x=>x[1]).filter(x=>!mods.has(x)&&!['style','@penta/platform-api','next/link','next/image','next/dynamic','next/server','react','react/jsx-runtime','next/navigation'].includes(x)))];
  if(unknown.length) throw Error(unknown.join(', '));
  return '{'+src+'}';
}
async function build(site){
  const dir=path.join(out,site);
  const put=(f,b)=>{const target=path.join(dir,f);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,b)};
  const pages=fs.readdirSync(base,{recursive:true}).filter(f=>f.startsWith(site+'/')&&/(page|layout|not-found)\.tsx$/.test(f)).sort((a,b)=>a.includes('[')-b.includes('[')).map(f=>base+f);
  for(const name of ['privacy','terms','cookies','embed/[site]'])pages.push(base+name+'/page.tsx');
  pages.push('apps/web/src/components/cookie-consent.tsx');
  if(site==='tripcost')pages.push(base+'tripcost/components/real-map.tsx');
  const api=ENGINE_ROUTES[site].path.replace('/v1/','/');
  const page=source('client.mjs').replace('__ROUTES__',()=>JSON.stringify(ENGINE_ROUTES)).replace('__FACTORIES__',()=>bundle(pages,site));
  put('app.js',page);
  put('app.css',[source('base.css'),read(base+'globals.css').replace('@import "tailwindcss";',''),...['components/edition/edition.css','components/edition/inside.css','components/edition/motion-guide.css', 'app/'+site+'/home.css','app/'+site+'/inside.css',...(site==='wearthere'?['app/wearthere/fitting.css']:[])].map(f=>read('apps/web/src/'+f))].join('\n'));
  const shell='<!doctype html><html lang="fr" data-brand="'+brands[site]+'" data-site="'+site+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><!-- search metadata --><link rel="stylesheet" href="/app.css"><link rel="modulepreload" href="/react.js"></head><body><div id="app"><noscript>Activez JavaScript pour utiliser '+brands[site]+'.</noscript></div><script type="module" src="/app.js"></script></body></html>';
  const paths=pages.filter(p=>p.endsWith('/page.tsx')&&!p.includes('[')).map(p=>'/'+p.slice(base.length,-9));
  const fitting=site==='wearthere';
  const fitModule=fitting?source('fitting.mjs')+'\n':'';
  const records=site==="fixcode"||site==="chargematch";
  const trip=site==="tripcost";
  const extra=records?source("reports.mjs"):trip?source("prices.mjs"):"";
  const handler=records?'if(path==="/api/observations")return fieldReports(request,env,site,load("apps/"+site+"/src/index.ts"));':
    trip?'if(path==="/api/prices")return priceLookup(request,env);':"";
  const worker=extra+"\n"+fitModule+source('worker.mjs').replace("/* records */",handler).replace("/* cron */",trip?",async scheduled(_,env){await updateStations(env)}":"").replace('/* fitting endpoint */',fitting?"if(path==='/api/wearthere/try-on')return tryOutfit(request,env);":"").replace('__STATIC_PAGES__',()=>JSON.stringify([...paths,'/embed/'+site])).replace('__SITE__',site).replace('__PUBLIC__',api).replace('__CONTRACT__',()=>JSON.stringify(contract)).replace('__SHELL__',()=>JSON.stringify(shell)).replace('__API__',()=>bundle([base+site+'/search.ts',base+'api/'+api.split('/api/')[1]+'/route.ts',base+'widgets/v1/[site]/route.ts',...(fitting?[base+'wearthere/fitting-looks.ts']:[])],site));
  fs.writeFileSync(path.join(out,site+'.mjs'),worker);
  for(const name of ['react.js','react-license.txt'])put(name,read(path.join(out,name)));
  const clips = site==='fixcode' ? [site, 'fixcode-inlet'] : [site];
  for (const name of clips) {
    for (const ext of ['mp4','webp']) {
      const clip='media/guides/'+name+'.'+ext;
      put(clip,fs.readFileSync(pubs+clip));
    }
  }
  const photoDir=pubs+'photos/'+site+'/';
  for(const name of fs.readdirSync(photoDir))if(name.endsWith('.webp'))put('photos/'+site+'/'+name,fs.readFileSync(photoDir+name));
  for(const name of fs.readdirSync(pubs+'signatures')){
    if(name.endsWith('.txt')||name.endsWith('.woff2')||name===site+'-logo.webp'||signatures[site].split(' ').includes(name.split('.')[0]))put('signatures/'+name,fs.readFileSync(pubs+'signatures/'+name));
  }
  if(site==='tripcost')for(const name of ['maplibre-gl-worker.mjs','maplibre-gl-shared.mjs'])put(name,fs.readFileSync(pubs+name));
  if(site==='wearthere'||site==='autospec'){
    const sub='media/'+site+'/';
    for(const f of fs.readdirSync(pubs+sub)){
      if(!page.includes('/'+sub+f))continue;
      if(!/\.(webp|jpg|png)$/.test(f))continue;
      const img=sharp(pubs+sub+f).rotate().resize({width:1152,withoutEnlargement:true});
      put(sub+f,await (f.endsWith('.jpg')?img.jpeg({quality:79,mozjpeg:true}):f.endsWith('.png')?img.png({palette:true}):img.webp({quality:77})).toBuffer());
    }
  }
  console.log(site,page.length,worker.length);
}
(async()=>{for(const s of process.argv.length>3?process.argv.slice(3):Object.keys(brands))await build(s)})().catch(err=>{console.error(err);process.exitCode=1});
