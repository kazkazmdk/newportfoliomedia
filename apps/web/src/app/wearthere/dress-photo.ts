import {standard,type Shape} from "./dress-mesh";

// Values are widths relative to standing height. No garment size is inferred.
export const frontKeys=["shoulders","waist","hips"] as const;
export const sideKeys=["chestSide","waistSide","hipSide"] as const;
export const ranges:Record<keyof Shape,[number,number]>={
  shoulders:[32,54],waist:[21,46],hips:[29,55],chestSide:[17,36],waistSide:[15,36],hipSide:[19,39],
};
export const names:Record<keyof Shape,string>={
  shoulders:"Épaules",waist:"Taille",hips:"Hanches",chestSide:"Buste",waistSide:"Taille de profil",hipSide:"Hanches de profil",
};
export type Guides={top:number;feet:number;mid:number[];head?:number;values:Shape;detected:boolean};
export const clamp=(val:number,low:number,high:number)=>Math.min(high,Math.max(low,val));
export const level=(i:number,side:boolean)=>[side?.247:.198,.39,.49][i];
const median=(vs:number[])=>vs.sort((a,b)=>a-b)[Math.floor(vs.length/2)]??0;
const round=(v:number)=>Math.round(v*10)/10;
export function markerWidth(key:keyof Shape,start:number,end:number,height:number){
  return clamp(round(170*Math.abs(end-start)/height),...ranges[key]);
}
export function depthFromFront(body:Shape):Shape{
  return {...body,chestSide:round(standard.chestSide+(body.shoulders-standard.shoulders)*.32+(body.waist-standard.waist)*.28),
    waistSide:round(standard.waistSide+(body.waist-standard.waist)*.66),hipSide:round(standard.hipSide+(body.hips-standard.hips)*.57)};
}

// Estimate a central silhouette against a plain wall. Reject noisy edges, people
// touching the frame, and implausible scales. All anchors remain editable.
export function inferGuides(data:Uint8ClampedArray,side:boolean,inset=0):Guides{
  // Pale clothing may have low contrast against a wall. Retry with a
  // narrower tolerance only when the stronger edges gave no plausible frame.
  const from=Math.max(50,inset+4);
  const strict=contour(data,side,67,from);
  return strict.detected?strict:contour(data,side,26,from);
}
function contour(data:Uint8ClampedArray,side:boolean,tolerance:number,from:number):Guides{
  const fallback:Guides={top:18,feet:460,mid:[160,160,160],values:{...standard},detected:false};
  const scan:{l:number;r:number}[]=[];
  const samples=from===50?[49,56,62,70,249,257,263,270]:[0,3,6,9].flatMap(k=>[from+k,319-from-k]);
  for(let y=0;y<480;y++){
    const sample=(x:number,k:number)=>data[(y*320+x)*4+k];
    const background=[0,1,2].map(k=>median(samples.map(x=>sample(x,k))));
    const near=(x:number)=>Math.abs(sample(x,0)-background[0])+Math.abs(sample(x,1)-background[1])+Math.abs(sample(x,2)-background[2])<tolerance;
    let left=319,right=0,streak=0;
    // Skip the letterbox margins on tall mobile camera photos.
    for(let x=from;x<320-from;x++){
      streak=near(x)?0:streak+1;
      if(streak>=6){left=Math.min(left,x-5);right=x;}
    }
    scan.push({l:left,r:right});
  }
  const ok=scan.map(({l,r})=>r-l>9 && l>from && r<319-from && l<213 && r>107);
  const hits=ok.flatMap((good,y)=>good?[y]:[]);
  if(hits.length<218)return fallback;
  const top=hits[1],feet=hits[hits.length-2],h=feet-top;
  if(h<250 || hits.length<h*.77)return fallback;
  const head=scan.slice(top,Math.floor(top+h*.08));
  if(median(head.map(p=>p.r-p.l))>h*.17)return fallback;
  const values={...standard},mid:number[]=[];
  const fields=side?sideKeys:frontKeys;
  for(let i=0;i<3;i++){
    const center=Math.round(top+level(i,side)*h);
    const rows=scan.slice(center-6,center+7).filter(({l,r})=>r>l);
    const x=median(rows.map(a=>a.l)),b=median(rows.map(a=>a.r));
    const key=fields[i];
    // Arms fall outside waist and hip contours in a relaxed standing position.
    const normalized=(b-x)*170/h;
    const estimate=side?normalized:i===0?normalized*.97:i===1?normalized*.73:normalized*.84;
    if(estimate<ranges[key][0]*.78 || estimate>ranges[key][1]*1.17)return fallback;
    mid.push((x+b)/2);
    values[key]=clamp(round(estimate),...ranges[key]);
  }
  return {top,feet,mid,head:median(head.filter(a=>a.r>a.l).map(a=>(a.l+a.r)/2)),values,detected:true};
}
export async function pixels(photo:Blob,portrait:boolean){
  const img=new Image(),url=URL.createObjectURL(photo);
  try{
    img.src=url;await img.decode();
    const canvas=document.createElement("canvas");
    const width=portrait?320:48,height=portrait?480:48;
    canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext("2d")!;
    ctx.drawImage(img,0,0,width,height);
    return ctx.getImageData(0,0,width,height).data;
  }finally{URL.revokeObjectURL(url);}
}
export function clothColor(data:Uint8ClampedArray){
  const channels=[0,1,2].map(k=>{
    const values:number[]=[];
    for(let y=14;y<34;y++)for(let x=15;x<33;x++)values.push(data[(y*48+x)*4+k]);
    return median(values);
  });
  return "#"+channels.map(v=>v.toString(16).padStart(2,"0")).join("");
}
