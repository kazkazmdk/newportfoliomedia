import type {Shape} from "./dress-mesh";
import type {Chart} from "./dress-surface";
import {smooth} from "./dress-surface";
import {bound,type Outline,type Size,type View} from "./fit-measures";

type Vector=[number,number,number];
export type Capture={data:Uint8ClampedArray;outline:Outline;inset:number};
type Section={left:number;right:number;middle:number;width:number};
export type HeadVertex={point:Vector;uv:Chart};
export type Scan={
  shape:Shape;skin:string;levels:number[];facing:number;
  vertex:(u:number,v:number)=>HeadVertex;
  atlas:HTMLCanvasElement;
  cloth:Record<string,{slot:number;color:string}>;
};
const {sin,cos,abs,min,max,round}=Math;
const median=(x:number[])=>x.sort((a,b)=>a-b)[Math.floor(x.length/2)];
const span=(view:Outline)=>view.floor-view.crown;
const scale=(view:Outline)=>170/span(view);
const cm=(view:Outline,i:number)=>(view.lines[i].right-view.lines[i].left)*scale(view);
const level=(view:Outline,i:number)=>(view.floor-view.lines[i].y)*scale(view);

// Keep the depth-to-width ratio of the two sections, including after a tape
// correction. Coordinates use the garment engine's 170-unit standing frame.
export function section(front:Outline,side:Outline,i:number,size:Size){
  const w=cm(front,i),d=cm(side,i);
  const h=((w-d)/(w+d))**2;
  const perimeter=.5*Math.PI*(w+d)*(1+3*h/(10+Math.sqrt(4-3*h)));
  const factor=[size.chest,size.waist,size.hips][i]*170/(size.height*perimeter);
  return {width:w*factor,depth:d*factor,level:.5*(level(front,i)+level(side,i))};
}
export function dimensions(front:Outline,side:Outline,size:Size,shoulderSpan:number){
  const [chest,waist,hips]=[0,1,2].map(i=>section(front,side,i,size));
  const shape:Shape={shoulders:shoulderSpan,chest:chest.width,chestSide:chest.depth,
    waist:waist.width,waistSide:waist.depth,hips:hips.width,hipSide:hips.depth};
  const levels=[0,hips.level,waist.level,chest.level,144,170];
  // Reject out-of-range scans instead of substituting a generic body.
  if(![chest,waist,hips].every(s=>s.width>=13&&s.width<=75&&s.depth>=10&&s.depth<=61)||
    !levels.every((v,i)=>!i||v-levels[i-1]>4)||hips.level<65||shoulderSpan<23||shoulderSpan>72)
    throw Error("Vérifiez les repères et les mesures avant la vue 3D. Chaque ligne doit suivre le même niveau sur les deux vues.");
  return {shape,levels};
}

export function fittedHeight(y:number,levels:number[]){
  const base=[0,88,103,126,144,170];
  let j=1;
  while(j<base.length-1&&y>base[j])j++;
  return levels[j-1]+(y-base[j-1])*(levels[j]-levels[j-1])/(base[j]-base[j-1]);
}

function edge(view:Capture,fraction:number,limbs?:number[]):Section|null{
  const {data,outline,inset}=view;
  const y=bound(round(outline.crown+span(outline)*fraction),0,479);
  const start=max(2,inset+3);
  const channel=(x:number,c:number)=>data[4*(y*320+x)+c];
  const bg=(s:number)=>[0,1,2].map(c=>median([0,2,5,8,11].map(k=>channel(s===1?start+k:319-start-k,c))));
  const left=bg(1),right=bg(-1);
  let a=320,b=-1,run=0;
  const runs:number[]=[];
  for(let i=start;i<320-start;i++){
    const t=(i-start)/(320-start*2);
    let delta=0;
    for(let k=0;k<3;k++)delta+=abs(channel(i,k)-left[k]*(1-t)-right[k]*t);
    if(delta<=40&&run>=4)runs.push(run);
    run=delta>40?run+1:0;
    if(run>=3){a=min(a,i-2);b=i;}
  }
  if(a<start+1||b>=319-start||b-a<3)return null;
  if(limbs&&runs.length===(fraction>.65?2:3)){
    const left=runs[0],right=runs[runs.length-1];
    // Use only clearly separated, consistent pairs of limbs.
    if(abs(left-right)<.4*max(left,right))limbs.push((left+right)*.25*scale(outline));
  }
  return {left:a,right:b,width:b-a,middle:(a+b)/2};
}
function radius(view:Capture,fraction:number,low:number,high:number){
  const values:number[]=[];
  for(let dy=-6;dy<=6;dy++)edge(view,fraction+dy/span(view.outline),values);
  if(values.length<7)return;
  const r=median(values);
  if(r>=low&&r<=high)return r;
}
function strip(view:Capture,fraction:number):Section|null{
  const valid=[-2,-1,0,1,2].map(d=>edge(view,fraction+d/span(view.outline))).filter((r):r is Section=>r!==null);
  if(!valid.length)return null;
  const left=median(valid.map(r=>r.left)),right=median(valid.map(r=>r.right));
  return {left,right,middle:(left+right)/2,width:right-left};
}
function color(data:Uint8ClampedArray,stride:number,cx:number,cy:number,radius:number){
  const samples=[[],[],[]] as number[][];
  for(let y=round(cy)-radius;y<=round(cy)+radius;y++)for(let x=round(cx)-radius;x<=round(cx)+radius;x++){
    for(let c=0;c<3;c++)samples[c].push(data[4*(y*stride+x)+c]);
  }
  return "#"+samples.map(a=>median(a).toString(16).padStart(2,"0")).join("");
}
function direction(side:Capture){
  const foot=strip(side,.984),ankle=strip(side,.93);
  if(foot&&ankle&&abs(foot.middle-ankle.middle)>4)return Math.sign(foot.middle-ankle.middle);
  const eye=strip(side,.066),nose=strip(side,.092);
  return eye&&nose&&nose.middle<eye.middle?-1:1;
}

// A visual hull with orthogonal photographs. Every horizontal ring is
// bounded by both observed outlines. Use the profile around the ear and
// nape, the front projection across the eyes and mouth.
export function reconstruct(front:Capture,side:Capture,dimensionsCm:Size,flip=false){
  const f=front.outline,s=side.outline;
  const shoulder=strip(front,.20);
  const cf=strip(front,.068),cs=strip(side,.065);
  const unavailable="Contours du visage ou des épaules incertains. Reprenez les deux vues devant un fond uni, tête et pieds visibles.";
  if(!shoulder||!cf||!cs)throw Error(unavailable);
  const {shape,levels}=dimensions(f,s,dimensionsCm,shoulder.width*scale(f)*.96);
  shape.calf=radius(front,.785,3.8,9);
  shape.arm=radius(front,.292,3,7.6);
  shape.forearm=radius(front,.421,2.1,5.6);
  const facing=direction(side)*(flip?-1:1);
  const rows=112;
  const rings=Array.from({length:rows+1},(_,i)=>{
    const pct=i/rows*.155;
    const a=strip(front,pct),b=strip(side,pct);
    if(!a||!b||a.width*scale(f)>34||b.width*scale(s)>38)return null;
    const nose=facing*(b.middle-cs.middle)*scale(s);
    return {rx:a.width*.5*scale(f),rz:b.width*.5*scale(s),z:nose-1.6,x:(a.middle-cf.middle)*scale(f),a,b};
  });
  if(rings.filter(Boolean).length<rows*.79)throw Error(unavailable);
  const skin=color(front.data,320,cf.middle+.16*cf.width,f.crown+.092*span(f),3);
  const get=(i:number)=>{
    for(let n=0;n<rows;n++){
      const r=rings[i-n]??rings[i+n];if(r)return r;
    }
    throw Error(unavailable);
  };
  const slices=rings.map((_,i)=>{
    const center=get(i);
    const around=[-2,-1,0,1,2].map(k=>get(bound(i+k,0,rows)));
    const avg=(key:"rx"|"rz"|"x"|"z")=>around.reduce((v,r)=>v+r[key],0)/5;
    return {...center,x:avg("x"),z:avg("z"),rx:avg("rx"),rz:avg("rz")};
  });
  function vertex(u:number,v:number):HeadVertex{
    const i=round((1-v)*rows),r=slices[i],pct=(1-v)*.155;
    const t=u*2*Math.PI,q=cos(t),l=sin(t);
    const cap=smooth(0,.026,1-v),neck=smooth(.12,.155,pct);
    const lateral=bound(r.x,-3,3);
    const x=(lateral+l*r.rx*cap)*(1-neck)+neck*4.3*l;
    const bridge=Math.exp(-(((pct-.09)/.009)**2))*1.36;
    const z=(r.z+r.rz*q*cap-bridge*smooth(.06,.32,abs(l))*max(q,0))*(1-neck)+neck*(4.48*q-1.22);
    const px=r.a.middle+l*max(0,r.a.width*.5-1.5)*cap;
    // Pull the rear sample away from the silhouette boundary. At the
    // nape, the extreme profile pixels often contain the background.
    const back=smooth(.32,.95,-q);
    const depth=q+back*(.32+.19*l);
    const pz=r.b.middle+facing*depth*max(0,r.b.width*.5-1.85)*cap;
    const sideBlend=1-smooth(.28,.61,q);
    return {point:[x,170*(1-pct),z],uv:[px/640,(f.crown+pct*span(f)+.5)/480,.5+pz/640,(s.crown+pct*span(s)+.5)/480,sideBlend,7]};
  }
  return {shape,levels,facing,skin,vertex};
}

async function decode(blob:Blob){
  const img=new Image(),url=URL.createObjectURL(blob);
  try{img.src=url;await img.decode();return img;}finally{URL.revokeObjectURL(url);}
}

export async function scanPhotos(front:View,profile:View,size:Size,flip:boolean,refs:Record<string,Blob>):Promise<Scan>{
  if(Object.keys(refs).length>3)throw Error("Gardez au maximum trois photos de vêtements pour cette tenue.");
  const atlas=document.createElement("canvas");
  atlas.width=1280;atlas.height=1440;
  const ctx=atlas.getContext("2d",{willReadFrequently:true})!;
  const reduced=document.createElement("canvas");
  reduced.width=320;reduced.height=480;
  const small=reduced.getContext("2d",{willReadFrequently:true})!;
  const views:Capture[]=[];
  for(const [i,view] of [front,profile].entries()){
    if(!view.outline)throw Error("Deux contours lisibles sont nécessaires pour la vue 3D.");
    const img=await decode(view.detail??view.photo);
    ctx.drawImage(img,640*i,0,640,960);
    small.drawImage(img,0,0,320,480);
    views.push({data:small.getImageData(0,0,320,480).data,outline:view.outline,inset:view.inset??0});
  }
  const cloth:Scan["cloth"]={};
  for(const [slot,[id,blob]] of Object.entries(refs).entries()){
    const img=await decode(blob);
    const w=img.naturalWidth,h=img.naturalHeight;
    // Sample the central panel of a flat lay, away from the table edges.
    ctx.drawImage(img,w*.33,h*.32,w*.34,h*.39,slot*400,960,400,480);
    const pixels=ctx.getImageData(slot*400,960,400,480).data;
    cloth[id]={slot,color:color(pixels,400,200,240,26)};
  }
  return {...reconstruct(views[0],views[1],size,flip),cloth,atlas};
}
