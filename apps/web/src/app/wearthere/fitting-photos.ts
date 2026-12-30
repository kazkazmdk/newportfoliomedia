import type {Size} from "./fit-measures";
// Normalize orientation and strip EXIF locally. Keep the higher-resolution copy local for 3D only.
export async function fittingPhoto(file:File,person:boolean) {
  if(file.size>15*1024*1024)throw Error("La photo dépasse 15 Mo. Choisissez une image plus légère.");
  if(!file.size || !/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type))throw Error("Choisissez une photo JPEG, PNG ou WebP.");
  const url=URL.createObjectURL(file);
  const image=new Image();
  try {
    image.src=url;
    try{await image.decode();}catch{throw Error("Photo illisible sur cet appareil. Essayez un fichier JPEG.");}
    const {naturalWidth:w,naturalHeight:h}=image;
    if(Math.min(w,h)<120 || Math.max(w/h,h/w)>4)throw Error("Photo trop petite ou trop étroite. Essayez un autre cadrage.");
    const canvas=document.createElement("canvas");
    const scale=Math.min(480/w,480/h);
    canvas.width=person?320:Math.round(w*scale);
    canvas.height=person?480:Math.round(h*scale);
    const context=canvas.getContext("2d");
    if(!context)throw Error("Le navigateur ne peut pas préparer la photo.");
    const fit=Math.min(canvas.width/w,canvas.height/h);
    context.fillStyle="#f5e1d7";
    context.fillRect(0,0,canvas.width,canvas.height);
    context.drawImage(image,(canvas.width-w*fit)/2,(canvas.height-h*fit)/2,w*fit,h*fit);
    const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/jpeg",.9));
    if(!blob || blob.size>280000)throw Error("Impossible de réduire cette image. Choisissez une autre photo.");
    let detail:Blob|undefined;
    if(person && h>480){
      canvas.width=640;canvas.height=960;
      context.fillStyle="#f5e1d7";context.fillRect(0,0,640,960);
      context.drawImage(image,320-w*fit,480-h*fit,w*fit*2,h*fit*2);
      detail=(await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/jpeg",.95)))??undefined;
    }
    return {blob,detail,inset:Math.max(0,Math.ceil((320-w*fit)/2))};
  }finally{URL.revokeObjectURL(url);}
}

export async function tryPhoto(person:Blob,ids:string[],photos:Record<string,Blob>,size:Size,signal:AbortSignal){
  const form=new FormData();
  form.set("person",person,"portrait.jpg");
  form.set("pieces",ids.join(","));
  form.set("fit",[size.height,size.chest,size.waist,size.hips].join(","));
  for(const id of ids)if(photos[id])form.set(id,photos[id],id+".jpg");
  const response=await fetch("/api/wearthere/try-on",{
    method:"POST",headers:{"X-WearThere-Consent":"adult-fit-v2"},body:form,
    cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer",redirect:"error",signal,
  });
  if(!response.ok){
    const reason=await response.json().catch(()=>({}));
    if(reason.code==="daily")throw Error("Les 16 essais du site ont été utilisés aujourd’hui. La valise reste disponible sans essayage.");
    if(response.status===429)throw Error("Trop d’essais rapprochés. Attendez une minute avant de réessayer.");
    if(response.status===400 || response.status===413)throw Error("Vérifiez les mensurations et les photos de cette tenue.");
    throw Error("L’essayage est indisponible. Réessayez plus tard ou ajoutez la tenue sans photo.");
  }
  const blob=await response.blob();
  if(!/^image\/(jpeg|png|webp)$/.test(blob.type))throw Error("Aucun rendu reçu. Vous pouvez préparer la valise sans photo.");
  const url=URL.createObjectURL(blob);
  try{
    const img=new Image();
    img.src=url;
    await img.decode();
    return blob;
  }finally{URL.revokeObjectURL(url);}
}
