"use client";
import {useEffect,useRef,useState} from "react";

type Props={profile:boolean;done:(file?:File)=>void};

// Only mounted after an explicit camera action. The video never leaves the page.
export function SelfTimer({profile,done}:Props){
  const dialog=useRef<HTMLDialogElement>(null);
  const lens=useRef<HTMLVideoElement>(null);
  const [ready,setReady]=useState(false);
  const [error,setError]=useState(false);
  const [count,setCount]=useState(0);
  const end=useRef(done);
  useEffect(()=>{end.current=done;},[done]);
  useEffect(()=>{
    const box=dialog.current!,video=lens.current!;
    box.showModal();
    let closed=false;
    const dismiss=()=>{if(document.hidden)end.current();};
    document.addEventListener("visibilitychange",dismiss);
    let stream:MediaStream|undefined;
    const release=()=>stream?.getTracks().forEach(track=>track.stop());
    async function open(){
      try{
        stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:{ideal:1280},height:{ideal:960}},audio:false});
        if(closed){release();return;}
        video.srcObject=stream;
        await video.play();
        if(!closed)setReady(true);
      }catch{release();if(!closed)setError(true);}
    }
    void open();
    return ()=>{
      closed=true;release();video.srcObject=null;box.close();
      document.removeEventListener("visibilitychange",dismiss);
    };
  },[]);
  useEffect(()=>{
    if(!count)return;
    let cancelled=false;
    const tick=setTimeout(()=>{
      if(count>1){setCount(count-1);return;}
      const video=lens.current!;
      const w=video.videoWidth,h=video.videoHeight;
      const frame=document.createElement("canvas");
      frame.width=640;frame.height=960;
      const ctx=frame.getContext("2d");
      if(!ctx||!w||!h){setCount(0);setError(true);return;}
      const crop=Math.min(w/2,h/3);
      ctx.drawImage(video,(w-2*crop)/2,(h-3*crop)/2,2*crop,3*crop,0,0,640,960);
      frame.toBlob(blob=>{
        if(cancelled)return;
        if(!blob){setCount(0);setError(true);return;}
        end.current(new File([blob],"capture.jpg",{type:"image/jpeg"}));
      },"image/jpeg",.96);
    },1000);
    return ()=>{clearTimeout(tick);cancelled=true;};
  },[count]);
  return <dialog className="wt-camera" aria-labelledby="camera-title" ref={dialog} onCancel={()=>done()}>
    <h3 id="camera-title">{profile?"De profil":"De face"}</h3>
    {error?<p role="alert">Caméra indisponible. Autorisez la caméra sur cet appareil ou importez une photo.</p>:<>
      <p>{profile?"Tournez-vous de côté, bras vers l’avant.":"Restez de face, bras légèrement écartés."} Gardez la tête et les pieds dans le cadre.</p>
      <div className="wt-lens">
        <video playsInline muted autoPlay ref={lens}/>
        <span role="status">{count||(!ready?"Ouverture…":"")}</span>
      </div>
      <button type="button" className="ed-action" disabled={!ready} onClick={()=>setCount(count?0:10)}>{count?"Arrêter le décompte":"Déclencher dans 10 s"}</button>
    </>}
    <button type="button" className="ed-text" onClick={()=>done()}>Fermer la caméra</button>
  </dialog>;
}
