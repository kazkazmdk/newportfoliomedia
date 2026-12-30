// The camera views need not share a focal length or a framing. Each has
// its own pixel-to-centimetre scale, given by crown, soles and stature.
export const tracks=["Poitrine","Taille","Hanches"];
export type Line={left:number;right:number;y:number};
export type Outline={crown:number;floor:number;lines:Line[]};
export type View={photo:Blob;detail?:Blob;inset?:number;outline:Outline|null;initial:Outline|null};
export type Size={height:number;chest:number;waist:number;hips:number};
export const bound=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(v,hi));
const median=(values:number[])=>values.sort((a,b)=>a-b)[Math.floor(values.length/2)];
const heights=[.272,.377,.481];

export function validateSize(values:number[]):Size|null{
  const [height,chest,waist,hips]=values;
  if(values.length!==4 || !values.every(Number.isInteger) || height<90 || height>250 ||
    !values.slice(1).every(n=>n>=30&&n<=300))return null;
  return {height,chest,waist,hips};
}

// Ramanujan approximation for an ellipse with two measured diameters.
// A clothed outline is an estimate, never a manufacturer's sizing chart.
export function girths(front:Outline|null,side:Outline|null,height:number){
  if(!front||!side||!Number.isInteger(height)||height<90||height>250)return null;
  const diameter=(view:Outline,i:number)=>height*(view.lines[i].right-view.lines[i].left)/(view.floor-view.crown);
  return tracks.map((_,i)=>{
    const a=diameter(front,i)/2,b=diameter(side,i)/2;
    const h=((a-b)/(a+b))**2;
    const estimate=Math.round(Math.PI*(a+b)*(1+3*h/(10+Math.sqrt(4-3*h))));
    return Number.isFinite(estimate)&&estimate>=30&&estimate<=300?estimate:null;
  });
}

// Work on the re-encoded image in the browser. At each scan line, use
// the two margins as the background, omitting any camera letterboxing.
export function scanView(data:Uint8ClampedArray,profile:boolean,inset=0):Outline|null{
  const edge=Math.max(4,inset+3);
  if(edge>108 || data.length!==320*480*4)return null;
  type Run={left:number;right:number};
  const rows:Run[][]=[];
  const samples=[0,3,7,10].flatMap(d=>[edge+d,319-edge-d]);
  for(let y=0;y<480;y++){
    const pixel=(x:number,k:number)=>data[(y*320+x)*4+k];
    const bg=[0,1,2].map(k=>median(samples.map(x=>pixel(x,k))));
    const distance=(x:number)=>Math.abs(pixel(x,0)-bg[0])+Math.abs(pixel(x,1)-bg[1])+Math.abs(pixel(x,2)-bg[2]);
    const tolerance=Math.max(33,median(samples.map(distance))*2.2+16);
    const runs:Run[]=[];
    let start=-1,last=-1;
    for(let x=edge;x<320-edge;x++){
      if(distance(x)>tolerance){
        if(start<0)start=x;
        last=x;
      }else if(start>=0&&x-last>2){
        if(last-start>=4)runs.push({left:start,right:last});
        start=-1;
      }
    }
    if(start>=0&&last-start>=4)runs.push({left:start,right:last});
    rows.push(runs);
  }
  const inFrame=rows.map(r=>r.length>0&&r.length<=6&&r[0].left>edge+1&&r[r.length-1].right<318-edge&&
      r[0].left<210&&r[r.length-1].right>110);
  const hits=inFrame.flatMap((ok,i)=>ok&&inFrame[i+1]&&inFrame[i+2]?[i]:[]);
  if(hits.length<200)return null;
  const crown=hits[0],floor=hits[hits.length-1]+2,h=floor-crown;
  if(h<245||hits.length<.77*h||crown<2||floor>477)return null;
  const span=(r:Run[])=>r[r.length-1].right-r[0].left;
  const head=rows.slice(crown,Math.round(crown+h*.085)).filter(r=>r.length);
  const headWidth=median(head.map(span));
  if(!headWidth || headWidth<.039*h || headWidth>.17*h)return null;
  const lines:Line[]=[];
  for(const [index,fraction] of heights.entries()){
    const y=Math.round(crown+h*fraction);
    const band=rows.slice(y-5,y+6).filter(r=>r.length && r.length<=5);
    if(band.length<7)return null;
    const lefts:number[]=[],rights:number[]=[];
    for(const runs of band){
      // A detached arm should not contribute to a front diameter. For
      // touching arms, look for a persistent fabric/skin edge on both sides.
      let left=runs[0].left,right=runs[runs.length-1].right;
      const mid=Math.round((left+right)/2);
      const torso=runs.find(r=>r.left<mid && r.right>mid && r.right-r.left>.106*h);
      if(torso && !profile){
        left=torso.left;right=torso.right;
      }
      lefts.push(left);rights.push(right);
    }
    let left=median(lefts),right=median(rights);
    const width=right-left;
    if(!profile && width>.21*h){
      const boundary=(sign:number)=>{
        const positions:number[]=[];
        for(let cy=y-6;cy<=y+6;cy++){
          let best=61,at=0;
          for(let offset=Math.round(.018*h);offset<=.071*h;offset++){
            const cx=(sign===1?left:right)+sign*offset;
            if(Math.abs(cx-(left+right)/2)<.06*h)continue;
            const pos=4*(cy*320+cx);
            const score=Math.abs(data[pos-8]-data[pos+8])+Math.abs(data[pos-7]-data[pos+9])+Math.abs(data[pos-6]-data[pos+10]);
            if(score>best){best=score;at=cx;}
          }
          if(at)positions.push(at);
        }
        if(positions.length<7)return null;
        const center=median(positions);
        return positions.filter(x=>Math.abs(x-center)<5).length>=6?center:null;
      };
      const a=boundary(1),b=boundary(-1);
      if(a&&b&&b-a>.12*h){left=a;right=b;}
    }
    if(right-left<h*.07 || right-left>h*.43 || (index===0&&right-left<headWidth*.78))return null;
    lines.push({left,right,y});
  }
  return {crown,floor,lines};
}
export async function inspect(photo:Blob,profile:boolean,inset:number){
  const image=new Image(),src=URL.createObjectURL(photo);
  try{
    image.src=src;await image.decode();
    const canvas=document.createElement("canvas");
    canvas.width=320;canvas.height=480;
    const ctx=canvas.getContext("2d");
    if(!ctx)return null;
    ctx.drawImage(image,0,0,320,480);
    return scanView(ctx.getImageData(0,0,320,480).data,profile,inset);
  }finally{URL.revokeObjectURL(src);}
}
