import {getReact,getDOM,getJSX} from './react.js';
const React=getReact(), h=React.createElement, site=document.documentElement.dataset.site;
const root=getDOM().createRoot(document.getElementById("app"));
const app="apps/web/src/app/", cache=new Map();
// Query-only updates (mileage, party size) must preserve component state.
function replaceQuery(url){
  const next=new URL(url,location.href);
  if(next.origin!==location.origin||next.pathname!==location.pathname)return location.replace(url);
  history.replaceState(null,'',next);
  window.dispatchEvent(new Event('penta:query'));
}
function onQuery(fn){
  window.addEventListener('penta:query',fn);
  window.addEventListener('popstate',fn);
  return ()=>{
    window.removeEventListener('penta:query',fn);
    window.removeEventListener('popstate',fn);
  };
}
const modules={
  react:React, 'react/jsx-runtime':getJSX(), style:{}, 'next/link':'a',
  'next/image':({fill,priority,unoptimized,style,...p})=>h('img',{...p,style:fill?{position:'absolute',inset:'0',width:'100%',height:'100%',...style}:style}),
  'next/dynamic':()=>props=>h(load(app+'tripcost/components/real-map.tsx').RealWorldMap,props),
  'next/navigation':{
    useSearchParams:()=>new URLSearchParams(React.useSyncExternalStore(onQuery,()=>location.search)),usePathname:()=>location.pathname,
    useRouter:()=>({push:url=>location.assign(url),replace:replaceQuery}),
    notFound:()=>{throw Error('notFound')}
  },
  '@penta/platform-api':{ENGINE_ROUTES:__ROUTES__}
};
const process={env:{NODE_ENV:"production"}};
const factories=__FACTORIES__;
function load(key){
  if(Object.hasOwn(modules,key))return modules[key];
  if(cache.has(key))return cache.get(key).exports;
  const mod={exports:{}};
  cache.set(key,mod);
  factories[key](load,mod,mod.exports);
  return mod.exports;
}
function route(){
  const path=location.pathname.split('/').filter(Boolean);
  for(const name of Object.keys(factories)){
    if(!name.startsWith(app)||!name.endsWith('/page.tsx'))continue;
    const pattern=name.slice(app.length,-9).split('/');
    if(pattern.length!==path.length)continue;
    const args={};
    if(pattern.every((value,i)=>{
      if(!value.startsWith('['))return value===path[i];
      try { args[value.slice(1,-1)]=decodeURIComponent(path[i]); } catch { return false; }
      return true;
    }))return {name,args};
  }
}
// Prelaunch. The visitor can save drafts on this device. No CRM or analytics.
function saveLocal(key,record){
  const list=JSON.parse(localStorage.getItem(key)||"[]");
  localStorage.setItem(key,JSON.stringify([...list.slice(-19),record]));
}
const Layout=load(app+site+'/layout.tsx').default;
async function render(){
  const here=route(), isProduct=location.pathname.startsWith('/'+site);
  let content;
  try {
    if(!here)throw Error('notFound');
    const page=load(here.name);
    const props={params:Promise.resolve(here.args),searchParams:Promise.resolve(Object.fromEntries(new URLSearchParams(location.search)))};
    content=page.default.constructor.name==='AsyncFunction'?await page.default(props):h(page.default,props);
    if(isProduct)content=h(Layout,null,content);
  }catch(error){
    if(error.message!=='notFound')throw error;
    content=h(Layout,null,h(load(app+site+'/not-found.tsx').default));
  }
  root.render(h(React.Fragment,null,content,h(load('apps/web/src/components/cookie-consent.tsx').CookieConsent)));
  const observer=new MutationObserver(()=>{
    const heading=document.querySelector('h1');
    if(!heading)return;
    if(location.hash){
      const target=document.getElementById(location.hash.slice(1));
      if(target?.tagName==='DETAILS')target.open=true;
      target?.scrollIntoView();
    }
    observer.disconnect();
  });
  observer.observe(document.getElementById("app"),{childList:true,subtree:true});
}
render().catch(error=>{
  console.error(error);
  document.getElementById("app").textContent="Cette page n’a pas pu être chargée. Rechargez-la pour réessayer.";
});
async function saveRequest(type,{body}){
  const values=JSON.parse(body);
  if(values.company || (type==='leads' && !values.consent))return {ok:false};
  saveLocal('penta.'+site+'.'+type,values);
  return {ok:true};
}
