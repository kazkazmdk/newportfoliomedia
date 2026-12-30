"use client";
import {Closet} from "./closet";
import { SaveCase } from "@/components/edition/saved";

import {useState,useRef,useEffect,useImperativeHandle,type Ref,type TouchEvent} from "react";
import {readLook} from "./kept-look";
import {Preview} from "./fit-preview";
import {SelfTimer} from "./fit-camera";
import {Points} from "./fit-points";
import {girths,inspect,tracks,validateSize,type Outline,type View} from "./fit-measures";
import {SaveNote} from "@/components/edition/save-note";
import {art,pieces} from "./piece-art";
import {outfitAt,moments} from "./fitting-looks";
import {fittingPhoto,tryPhoto} from "./fitting-photos";

type Props={
  control?:Ref<{show:(index:number)=>void}>; city:string; period:string; low:number; high:number; available:string[];
  start?:string; end?:string; rome?:boolean; savedLook?:unknown; savePath:string; onPack:(ids:string[])=>void; bagURL:string;
};
const name=(id:string)=>pieces[id][0];
const swaps=[["shirt","tee","linen"],["jeans","trousers","shorts","skirt"],["boots","sneakers","sandals"],["knit","hoodie"],["overshirt","raincoat","wool-coat"]];
const extras=["knit","hoodie","overshirt","raincoat","wool-coat","basket","sunhat","silk"];
const date=(v:string)=>new Date(v+"T12:00:00Z").toLocaleDateString("fr-FR",{day:"numeric",month:"long",timeZone:"UTC"});
const accepted="image/jpeg,image/png,image/webp,image/heic,image/heif";
function Camera(){
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
    <path d="M3 6h4l2-3h6l2 3h4q1 0 1 1v12q0 1-1 1H3q-1 0-1-1V7q0-1 1-1Z"/><circle cx="12" cy="13" r="4.3"/>
  </svg>;
}
export function TryLink({pick}:{pick?:()=>void}){
  return <a className="wt-try-link" href="#essayage" onClick={pick}><Camera/> Essayer sur moi</a>;
}
function PhotoView({blob,alt}:{blob:Blob;alt:string}){
  const el=useRef<HTMLImageElement>(null);
  useEffect(()=>{
    const url=URL.createObjectURL(blob);
    if(el.current)el.current.src=url;
    return ()=>URL.revokeObjectURL(url);
  },[blob]);
  // Browser-owned object URLs, never a remote image optimizer.
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={el} alt={alt}/>;
}
type Plan=Record<string,{moment:number;items:string[]}>;
export function Fitting({control,city,period,low,high,available,start,end,rome,onPack,bagURL,savedLook,savePath}:Props) {
  const prior=readLook(savedLook,start,end);
  const [camera,setCamera]=useState<"face"|"side"|null>(null);
  const [volume,setVolume]=useState(false);
  const [stage,setStage]=useState(prior?2:0);
  const [front,setFront]=useState<View|null>(null);
  const [profile,setProfile]=useState<View|null>(null);
  const [side,setSide]=useState(false);
  const [height,setHeight]=useState("");
  const [manual,setManual]=useState<string[]>([]);
  const [confirmed,confirm]=useState(false);
  const person=front?.photo;
  const active=side&&stage!==2?profile:front;
  const validHeight=Number.isInteger(+height)&&+height>=90&&+height<=250;
  const estimates=girths(front?.outline??null,profile?.outline??null,+height);
  const measures=tracks.map((_,i)=>manual[i]??String(estimates?.[i]??""));
  const size=validateSize([+height,...measures.map(Number)]);
  const heading=useRef<HTMLElement>(null);
  function go(step:number){
    setVolume(false);setStage(step);setSide(false);allow(false);inform("");slide(100);
    requestAnimationFrame(()=>heading.current?.scrollIntoView({block:"start"}));
  }
  function invalidate(){
    confirm(false);allow(false);setResults({});slide(100);inform("");
  }
  function adjust(outline:Outline){
    if(!active)return;
    const set=side?setProfile:setFront;
    set({...active,outline});
    invalidate();
  }
  function reset(){
    setVolume(false);setCamera(null);setFront(null);setProfile(null);setSide(false);setHeight("");setManual([]);confirm(false);setStage(0);
    assign({});setResults({});slide(100);
  }
  const [day,setDay]=useState(prior?.day??start??"");
  const [moment,choose]=useState(prior?.moment??0);
  const [plan,save]=useState<Plan>({});
  const [variations,customize]=useState<Record<string,string[]>>(prior?{[prior.day+"-"+prior.moment]:prior.items}:{});
  const [refs,assign]=useState<Record<string,Blob>>({});
  const [results,setResults]=useState<Record<string,Blob>>({});
  const [compare,slide]=useState(100);
  const [consent,allow]=useState(false);
  const [owned,own]=useState<string[]>([]);
  const [busy,wait]=useState<"photo"|"try"|null>(null);
  const [notice,inform]=useState("");
  const mirror=useRef<HTMLDivElement>(null);
  const operation=useRef<AbortController|null>(null);
  const swipe=useRef<[number,number] | null>(null);
  const {items:base,temp}=outfitAt(low,high,moment,available,rome);
  const slot=day+"-"+moment;
  const items=variations[slot]??base;
  const key=items.join(",");
  const result=results[key];
  const canRotate=stage===2&&confirmed&&size&&front?.outline&&profile?.outline;
  const in3D=volume&&!!canRotate;
  const references=items.filter(id=>refs[id]);
  const missing=items.filter(id=>!owned.includes(id));
  const saved=plan[day]?.moment===moment && plan[day].items.join(",")===key;
  const days=Object.keys(plan).sort();
  const shopping=Array.from(new Set(days.flatMap(d=>plan[d].items))).filter(id=>!owned.includes(id));
  function swap(id:string,next:string){
    changeItems(items.map(item=>item===id?next:item));
  }
  function changeItems(next:string[]){
    if(operation.current)return;
    customize(prev=>({...prev,[slot]:next}));
    allow(false);inform("");slide(100);
  }

  function stop(){
    operation.current?.abort();
    operation.current=null;
    wait(null); allow(false); inform("");
  }
  function clear(){
    stop();reset();
  }
  useEffect(()=>{
    // Clear in-memory previews even when the browser saves this page in history.
    const hide=()=>{operation.current?.abort();operation.current=null;wait(null);allow(false);inform("");reset();};
    window.addEventListener("pagehide",hide);
    return ()=>{operation.current?.abort();window.removeEventListener("pagehide",hide);};
  },[]);
  function show(next:number){
    if(operation.current)return;
    choose(next);slide(100);allow(false);inform("");
    if(in3D&&window.matchMedia("(max-width: 820px)").matches)
      mirror.current?.scrollIntoView({block:"start"});
  }
  useImperativeHandle(control,()=>({show}));
  function switchLook(e:TouchEvent){
    const point=e.changedTouches[0];
    const origin=swipe.current;
    swipe.current=null;
    if(!origin || !point || busy)return;
    const dx=point.clientX-origin[0];
    if(Math.abs(dx)>46 && Math.abs(dx)>1.5*Math.abs(point.clientY-origin[1]))show((moment+(dx<0?1:3))%4);
  }
  function updateRef(id:string,blob?:Blob){
    const next={...refs};
    if(blob)next[id]=blob;
    else delete next[id];
    assign(next);
    setResults(old=>Object.fromEntries(Object.entries(old).filter(([k])=>!k.split(",").includes(id))));
    allow(false);slide(100);inform("");
  }
  function wearPiece(id:string,blob?:Blob){
    if(operation.current)return false;
    const group=swaps.find(row=>row.includes(id))??[id];
    const separate=swaps[0].includes(id)||swaps[1].includes(id);
    let next=items.slice();
    if(id==="dress")next=["dress",...next.filter(k=>![...swaps[0],...swaps[1],"dress"].includes(k))];
    else{
      if(separate&&next.includes("dress"))next=["tee","jeans",...next.filter(k=>k!=="dress")];
      if(next.some(k=>group.includes(k)))next=next.map(k=>group.includes(k)?id:k);
      else next.push(id);
    }
    if(next.length>(next.includes("dress")?6:7)||next.filter(k=>k===id?!!blob:!!refs[k]).length>3)return false;
    updateRef(id,blob);
    own(list=>Array.from(new Set([...list,id])));
    changeItems(next);
    return true;
  }
  function load(input:HTMLInputElement,id?:string){
    const file=input.files?.[0];
    input.value="";
    if(file)void processPhoto(file,id);
  }
  async function processPhoto(file:File,id?:string){
    if(operation.current)return;
    const op=new AbortController();
    operation.current=op;
    inform("");wait("photo");allow(false);
    try{
      const isBody=!id||id==="side";
      const {blob,inset,detail}=await fittingPhoto(file,isBody);
      if(op.signal.aborted)return;
      if(isBody){
        const fromSide=id==="side";
        if(fromSide&&person&&person.size===blob.size){
          const [a,b]=await Promise.all([person.arrayBuffer(),blob.arrayBuffer()]);
          const bytes=new Uint8Array(b);
          if(new Uint8Array(a).every((v,i)=>bytes[i]===v))throw Error("Vous avez choisi deux fois la même photo. Tournez-vous de profil et reprenez la seconde vue.");
        }
        const outline=await inspect(blob,fromSide,inset);
        if(op.signal.aborted)return;
        const view={photo:blob,detail,inset,outline,initial:outline};
        invalidate();
        setManual([]);
        if(fromSide){
          setProfile(view);
          if(validHeight)go(1);
        }else{
          // A replacement may be a different person. Do not mix the two scans.
          if(front){setProfile(null);setHeight("");}
          setFront(view);setStage(0);
        }
        setSide(fromSide);
      }else if(id){
        updateRef(id,blob);
        own(list=>Array.from(new Set([...list,id])));
      }
    }catch(error){if(!op.signal.aborted)inform(error instanceof Error?error.message:"Photo illisible.");}
    finally{if(operation.current===op){operation.current=null;wait(null);}}
  }
  async function generate(){
    if(!confirmed || !size || !person || !consent || operation.current || references.length>3)return;
    const op=new AbortController();
    operation.current=op;
    setVolume(false);inform("");wait("try");allow(false);
    const timer=setTimeout(()=>op.abort(),65000);
    mirror.current?.scrollIntoView({block:"center"});
    try{
      const blob=await tryPhoto(person,items,refs,size,op.signal);
      if(!op.signal.aborted){setResults(old=>({...old,[key]:blob}));slide(100);}
    }catch(error){
      if(operation.current===op)inform(op.signal.aborted?"Le délai est dépassé. Vous pouvez réessayer.":error instanceof TypeError?"Connexion interrompue. Vérifiez le réseau avant de réessayer.":error instanceof Error?error.message:"Essayage indisponible.");
    }finally{
      clearTimeout(timer);
      if(operation.current===op){operation.current=null;wait(null);}
    }
  }
  function remember(){
    onPack(items);
    save(prev=>({...prev,[day]:{moment,items}}));
  }
  function actions(profileShot:boolean){
    const uploaded=profileShot?profile:front;
    const upload=(input:HTMLInputElement)=>load(input,profileShot?"side":undefined);
    return <><div className="wt-photo-actions">
      <label><Camera/>{uploaded?"Reprendre":"Prendre une photo"}<input type="file" capture="user" aria-label={profileShot?"Photographier mon profil":"Prendre une photo"} disabled={!!busy} accept={accepted} onChange={e=>upload(e.currentTarget)}/></label>
      <label>{uploaded?"Remplacer":"Importer"}<input type="file" aria-label={profileShot?"Importer mon profil":"Importer ma photo"} disabled={!!busy} accept={accepted} onChange={e=>upload(e.currentTarget)}/></label>
    </div>
      <button className="wt-timer ed-text" type="button" disabled={!!busy} onClick={()=>setCamera(profileShot?"side":"face")}>
        Retardateur de 10 s · {profileShot?"profil":"face"}
      </button></>;
  }
  const stature=<label className="wt-stature">Votre stature
    <span><input aria-label="Stature en cm" type="number" inputMode="numeric" min="90" max="250" step="1" placeholder="—" autoComplete="off" value={height} onChange={e=>{
      setHeight(e.target.value);invalidate();
    }}/> cm</span>
  </label>;
  const noPhoto=!front&&!profile&&!Object.keys(refs).length;
  return <section className="wt-fitting" id="essayage" ref={heading} aria-labelledby="wt-fit-title">
    {camera&&<SelfTimer profile={camera==="side"} done={file=>{setCamera(null);if(file)void processPhoto(file,camera==="side"?"side":undefined);}}/>}
    <header>
      <p>{city} · {period}</p><h2 id="wt-fit-title">{stage===0?"Votre essayage":stage===1?"Vos mensurations":in3D?"Votre tenue en 3D":result?"La tenue sur vous":"À vous de choisir"}</h2>
      <div className="wt-steps" role="group" aria-label="Étapes de l’essayage">
        {["Photos","Mesures","Tenue"].map((label,i)=><button type="button" key={label} disabled={!!busy||(i===1&&!front)} aria-current={i===stage?"step":undefined} onClick={()=>go(i)}>
          <span>0{i+1}</span> {label}</button>)}
      </div>
    </header>
    <div className="wt-mirror" data-nosnippet="" ref={mirror}>
      {canRotate&&<div className="wt-switch" role="group" aria-label="Vue de la tenue">
        <button type="button" disabled={!!busy} aria-pressed={!in3D} onClick={()=>setVolume(false)}>{result?"Essayage photo":"Ma photo"}</button>
        <button type="button" disabled={!!busy} aria-pressed={in3D} onClick={()=>{setVolume(true);allow(false);inform("");}}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M12 2 2.5 7v10l9.5 5 9.5-5V7L12 2Zm0 10 9.5-5M12 12 2.5 7M12 12v10"/></svg>
          Voir en 3D
        </button>
      </div>}
      {in3D&&front&&profile&&size?<Preview front={front} profile={profile} size={size} items={items} photos={refs}/>:<>
      {stage===1 && profile && <div className="wt-angles"><button type="button" aria-pressed={!side} onClick={()=>setSide(false)}>De face</button><button type="button" aria-pressed={side} onClick={()=>setSide(true)}>De profil</button></div>}
      {!active?<div className="wt-empty">
        <div className="wt-corners" aria-hidden="true"><Camera/></div>
        <p>Votre photo<br/>en pied</p>
        <small>De la tête aux pieds</small>
      </div>:<div className="wt-frame" key={stage===2?key:side?"profile":"face"} aria-busy={!!busy}
        onTouchStart={e=>{
          swipe.current=stage===2&&e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null;
        }} onTouchEnd={switchLook}>
        <PhotoView blob={active.photo} alt={stage!==2&&side?"Votre photo de profil":"Votre photo avant essayage"}/>
        {stage===1&&active.outline&&<Points outline={active.outline} values={measures} change={adjust}/>}
        {stage===2&&result&&<div className="wt-render" style={{clipPath:"inset(0 "+(100-compare)+"% 0 0)"}}>
          <PhotoView blob={result} alt={"Simulation IA · "+moments[moment]}/>
        </div>}
        {stage===2&&result&&compare>0&&compare<100&&<i style={{left:compare+"%"}}/>}
        {stage!==1&&<span className="wt-badge">{stage===2&&result?compare===0?"Original":"Simulation IA":side?"Profil":"De face"}</span>}
        {busy==="try"&&<div className="wt-working" role="status">Essayage en cours…</div>}
      </div>}
      {stage===2 && result && <div className="wt-compare"><span>Original</span><input aria-label="Comparer avant et après l’essayage" type="range" min="0" max="100" value={compare} onChange={e=>slide(+e.target.value)}/><span>Essayage</span></div>}
      {stage===1&&active?.outline&&<p>Déplacez les points blancs jusqu’aux bords du buste, en excluant les bras. Les points foncés règlent la hauteur des lignes.
        {active.initial&&<button type="button" className="ed-text" onClick={()=>adjust(active.initial!)}>Rétablir les repères</button>}</p>}
      {stage===2&&result&&<button type="button" className="wt-save" onClick={()=>{
        const url=URL.createObjectURL(result);
        const link=document.createElement("a");link.href=url;link.download="WearThere-"+moments[moment]+"."+result.type.split("/")[1];
        link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
      }}>Enregistrer l’image ↓</button>}
      </>}
      {stage===2&&confirmed&&!canRotate&&<button type="button" className="ed-text" disabled={!!busy} onClick={()=>go(0)}>{profile?"Vérifier mes deux photos pour la 3D":"Ajouter une photo de profil pour la 3D"}</button>}
      {notice && <p className="wt-alert" role="alert">{notice}</p>}
      {!noPhoto && <button type="button" className="ed-text" onClick={clear}>Effacer mes photos</button>}
    </div>
    <div className="wt-fitting-controls" data-nosnippet="">
      {stage===0?<div className="wt-capture">
        <h3>Deux photos, trois mesures</h3>
        <p>Indiquez votre taille sans chaussures. Avec une photo de face et une de profil, vous pourrez vérifier vos trois tours et voir la tenue en 3D sur votre silhouette.</p>
        {stature}
        {height&&!validHeight&&<p role="alert">Entrez votre stature en centimètres entiers, entre 90 et 250.</p>}
        <div className="wt-shot">
          <button type="button" onClick={()=>setSide(false)} disabled={!front}>A · De face {front&&"✓"}</button>
          <p>Seul, en vêtements près du corps, les bras légèrement écartés. Gardez la tête et les pieds dans le cadre, devant un mur uni. Dégagez le visage et le cou.</p>
          {actions(false)}
          {front&&!front.outline&&<p role="status">Contour incertain. Reprenez la photo en pied, ou saisissez les mesures à la main.</p>}
        </div>
        {front&&<div className="wt-shot">
          <button type="button" onClick={()=>setSide(true)} disabled={!profile}>B · De profil {profile&&"✓"}</button>
          <p>Tournez tout le corps d’un quart de tour, bras vers l’avant. Gardez le téléphone droit, à hauteur de taille, et la tête dans le même axe que les pieds.</p>
          {actions(true)}
          {profile&&<button type="button" className="ed-text" disabled={!!busy} onClick={()=>{setProfile(null);setSide(false);setManual([]);invalidate();}}>Retirer le profil</button>}
        </div>}
        {front&&<button type="button" className="ed-action" disabled={!validHeight||!!busy} onClick={()=>go(1)}>{profile?"Vérifier mes mesures":"Saisir mes tours au mètre ruban"} →</button>}
        {front&&!validHeight&&<p>Renseignez votre stature pour continuer.</p>}
        <p className="wt-local" role="status">{busy==="photo"?"Lecture sur votre appareil…":"Les photos restent sur cet appareil jusqu’à votre accord. La vue de profil ne quitte jamais cette page."}</p>
        <button type="button" disabled={!!busy} className="ed-text" onClick={()=>go(2)}>Composer une tenue sans photo →</button>
      </div>:stage===1?<div className="wt-check">
        <h3>{estimates?"Vérifiez les trois tours":"Mesures au mètre ruban"}</h3>
        <p>{estimates?"Chaque tour est estimé à partir de la largeur de face et de l’épaisseur de profil. Ajustez les repères sur les deux vues ou remplacez les valeurs par vos mesures.":
        !profile?"Une vue de face ne donne pas l’épaisseur du corps. Ajoutez le profil ou saisissez vos trois tours.":!validHeight?"Indiquez votre stature pour calculer les tours.":"Contour incertain. Reprenez la photo sur fond uni ou renseignez vos tours à la main."}</p>
        {(!profile||!front?.outline||!profile.outline)&&<button type="button" className="ed-text" onClick={()=>go(0)}>{profile?"Reprendre les photos":"Ajouter le profil"}</button>}
        {stature}
        <div className="wt-values">{tracks.map((label,i)=><label key={label}>
          <b>{i+1}</b><span>{label}<small>{manual[i]!==undefined?"Saisie manuelle":estimates?.[i]?"Estimation":"À renseigner"}</small></span>
          <span><input type="number" inputMode="numeric" autoComplete="off" min="30" max="300" step="1" aria-label={"Tour de "+label.toLowerCase()+" en cm"} placeholder="—" value={measures[i]} onChange={e=>{
            const next=manual.slice();next[i]=e.target.value;setManual(next);invalidate();
          }}/> cm</span>
        </label>)}</div>
        {manual.some(m=>m!==undefined)&&<button type="button" className="ed-text" onClick={()=>{setManual([]);invalidate();}}>{estimates?"Revenir aux estimations":"Vider les trois tours"}</button>}
        <p>Placez le ruban à l’horizontale, sans serrer, au plus fort de la poitrine, au creux de la taille et au plus large des hanches.</p>
        {measures.some(x=>x!==""&&(!Number.isInteger(+x)||+x<30||+x>300))&&<p role="alert">Utilisez des centimètres entiers entre 30 et 300 pour les tours.</p>}
        <button className="ed-action" disabled={!size||!front} type="button" onClick={()=>{confirm(true);go(2);}}>Valider mes mesures →</button>
        <p className="wt-local">La posture et les vêtements peuvent fausser les estimations. Vérifiez-les au mètre ruban avant de choisir une taille.</p>
      </div>:<>
      {in3D&&<p className="wt-fit-local">Aperçu calculé sur cet appareil, sans envoi de photos.</p>}
      {confirmed&&size?<button type="button" disabled={!!busy} className="wt-recap" onClick={()=>go(1)}>
        <span>Poitrine <b>{size.chest} cm</b></span><span>Taille <b>{size.waist} cm</b></span><span>Hanches <b>{size.hips} cm</b></span><u>Modifier</u>
      </button>:<button type="button" disabled={!!busy} className="ed-text wt-start" onClick={()=>go(front?1:0)}>{front?"Valider mes mensurations pour essayer":"Ajouter mes photos pour essayer"} →</button>}
      <div role="group" aria-label="Moment de la journée" className="wt-moments">
        {moments.map((label,i)=><button type="button" disabled={!!busy} key={label} aria-pressed={i===moment} onClick={()=>show(i)}>{label}</button>)}
      </div>
      <h3>{moment===2?"À l’abri de la pluie":moment===3?"Pour le dîner":temp<8?"Bien au chaud":temp>=26?"Une tenue légère":"Entre deux températures"}</h3>
      <p>{moment===2?"Une veste à capuche à enfiler par-dessus la tenue.":(moment===1?"Maximum habituel":"Minimum habituel")+" de "+temp+" °C. "+(temp<15?"Gardez une maille sous la main.":temp>=26?"Privilégiez une coupe ample.":"Pensez aux changements de température.")}</p>
      <div className="wt-rail">{items.map(id=><span key={id}>
        {refs[id]?<PhotoView blob={refs[id]} alt={name(id)}/>:art(id)}
      </span>)}</div>
      <p className="wt-summary">{items.map(name).join(" · ")}</p>
      <Closet items={items} busy={!!busy} photos={refs} apply={wearPiece}/>
      <details className="wt-closet wt-wardrobe">
        <summary>Changer les pièces <span>ou ajouter mes photos</span></summary>
        <div className="wt-kind">
          {["Haut et bas","Robe"].map((item,i)=><button type="button" key={item} disabled={!!busy}
            aria-pressed={items.includes("dress")===(i===1)}
            onClick={()=>{if(items.includes("dress")!==(i===1))changeItems([...(i?["dress"]:["tee","jeans"]),...items.filter(id=>!["shirt","linen","tee","trousers","skirt","jeans","shorts","dress"].includes(id))]);}}>{item}</button>)}
        </div>
        <p>Choisissez vos pièces ou importez jusqu’à trois photos de vêtements à plat, sans personne. Cochez ce que vous avez déjà.</p>
        {items.map(id=>{
          const alternatives=swaps.find(group=>group.includes(id));
          return <div key={id} className="wt-garment">
          <div className="wt-pick"><input type="checkbox" aria-label={"Je possède déjà · "+name(id)} checked={owned.includes(id)} onChange={e=>{
            own(e.target.checked?[...owned,id]:owned.filter(x=>x!==id));
            if(!e.target.checked && refs[id])updateRef(id);
          }} disabled={!!busy}/>
          {alternatives?<select aria-label={"Remplacer · "+name(id)} disabled={!!busy} value={id} onChange={e=>swap(id,e.target.value)}>
            {alternatives.map(k=><option key={k} value={k}>{name(k)}</option>)}
          </select>:name(id)}</div>
          {extras.includes(id)&&<button type="button" className="wt-minus" aria-label={"Enlever · "+name(id)} disabled={!!busy} onClick={()=>changeItems(items.filter(i=>i!==id))}>×</button>}
          {refs[id]?<button type="button" disabled={!!busy} className="ed-text" onClick={()=>updateRef(id)} aria-label={"Supprimer la photo · "+name(id)}>Retirer la photo</button>:
          <label className="wt-upload"><Camera/>Photo<input type="file" aria-label={"Photo · "+name(id)} accept={accepted} disabled={!!busy || references.length>=3} onChange={e=>load(e.currentTarget,id)}/></label>}
        </div>})}
        {items.length<(items.includes("dress")?6:7)&&<select className="wt-extra" aria-label="Ajouter une pièce" disabled={!!busy} value="" onChange={e=>{
          if(e.target.value)changeItems([...items,e.target.value]);
        }}><option value="">+ Ajouter une pièce</option>{extras.filter(id=>!items.includes(id)&&!swaps.some(row=>row.includes(id)&&row.some(x=>items.includes(x)))).map(id=><option key={id} value={id}>{name(id)}</option>)}</select>}
        <p aria-live="polite">{missing.length?"À trouver · "+missing.map(name).join(", "):"Vous avez toute la tenue."}</p>
      </details>
      <div className="wt-consent" aria-live="polite">
        {in3D?<><button type="button" className="ed-action wt-up" onClick={()=>mirror.current?.scrollIntoView({block:"start"})}>Voir ma tenue en 3D ↑</button><button type="button" className="ed-text" disabled={!!busy} onClick={()=>{setVolume(false);mirror.current?.scrollIntoView({block:"start"});}}>Revenir à l’essayage photo →</button></>:busy==="photo"?<p>Préparation sur votre appareil…</p>:busy==="try"?<button type="button" className="ed-text" onClick={stop}>Annuler l’attente</button>:result?
          <p>Déplacez le curseur pour comparer les photos. L’IA peut modifier les traits du visage, les proportions et les tissus.</p>:
          person&&confirmed&&size?<>
            {references.length>3?<p>Gardez trois photos de vêtements maximum pour cette tenue.</p>:<>
            <label><input type="checkbox" checked={consent} onChange={e=>allow(e.target.checked)}/><span>Je suis majeur et j’accepte l’envoi à Cloudflare Workers AI de ma photo de face, de ma stature et de mes trois tours validés{references.length?" ainsi que des photos de ces pièces · "+references.map(name).join(", "):""} pour cet essai.</span></label>
            <button type="button" className="ed-action" onClick={generate} disabled={!consent}>Essayer cette tenue sur moi</button>
            </>}
            <small>Votre profil reste sur l’appareil. Le rendu IA est indicatif et ne garantit ni la taille ni la coupe. <a className="ed-text" href="/privacy" target="_blank" rel="noopener noreferrer">Confidentialité</a></small>
          </>:<p>Pour voir cette tenue sur vous, ajoutez une photo de face et validez vos mensurations.</p>}
      </div>
      <div className="wt-add">
        {start && end && start!==end && <label>Pour le <input type="date" disabled={!!busy} min={start} max={end} value={day} onChange={e=>{
          const next=e.target.value;if(next>=start && next<=end){setDay(next);show(plan[next]?.moment??moment);}
        }}/></label>}
        <button type="button" className="wt-pack" onClick={remember}>{saved?"Remettre cette tenue dans la valise":"Ajouter à ma valise"}</button>
      </div>
      <SaveCase site="wearthere" label="Garder cette tenue"
        name={city+" · "+(day?date(day):period)+" · "+moments[moment]}
        detail={items.map(name).join(" · ")}
        url={savePath+"&look="+encodeURIComponent([moment,day,...items].join(","))+"#essayage"}/>
      {!!days.length && <div className="wt-plan" aria-live="polite">
        {days.map(d=><button type="button" key={d} disabled={!!busy} onClick={()=>{setDay(d);show(plan[d].moment);}}>
          {d?date(d):"Ma tenue"} · {moments[plan[d].moment]}</button>)}
        <p>Pièces ajoutées à la liste.{day?" Changer la tenue d’une date conserve les pièces déjà ajoutées.":""}</p>
        <SaveNote label="Télécharger mes tenues" title={"WearThere · "+city+" · "+period} lines={[
          ...days.map(d=>(d?date(d)+" · ":"")+moments[plan[d].moment]+" — "+plan[d].items.map(name).join(", ")),
          "",shopping.length?"À vérifier dans mon dressing":"Tout est dans mon dressing.",
          ...shopping.map(id=>"□ "+name(id))
        ]}/>
        <a className="ed-text" href={bagURL}>Vérifier ma valise</a>
      </div>}
      </>}
    </div>
  </section>;
}
