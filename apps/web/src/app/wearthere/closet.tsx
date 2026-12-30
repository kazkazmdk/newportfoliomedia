"use client";
import {useEffect,useRef,useState} from "react";
import {art,pieces} from "./piece-art";
import {isGarment} from "./fitting-looks";
import {fittingPhoto} from "./fitting-photos";
type Piece={id:string;type:string;name:string;image?:Blob;created:number};
async function storage(action:"list"|"add"|"remove"|"clear",data?:Piece){
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{
    const req=indexedDB.open("wearthere.dressing.v1",1);
    req.onupgradeneeded=()=>req.result.createObjectStore("garments",{keyPath:"id"});
    req.onsuccess=()=>resolve(req.result);
    req.onerror=req.onblocked=()=>reject(Error("indexeddb"));
  });
  try{
    return await new Promise<Piece[]>((resolve,reject)=>{
      const tx=db.transaction("garments",action==="list"?"readonly":"readwrite");
      const store=tx.objectStore("garments");
      if(action==="add"&&data)store.add(data);
      if(action==="remove"&&data)store.delete(data.id);
      if(action==="clear")store.clear();
      const request=store.getAll();
      tx.oncomplete=()=>resolve((request.result as Piece[]).filter(row=>row&&isGarment(row.type)&&typeof row.name==="string"&&
        (!row.image||row.image instanceof Blob&&row.image.type==="image/jpeg"&&row.image.size<=280000)).sort((a,b)=>b.created-a.created));
      tx.onerror=tx.onabort=()=>reject(Error("transaction"));
    });
  }finally{db.close();}
}
function Swatch({item}:{item:Piece}){
  const ref=useRef<HTMLImageElement>(null);
  useEffect(()=>{
    if(!item.image||!ref.current)return;
    const url=URL.createObjectURL(item.image);ref.current.src=url;
    return ()=>URL.revokeObjectURL(url);
  },[item.image]);
  if(!item.image)return art(item.type);
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={ref} alt={item.name}/>;
}
export function Closet({items,photos,busy,apply}:{items:string[];photos:Record<string,Blob>;busy:boolean;apply:(type:string,blob?:Blob)=>boolean}){
  const [inventory,update]=useState<Piece[]>([]);
  const [name,change]=useState("");
  const [category,choose]=useState(items[0]??"tee");
  const [image,photo]=useState<Blob>();
  const [notice,inform]=useState("");
  const [pending,wait]=useState(false);
  const [confirmation,ask]=useState(false);
  const [loaded,ready]=useState(false);
  const failure="Le dressing ne peut pas accéder au stockage du navigateur. Les tenues restent disponibles.";
  async function manage(action:"list"|"add"|"remove"|"clear",value?:Piece){
    wait(true);inform("");
    try{
      const data=await storage(action,value);
      update(data);ready(true);ask(false);
      if(action==="add"){change("");photo(undefined);inform("Pièce gardée sur cet appareil.");}
      if(action==="remove"||action==="clear")inform("Suppression effectuée dans le dressing. Les pièces déjà essayées restent en mémoire jusqu’à la fermeture de cette page.");
    }catch{inform(failure);}
    finally{wait(false);}
  }
  async function pick(file?:File){
    if(!file)return;
    wait(true);inform("");photo(undefined);
    try{const result=await fittingPhoto(file,false);photo(result.blob);}
    catch{inform("Photo non prise en charge. Importez un vêtement à plat en JPEG, PNG ou WebP.");}
    finally{wait(false);}
  }
  const disabled=pending||busy;
  return <details className="wt-closet wt-local" data-nosnippet="" onToggle={event=>{if(event.currentTarget.open&&!loaded&&!pending)void manage("list");}}>
    <summary>Mon dressing {loaded?"· "+inventory.length:""}</summary>
    <p>Gardez vos propres vêtements pour vos prochains voyages. Les photos à plat restent dans ce navigateur. Évitez les images de personnes.</p>
    <div className="in-stack">
      <label>Catégorie du vêtement<select value={category} disabled={disabled} onChange={event=>{choose(event.target.value);photo(undefined);}}>
        {Object.keys(pieces).filter(isGarment).map(id=><option key={id} value={id}>{pieces[id][0]}</option>)}
      </select></label>
      <label>Nom dans mon dressing<input value={name} onChange={event=>change(event.target.value)} placeholder="Ex. mon pull bleu" maxLength={54}/></label>
      <label>Photo à plat, facultative<input type="file" key={category+String(!!image)} accept="image/jpeg,image/png,image/webp" disabled={disabled} onChange={e=>void pick(e.target.files?.[0])}/></label>
      {photos[category]&&!image&&<button type="button" className="ed-text" disabled={disabled} onClick={()=>photo(photos[category])}>Reprendre la photo de la tenue</button>}
      {image&&<div className="wt-local-preview"><Swatch item={{id:"preview",created:0,type:category,name,image}}/><button className="ed-text" type="button" onClick={()=>photo(undefined)}>Retirer l’image</button></div>}
      <button type="button" className="ed-action" disabled={!loaded||disabled||inventory.length>=80} onClick={()=>manage("add",{id:crypto.randomUUID(),created:Date.now(),type:category,name:name.trim()||pieces[category][0],image})}>Garder cette pièce dans mon dressing</button>
      {inventory.length>=80&&<small>80 pièces enregistrées. Retirez une pièce pour en ajouter une autre.</small>}
      <span role="status">{notice}</span>
      {inventory.map(item=><div key={item.id} className="wt-my-piece">
        <Swatch item={item}/>
        <div><b>{item.name}</b><small>{pieces[item.type]?.[0]} · {item.image?"Photo personnelle":"Illustration"}</small>
          <div className="in-actions"><button type="button" className="ed-text" disabled={disabled} onClick={()=>inform(apply(item.type,item.image)?"Tenue mise à jour · "+item.name:"Retirez d’abord une photo de vêtement ou un accessoire. Trois photos maximum par tenue.")}>Porter</button>
            <button type="button" className="ed-text" disabled={disabled} onClick={()=>manage("remove",item)}>Supprimer</button></div>
        </div></div>)}
      {inventory.length>0&&<div className="in-actions"><button type="button" disabled={disabled} className="ed-text" onClick={()=>confirmation?manage("clear"):ask(true)}>{confirmation?"Confirmer la suppression du dressing":"Vider mon dressing"}</button>
        {confirmation&&<button type="button" onClick={()=>ask(false)}>Annuler</button>}</div>}
      <small>Seules les images choisies pour la tenue sont proposées à l’essayage photo, après votre accord. La vue 3D fonctionne sur votre appareil.</small>
    </div>
  </details>;
}
