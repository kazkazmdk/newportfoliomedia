const site='__SITE__';
const route='__PUBLIC__';
const apiHandlers=__API__;
const cache=new Map();
function load(id){
  if(id==="next/server")return {NextResponse:Response};
  if(cache.has(id))return cache.get(id).exports;
  const mod={exports:{}};
  cache.set(id,mod);
  apiHandlers[id](load,mod,mod.exports);
  return mod.exports;
}
function disabled(){return Response.json({error:"prelaunch_only"},{status:403})}
const sites=['fixcode','autospec','wearthere','chargematch','tripcost'];
const staticPages=new Set(__STATIC_PAGES__);
function publicRoute(path){
  if(staticPages.has(path))return true;
  const [,product,...parts]=path.split('/');
  if(product!==site||!parts.length||parts.some(part=>!part))return false;
  const engine=load('apps/'+site+'/src/index.ts');
  const [a,b,c,d,topic]=parts;
  const n=parts.length;
  switch(site){
    case 'fixcode':
      if(n===1)return engine.BRANDS.some(brand=>brand.slug===a);
      if(n===2)return engine.ALL_ERRORS.some(item=>item.brand_slug===a&&item.appliance_slug===b);
      return n===3 && !!(engine.getError(a,b,c)||engine.getSymptom(a,b,c));
    case 'autospec':
      return (n===4||n===5&&['oil','tyres','battery','maintenance','problems'].includes(topic))&&!!engine.getVehicle(a,b,c,d);
    case 'wearthere':
      return (n===1||n===3&&['packing','what-to-wear'].includes(c))&&engine.DESTINATIONS.some(dest=>dest.slug===a && (n===1 || !!engine.resolveWearPeriod(dest,b)));
    case 'chargematch':
      return (n===1||n===3&&b==='with')&&(a==='mac-mini-m4'||!!engine.getDevice(a))&&(n===1||!!engine.getCharger(c));
    case 'tripcost':
      return (n===3||n===4&&d==='driving-cost')&&b==='to'&&!!engine.getRoute(a,c);
    default:return false;
  }
}
// Some static asset providers return the entire clip even for a byte-range
// request. Give the player a seekable response on those providers as well.
async function guideClip(request,assets) {
  const res=await assets.fetch(request);
  const range=request.headers.get('Range');
  if (res.status!==200 || !range || request.method!=='GET' || request.headers.has('If-Range')) return res;
  const match=/^bytes=(\d*)-(\d*)$/i.exec(range);
  if(!match || !(match[1]||match[2])) return res;
  const data=await res.arrayBuffer(), size=data.byteLength;
  const start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]));
  const end=match[1]&&match[2]?Math.min(size-1,Number(match[2])):size-1;
  if(start>end) return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
  const headers=new Headers(res.headers);
  headers.set('Content-Type','video/mp4');
  headers.set('Accept-Ranges','bytes');
  headers.set('Content-Range','bytes '+start+'-'+end+'/'+size);
  headers.set('Content-Length',String(end-start+1));
  return new Response(data.slice(start,end+1),{status:206,headers});
}
async function respond(request,env){
  const url=new URL(request.url);
  const path=url.pathname;
  if(path==='/robots.txt')return new Response('User-agent: *\nDisallow: /\n');
  /* records */
  /* fitting endpoint */
  if(path==='/api/v1/contract')return Response.json(__CONTRACT__);
  if(path==='/api/v1/events')return new Response(null,{status:204});
  if(path===route&&request.method==='POST'){
    if(Number(request.headers.get("content-length"))>16384||!request.body)return new Response(null,{status:400});
    if(!request.headers.get("content-type")?.startsWith("application/json"))return new Response(null,{status:415});
    try{
      const headers=new Headers(request.headers);
      headers.set('x-forwarded-for',request.headers.get('CF-Connecting-IP')||'local');
      return await load('apps/web/src/app'+route+'/route.ts').POST(new Request(request,{headers}));
    }catch{return Response.json({error:"invalid_input"},{status:400});}
  }
  if(path.startsWith('/api/'))return disabled();
  if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405});
  if(path==='/widgets/v1/'+site+'.js'||path==='/widgets/'+site+'.js'){
    return load('apps/web/src/app/widgets/v1/[site]/route.ts').GET(request,{params:Promise.resolve({site})});
  }
  if(path==='/'){
    url.pathname='/'+site;
    return Response.redirect(url.href,302);
  }
  const other=path.split('/')[1];
  if(sites.includes(other)&&other!==site){
    if(url.hostname.endsWith('.workers.dev')){
      url.hostname=other+'.'+url.hostname.split('.').slice(1).join('.');
      return Response.redirect(url.href,302);
    }
    return new Response(null,{status:404});
  }
  if(path==='/favicon.ico')return new Response(null,{status:204});
  if(path==='/media/guides/'+site+'.mp4' || (site==='fixcode' && path==='/media/guides/fixcode-inlet.mp4')){
    return guideClip(request,env.ASSETS);
  }
  if(path.startsWith('/photos/')||path.startsWith('/media/')||path.startsWith('/signatures/')||['/app.js','/app.css','/react.js','/react-license.txt','/maplibre-gl-worker.mjs','/maplibre-gl-shared.mjs'].includes(path)){
    return env.ASSETS.fetch(request);
  }
  let publicPath=false;
  try {publicPath=publicRoute(decodeURI(path).replace(/\/+$/,''));} catch(error) {
    if(!(error instanceof URIError))throw error;
  }
  // Use only validated path segments. Private query parameters never enter
  // titles, descriptions or social previews, including on 404 responses.
  const key=publicPath?decodeURI(path).replace(/\/+$/,""):"";
  const {otherCopy}=load("apps/web/src/lib/search-copy.ts");
  const {title,description}=key==="/"+site || key.startsWith("/"+site+"/")
    ? load("apps/web/src/app/"+site+"/search.ts").searchCopy(key)
    : otherCopy(site,key);
  const escape=value=>value.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
  const meta=`<title>${escape(title)}</title><meta name="description" content="${escape(description)}"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}"><meta property="og:locale" content="fr_FR">`;
  const shell=__SHELL__.replace("<!-- search metadata -->",()=>meta);
  return new Response(shell,{status:publicPath?200:404,headers:{
    'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store',
    'X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff',
    'Referrer-Policy':'strict-origin-when-cross-origin',
    'Content-Security-Policy':"frame-ancestors 'self' http://127.0.0.1:* http://localhost:*"
  }});
}
export default {fetch:respond /* cron */};
