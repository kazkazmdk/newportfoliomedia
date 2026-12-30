import type {Guides} from "./dress-photo";

export type Point=[number,number];
export type Landmarks=[Point,Point,Point];
export type Portrait={
  source:"example"|"front"|"selfie"; photo:HTMLCanvasElement; pixels:Uint8ClampedArray;
  marks:Landmarks; initial:Landmarks;
};
export const frame=640;
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
function read(img:HTMLImageElement,x:number,y:number,width:number,marks:Landmarks,source:Portrait["source"]):Portrait{
  const photo=document.createElement("canvas");
  photo.width=photo.height=frame;
  const ctx=photo.getContext("2d",{willReadFrequently:true})!;
  ctx.fillStyle="#f2dacf";ctx.fillRect(0,0,frame,frame);
  ctx.drawImage(img,x,y,width,width,0,0,frame,frame);
  const pixels=ctx.getImageData(0,0,frame,frame).data;
  return {source,photo,pixels,marks,initial:marks};
}
export async function examplePortrait(){
  const photo=new Image();
  photo.src="/signatures/casting.webp";
  await photo.decode();
  return read(photo,0,0,800,[[222,311],[371,309],[300,580]],"example");
}

export function aligned(marks:Landmarks){
  const [[u,v],[x,y],[a,b]]=marks;
  const dx=x-u,dy=y-v,dist=Math.hypot(dx,dy);
  const height=((b-v)*dx-(a-u)*dy)/(dist*dist);
  return dx>34 && Math.abs(dy)<.65*dx && height>1 && height<2.65 && Math.abs(a-(u+x)*.5)<.95*dx;
}
// Find a pair of local dark contrasts in a constrained eye band. No identity
// matching, embeddings or camera stream. All three anchors remain editable.
function refine(face:Portrait,precise:boolean){
  const {pixels,marks}=face;
  const distance=marks[1][0]-marks[0][0];
  const luminance=(x:number,y:number)=>{
    const i=4*(Math.round(clamp(x,0,639))+frame*Math.round(clamp(y,0,639)));
    return .3*pixels[i]+.59*pixels[i+1]+.11*pixels[i+2];
  };
  const eyes:Point[]=[],span=distance*.1;
  for(const [u,v] of marks.slice(0,2)){
    let best=-Infinity,eye:Point=[u,v];
    const radius=distance*(precise?.24:.48);
    for(let x=u-radius;x<=u+radius;x+=2)for(let y=v-radius;y<=v+radius;y+=2){
      const contrast=luminance(x-span*1.6,y)+luminance(x+span*1.6,y)+luminance(x,y+span*1.7)
        -luminance(x,y)-luminance(x-span*.33,y)-luminance(x+span*.33,y);
      const score=contrast-100*((x-u)**2+(y-v)**2)/(radius*radius);
      if(score>best){best=score;eye=[Math.round(x),Math.round(y)];}
    }
    if(best<28)return face;
    eyes.push(eye);
  }
  const d=eyes[1][0]-eyes[0][0];
  if(d<distance*.69||d>distance*1.32||Math.abs(eyes[1][1]-eyes[0][1])>d*.27)return face;
  const chin:Point=[(eyes[0][0]+eyes[1][0])*.5,clamp((eyes[0][1]+eyes[1][1])*.5+d*1.73,0,628)];
  const next:Landmarks=[eyes[0],eyes[1],chin];
  return aligned(next)?{...face,marks:next,initial:next}:face;
}
export async function portraitFrom(file:File,guide?:Guides){
  if(file.size>15*1024*1024 || !file.size || !/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type))throw Error("Choisissez une photo de moins de 15 Mo.");
  const img=new Image(),url=URL.createObjectURL(file);
  try{
    img.src=url;
    try{await img.decode();}catch{throw Error("Essayez un portrait au format JPEG.");}
    const w=img.naturalWidth,h=img.naturalHeight;
    if(Math.min(w,h)<120)throw Error("Utilisez une photo plus grande.");
    if(guide){
      const scale=Math.min(320/w,480/h),height=guide.feet-guide.top;
      const center=guide.head||guide.mid[0];
      const size=height*.156/scale;
      const origin=(guide.top-((480-h*scale)/2))/scale;
      return refine(read(img,(center-(320-w*scale)/2)/scale-size*.5,origin-size*.05,size,
        [[247,302],[393,302],[320,561]],"front"),true);
    }
    const size=Math.max(w,h);
    return refine(read(img,(w-size)/2,(h-size)/2,size,[[254,283],[386,283],[320,510]],"selfie"),false);
  }finally{URL.revokeObjectURL(url);}
}
// A local tangent frame on the sculpt, calibrated to the two pupils and chin.
// Axes are independent so the mapping also accommodates a tilted portrait.
export function faceAxes([left,right,chin]:Landmarks){
  const origin=[(left[0]+right[0])/2,(left[1]+right[1])/2];
  return [origin[0]/frame,origin[1]/frame,(right[0]-left[0])/(frame*5.94),(right[1]-left[1])/(frame*5.94),
    (chin[0]-origin[0])/(frame*9.38),(chin[1]-origin[1])/(frame*9.38)];
}
export function jawScale([left,right,chin]:Landmarks){
  const eyeSpan=Math.hypot(left[0]-right[0],left[1]-right[1]);
  const height=Math.hypot(chin[0]-(left[0]+right[0])/2,chin[1]-(left[1]+right[1])/2);
  return clamp(1.69*eyeSpan/Math.max(1,height),.91,1.08);
}
export function faceTone(face:Portrait){
  const [u,v,ax,ay,bx,by]=faceAxes(face.marks);
  const values:number[][]=[[],[],[]];
  for(const side of [-1,1])for(let a=2.1;a<4;a+=.16)for(let b=1.3;b<3.6;b+=.17){
    const x=Math.round(frame*(u+ax*a*side+bx*b)),y=Math.round(frame*(v+ay*a*side+by*b));
    const i=4*(clamp(x,0,639)+640*clamp(y,0,639));
    for(let k=0;k<3;k++)values[k].push(face.pixels[i+k]);
  }
  return "#"+values.map(v=>Math.round(v.sort((a,b)=>a-b)[Math.floor(v.length*.49)]*.94).toString(16).padStart(2,"0")).join("");
}
