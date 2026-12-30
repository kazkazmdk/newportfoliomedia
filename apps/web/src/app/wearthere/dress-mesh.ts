import {fittedHeight,type Scan} from "./fit-volume";
import {legHull,type LegHull} from "./dress-contact";
import {fabricOf,type Sheet,type ClothKind} from "./dress-cloth";

import {plain,blouseChart,forearmChart,neckChart,faceChart,hairChart,sleeveChart,skirtChart,shinChart,stance,smooth,type Part,type Mapping} from "./dress-surface";

// A standing figure, in centimetres on a 170 cm reference skeleton.
// Section widths, side depths and the clothing allowances are independent.
export type Shape={arm?:number;forearm?:number;calf?:number;chest?:number;shoulders:number;waist:number;hips:number;chestSide:number;waistSide:number;hipSide:number};
export const standard:Shape={shoulders:40,waist:27,hips:37,chestSide:23,waistSide:20,hipSide:25};
export type Styling={skin:string;hair:string;cut:"waves"|"bun"|"short"|"none";colors:Record<string,string>};
export const initialStyle:Styling={skin:"#d19672",hair:"#34231e",cut:"waves",colors:{}};
export const dyes:Record<string,string>={
  tee:"#fffbec",shirt:"#a3c6d9",linen:"#fff0d6",knit:"#913450",hoodie:"#939196",overshirt:"#788166",
  raincoat:"#838a51","wool-coat":"#424054",trousers:"#bea389",jeans:"#3e5271",shorts:"#ca9b77",
  boots:"#905232",sneakers:"#f5f0e2",sandals:"#ae6238",skirt:"#a14430",dress:"#26202b",
  basket:"#cd985d",silk:"#ba2041",sunhat:"#dcaf68",
};
export type Mesh={legs?:LegHull;vertices:Float32Array; indices:Uint32Array;sheets:Sheet[];mapping:Float32Array};
type Vec=[number,number,number];
type Row=[number,number,number,number?,number?]; // height, radii, x and z offsets
const {sin,cos,PI,max,min,abs,pow}=Math;
const tau=2*PI;
const sq=(v:number)=>v*v;
const bell=(v:number)=>Math.exp(-sq(v));
const unit=([a,b,c]:Vec):Vec=>{const s=Math.hypot(a,b,c)||1;return [a/s,b/s,c/s]};
const cross=(a:Vec,b:Vec):Vec=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sub=(a:Vec,b:Vec):Vec=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
function shade(hex:string,intensity=1):Vec{
  const c=parseInt(hex.slice(1),16);
  return [c>>16,(c>>8)&255,c&255].map(n=>n*intensity/255) as Vec;
}
function spline(rows:number[][],q:number){
  const n=rows.length-1, i=min(Math.floor(q),n-1),t=q-i;
  const a=rows[max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[min(n,i+2)];
  return b.map((v,k)=>v+.5*t*(c[k]-a[k]+t*(2*a[k]-5*v+4*c[k]-d[k]+t*(3*(v-c[k])+d[k]-a[k]))));
}
export function dressMesh(items:string[],body:Shape,style:Styling,portrait=false,jaw=1,scan?:Scan):Mesh{
  const data:number[]=[], indices:number[]=[];
  const sheets:Sheet[]=[],mapping:number[]=[];
  let map:Mapping=plain,part:Part="head",side=0;
  let legs:LegHull|undefined;
  const rings:{start:number;end:number;columns:number}[]=[];
  let pending:{kind:ClothKind;id:string}|undefined;
  function cloth(kind:ClothKind,id:string){pending={kind,id};}
  function finish(){sheets[sheets.length-1].end=data.length/10;}
  // Each surface has smooth normals independent from adjacent collars, hems and seams.
  function grid(n:number,m:number,fn:(u:number,v:number)=>Vec,color:string,material=1,wrap=true){
    const base=data.length/10,rgb=shade(color),cols=wrap?n:n+1;
    const reference=pending&&scan?.cloth[pending.id];
    const hull=pending?.kind==="skirt"?legs:undefined;
    if(pending){
      sheets.push({kind:pending.kind,fabric:fabricOf(pending.id),start:base,end:base+cols*(m+1),columns:cols,rows:m+1,wrap});
      pending=undefined;
    }
    const points:Vec[]=[];
    for(let j=0;j<=m;j++)for(let i=0;i<cols;i++){
      const p=fn(i/n,j/m);
      // Keep every curl within the crown when the straw hat is worn.
      if(material===3 && has("sunhat")){
        const compress=smooth(160.9,163.7,p[1]);
        p[0]*=1-.19*compress;
        p[2]*=1-.18*compress;
        p[1]-=.84*compress;
      }
      if(reference){
        const x=1-Math.abs((p[0]/42+2.5)%2-1);
        const y=1-Math.abs((p[1]/51+2)%2-1);
        mapping.push((reference.slot*400+5+390*x)/1280,(965+470*y)/1440,0,0,0,8);
      }else mapping.push(...map(p,i/n,j/m));
      if(!scan && part==="head" && p[1]>145)p[1]+=min(1.38,(p[1]-145)*.43)-max(0,p[1]-164)*.13;
      const posed=stance(p,part,side);
      if(scan)posed[1]=fittedHeight(posed[1],scan.levels);
      hull?.constrain(i,posed,0);
      points.push(posed);
    }
    const at=(i:number,j:number)=>j*cols+(wrap?(i+n)%n:min(n,max(i,0)));
    for(let j=0;j<=m;j++)for(let i=0;i<cols;i++){
      const a=at(i,j);
      const dx=sub(points[at(i+1,j)],points[at(i-1,j)]);
      const dy=sub(points[at(i,min(m,j+1))],points[at(i,max(j-1,0))]);
      const normal=unit(cross(dx,dy));
      data.push(...points[a],...normal,...rgb,material);
      if(j<m && i<n){
        const b=at(i+1,j);
        indices.push(base+a,base+b,base+a+cols,base+a+cols,base+b,base+b+cols);
      }
    }
  }
  function loft(rows:Row[],color:string,material=1,fold=0,count=48,detail?:(p:Vec,t:number,q:number)=>Vec){
    const profile=rows.map(([y,w,d,x,z])=>[y,w,d,x??0,z??0]);
    const height=rows.length-1;
    grid(count,height*(material===5?7:3),(u,v)=>{
      const [y,w,d,x,z]=spline(profile,v*height);
      const t=u*tau;
      const crinkle=fold*(.52*sin(9*t+.087*y+sin(t*3))+.27*cos(15*t-.07*y)+.23*sin(23*t+.31*y)+.24*sin(4*t+.64*y));
      const p:Vec=[x+(max(.025,w)+crinkle)*sin(t),y,z+(max(.025,d)+crinkle)*cos(t)];
      return detail?detail(p,t,v):p;
    },color,material);
  }
  function oval(x:number,y:number,z:number,w:number,h:number,d:number,c:string,m=0,n=22){
    grid(n,Math.max(8,Math.ceil(n*.55)),(u,v)=>{
      const t=tau*u,b=(v-.5)*3.139;
      return [x+w*cos(b)*sin(t),y+h*sin(b),z+d*cos(b)*cos(t)];
    },c,m);
  }
  function line(path:Vec[],r:number,c:string,material=0,sides=7){
    const last=path.length-1;
    grid(sides,last*3,(u,v)=>{
      const q=last*v,p=spline(path,q);
      const forward=unit(sub(spline(path,min(last,q+.01)) as Vec,spline(path,max(0,q-.01)) as Vec));
      const a=unit(cross(forward,abs(forward[2])<.96?[0,0,1]:[0,1,0])),b=cross(forward,a);
      return p.map((d,i)=>d+r*(a[i]*cos(tau*u)+b[i]*sin(tau*u))) as Vec;
    },c,material);
  }
  function panel(path:Vec[],other:Vec[],c:string,material=1){
    grid(6,(path.length-1)*3,(u,v)=>{
      const a=spline(path,v*(path.length-1)),b=spline(other,v*(other.length-1));
      return a.map((x,i)=>x+(b[i]-x)*u+(i===2?.32*sin(u*PI):0)) as Vec;
    },c,material,false);
  }
  const has=(id:string)=>items.includes(id);
  const dye=(id:string)=>style.colors[id]||dyes[id];
  const {skin,hair,cut}=style;
  const tone=(hex:string,k:number)=>"#"+shade(hex,k).map(f=>Math.min(255,Math.round(255*f)).toString(16).padStart(2,"0")).join("");
  const gold="#dcad5f",sole="#402924";
  const S=body.shoulders/2,W=body.waist/2,H=body.hips/2;
  const D=body.chestSide*.5,B=body.waistSide*.5,R=body.hipSide*.5;
  const chest=body.chest?body.chest/2:max(.82*S,.88*W);
  const neck=5.1+(S-20)*.12;
  const under=has("knit")?"knit":has("hoodie")?"hoodie":has("dress")?"dress":has("shirt")?"shirt":has("linen")?"linen":"tee";
  const outer=has("wool-coat")?"wool-coat":has("raincoat")?"raincoat":has("overshirt")?"overshirt":"";
  const coat=outer==="wool-coat",shell=outer==="raincoat",jacket=!!outer;
  const top=dye(outer||under),inner=dye(under);
  const bottom=has("dress")?"dress":has("skirt")?"skirt":has("shorts")?"shorts":has("trousers")?"trousers":"jeans";
  const skirt=bottom==="skirt"||bottom==="dress",shorts=bottom==="shorts";
  const pant=dye(bottom),shoes=has("boots")?"boots":has("sandals")?"sandals":"sneakers";
  const leather=dye(shoes);
  const goldBtn=coat||has("linen");
  const hands=max(S+2.35,H+3.26,W+3.56)+(jacket?2.45:0);
  const loose=under==="knit"||under==="hoodie";
  const big=loose?2:1;
  const above=max(S-2,chest+1);
  // Jaw, cheekbones, brow and bridge of the nose are part of the same sculpt.
  map=neckChart;
  loft(scan?[[133,7,6,0,-1],[142,neck+.5,5,0,-1],[146,3.94,3.97,0,-1.2],[149,3.4,3.56,0,-1.25]]:[[133,7,6,0,-1],[142,neck+.5,5,0,-1],[148,neck-.77,4.41,0,-1.47],[152,neck-.4,5.08,0,-1.47],[156,neck,4.92,0,-1]],skin,0);
  if(scan){
    // Both projections are sampled on the same closed, measured head surface.
    map=(_,u,v)=>scan.vertex(u,v).uv;
    grid(120,112,(u,v)=>scan.vertex(u,v).point,skin,6);
    map=plain;
  }else{
    map=faceChart;
    loft([[148.4,.15,.2,0,5.7],[148.94,2.3,3.29,0,4.54],[150.4,4.18,6.09,0,2.21],
      [153,5.78,7.75,0,.81],[156,6.9,8.85,0,.24],[159,7.1,9.3,0,-.55],[162,7.22,9.34,0,-.79],
      [165,6.65,8.6,0,-.77],[168,4.76,6.4,0,-.8],[169.7,2.3,3.2,0,-.8],[170,.1,.2,0,-.8]],
      skin,portrait?5:0,0,portrait?120:80,([x,y,z],t)=>{
        if(cos(t)>.2){
          z+=1.75*bell(x/1.13)*bell((y-155.35)/1.12)+.92*bell(x/.91)*bell((y-157.1)/2.15);
          z+=.26*bell((abs(x)-3.4)/1.9)*bell((y-155)/1.5)-.38*bell((abs(x)-2.9)/1.6)*bell((y-158)/1.1);
          z+=.48*bell(x/1.9)*bell((y-152.46)/.75);
          z+=.36*bell((abs(x)-1.04)/.47)*bell((y-154.8)/.5)+.22*bell((abs(x)-3.1)/2.1)*bell((y-159.6)/.7);
          z+=.26*bell(x/2.5)*bell((y-150.1)/.7);
        }
        const taper=1+(jaw-1)*bell((y-151.7)/4.3);
        if(z<2 && y<155)y+=(155-y)*min(1,(2-z)*.16)*.35;
        return [x*taper,y,z];
      });
    map=plain;
    for(const s of [-1,1]){
      oval(s*7,156.1,-.3,1,1.95,1.04,skin);
      oval(s*7.27,154.6,.34,.43,.52,.45,gold,2);
      if(!portrait && cut!=="none"){
        line([[s*1.35,159.55,8.55],[s*3.1,159.91,7.96],[s*4.68,159.58,6.51]],.16,tone(hair,.87));
        line([[s*1.57,157.68,8.46],[s*2.7,157.46,8.08],[s*3.65,157.52,7.58],[s*4.57,157.98,6.77]],.14,tone(hair,.65));
      }
    }
    if(!portrait && cut!=="none"){
      line([[-1.88,152.61,8.74],[-.61,152.83,9.18],[0,152.74,9.28],[.61,152.83,9.18],[1.88,152.61,8.74]],.196,"#914842");
      line([[-1.5,152.56,8.9],[0,152.35,9.28],[1.5,152.56,8.9]],.17,"#b35d58");
    }
    if(cut==="waves"){
      // The parted crown spreads into locks at the temples. The underside curves
      // inward at the nape, leaving the cheeks and the opening of the blouse free.
      map=hairChart;
      const lock=(u:number,v:number,outer:number,noise=0):Vec=>{
        const a=tau*u,sgn=sin(a)<0?-1:1;
        const front=cos(a),back=(1-front)*.5;
        const edge=164.46+.33*sin(a*4)-.52*bell((sin(a)+.19)*7);
        const parting=4.18*smooth(.2,.82,front);
        const long=(1-smooth(.46,.79,front));
        const end=edge-long*(23.5+1.14*sin(9*a)+.84*cos(17*a)+.86*back);
        const y=171.87+(end-171.87)*v;
        const fall=smooth(168,147,y);
        const wave=sin(y*.57+a*5.7+noise)+.48*cos(y*.92-a*6.2);
        const curl=fall*(.87*wave+.33*sin(15*a+.3*y))+.15*cos(33*a+y*.53);
        const radius=Math.sqrt(max(.0002,1-sq(max(0,y-159.5)/12.42)));
        const w=(8.85+fall*(2.56+sin(a*8+y*.19)*.36)+curl*.64+outer)*radius;
        const d=(11.27+.63*fall+.6*curl+outer)*radius;
        const x=w*sin(a)+sgn*parting*fall*.73+fall*(.57*sin(y*.49+noise)+.15*wave)-1.04*(1-v);
        const z=-1.27+d*front+fall*(.57*wave+.15)-smooth(160,150,y)*2.1*max(0,front);
        return [x,y+.21*sin(a*4+v*5)*radius,z];
      };
      grid(120,39,(u,v)=>lock(u,1-v,.02),hair,3);
      grid(120,8,(u,v)=>{
        const [x,y,z]=lock(u,1,0);
        return [x*(1-.38*v),y+3.1*v*v-1.6*v*smooth(159,164,y),z*(1-.25*v)];
      },tone(hair,.76),3);
      // Groups of tapered 3D tresses with separate roots and ends. Deterministic
      // phases keep the silhouette stable during resizing and on the turntable.
      for(let i=0;i<67;i++){
        const u=(i+.28*sin(i*7.9))/67,phase=i*2.35,t=tau*u;
        if(cos(t)>.64)continue;
        const lockTone=tone(hair,.85+.25*sq(sin(phase))+.14*cos(phase*3));
        const path=(v:number,side:number):Vec=>{
          const q=.06+v*.94;
          const w=u+.015*sin(q*9+phase)+.013*(1-v)*side;
          const [x,y,z]=lock(w,q,.28+.37*cos(q*11+phase),.4*sin(phase));
          const reach=v*v*max(0,(.72-cos(t))*.69);
          return [x+.66*reach*sin(v*9+phase),y-reach*(.8+1.82*sin(i*.88)),z+.75*reach*sin(v*7+phase)];
        };
        grid(5,19,(a,b)=>path(1-b,a*2-1),lockTone,3,false);
        if(i%3===0)line(Array.from({length:8},(_,k)=>path(.2+k*.114,.88)),.036,tone(lockTone,1.34),3,4);
      }
      for(const s of [-1,1]){
        // The leading curls part off centre, tuck behind the cheekbones and
        // break into fine points above the collar.
        for(let j=0;j<12;j++){
          const d=(j+.21)*.14;
          const path:Vec[]=[[-1.88+s*.08,168.25,6.45],[s*3.4-1.11,166.4+d,7.77],[s*(6.4+.73*d),163+d,6.82],
            [s*(7.2+.67*d),159,5.75],[s*(7.19+.44*d),154.6,4.76],[s*(9.28+d),150,3.8],
            [s*(9.37+.97*d),146+d,4.57],[s*(8.92+1.5*d),142+d,6.22],
            [s*(10.14+.93*d+.94*sin(j*3)),139+d*1.63+1.27*s+1.67*cos(j*2.35),7.83+s*.66]];
          grid(5,32,(u,v)=>{
            const q=1-v;
            const [x,y,z]=spline(path,8*q);
            const width=(.4+.25*cos(j*2.67))*smooth(0,.27,q)*smooth(1,.72,q);
            return [x+width*sin(tau*u)+.43*sin(j+q*17)*q,y,z+width*cos(tau*u)+.3*cos(j*1.43+q*20)];
          },tone(hair,1.08+.28*sin(j*2.2)),3);
        }
      }
      map=plain;
    }else if(cut!=="none"){
      const cap=(u:number,v:number,add:number):Vec=>{
        const t=tau*u;
        const up=cos(t);
        const b0= -.26+.713*up+.037*sin(2*t)-.04*bell(sin(t)*6);
        const b=b0+(1.569-b0)*v,raise=add+(cut==="short"?.62:.25)+.084*cos(31*t+4*b);
        return [(7.96+raise)*cos(b)*sin(t),159.5+(11.42+raise)*sin(b),-1.05+(10.41+raise)*cos(b)*cos(t)];
      };
      grid(112,25,(u,v)=>cap(u,v,0),hair,3);
      grid(112,5,(u,v)=>{
        const [x,y,z]=cap(u,0,0);
        return [x*(1-v*.25),y+v*v*1.6,z*(1-v*.38)];
      },hair,3);
      if(cut==="bun" && !has("sunhat")){
        oval(0,156.5,-10.65,4.96,4.9,4.25,hair,3,36);
        for(let j=0;j<5;j++)line([[-4.5,155.5+j*.57,-11],[-3,153.5+j*.8,-13.6],[0,153.5+j*.77,-14.5],[3,153.5+j*.94,-13.7],[4.4,155.5+j*.8,-11]],.23,tone(hair,1.13),3);
      }
      for(let k=0;k<43;k++){
        const side=k<22?1:-1;
        line([.01,.14,.29,.45,.62,.8,.94].map(v=>cap(k/43-side*.089*v,v,.061)),.044,tone(hair,1.22+.1*sin(k*7)),3,4);
      }
    }
  }
  if(has("sunhat")){
    const straw=dye("sunhat");
    loft([[162,9,11],[162.7,16.9,18.3],[163.26,17.1,18.35],[163.5,9.3,11.3],[169.6,8.4,10.6],[171.5,7.4,9.6],[173.4,.08,.08]],straw,4,.09,80);
    loft([[163.8,9.52,11.51],[165.9,9.19,11.28]],"#723329",1);
  }
  part="legs";
  // Legs, with one foot advanced slightly. Cross-sections continue under the hems.
  for(const s of [-1,1]){
    side=s;
    const hip=s*H*.47,ankle=s*(8.4+s*1.25+(H-18)*.24),step=s*3.4;
    const knee=(hip+ankle)*.5;
    const thigh=H*.49,calf=body.calf??H*.315;
    const legDepth=body.calf?calf*1.17:6.7;
    if(skirt||shorts||shoes==="sandals"){
      const start=data.length/10;
      map=shinChart;
      loft([[5,3.8,4.7,ankle,step],[10,3.05,3.75,ankle,step],[16,3.54,4.37,ankle,step-.4],
        [30,calf*.96,legDepth-.05,knee,step*.78-1],[37,calf,legDepth,knee,step*.7-.25],[46,5.25,5.44,knee,step*.57+.75],
        [51,5.45,5.78,knee,step*.46+1.5],[58,6.43,7,knee,step*.35+.7],[72,thigh*.88,R*.78,hip,.1],[84,thigh,R*.96,hip,0],[90,thigh,R,hip,0]],skin,0,0,28,([x,y,z])=>{const tuck=1-.46*max(0,min(1,(y-67)/14));return [x*tuck,y,z*tuck];});
      rings.push({start,end:data.length/10,columns:28});
    }
    map=plain;
    if(!skirt){
      const start:Row[]=shorts?[[62,thigh+.9,R*.88,knee,step*.28],[63,thigh+1.1,R*.88,knee,step*.28]]:
        [[9,6.1,6.5,ankle,step],[10,6.3,6.6,ankle,step],[13,5.95,6.4,ankle,step],[15,6.5,6.4,ankle,step-.2],
        [18,6.25,6.16,ankle,step],[31,calf+1,legDepth+.98,knee,step*.76-.8],[43,6.48,6.74,knee,step*.6+.56],
        [47,6.47,6.37,knee,step*.48+.36],[49,6.75,6.8,knee,step*.42+1.45],[54,6.85,7.1,knee,step*.4+1.33],
        [64,thigh*.92,9.12,knee,step*.28]];
      cloth("trousers",bottom);
      loft([...start,[74,thigh+.32,R*.93,hip,step*.18],[84,thigh+.47,R*.94,hip,0],[90,thigh*.92,R*.80,hip,0],[96,thigh*.72,R*.56,hip*.94,0]],pant,1,.20,48,([x,y,z])=>{
        const blend=max(0,min(1,(y-73)/13));
        const zz=(R+.46)*Math.sqrt(max(.01,1-sq(x/(H+.86))));
        return [x,y,z*(1-blend)+Math.sign(z)*zz*blend];
      });
      const stitch=tone(pant,1.34);
      line(start.concat([[73,thigh+.38,R*.93,hip],[84,thigh+.85,R+.25,hip]]).map(([,w,,x,z],i)=>[Number(x)+s*(w+.07),i<start.length?start[i][0]:i===start.length?73:84,z??0] as Vec),.088,stitch);
      if(!shorts)loft([[9,6.32,6.64,ankle,step],[11.3,6.4,6.66,ankle,step]],tone(pant,1.17),1,.09);
      finish();
    }
    const sandal=shoes==="sandals",boot=shoes==="boots";
    const soleColor=sandal?sole:boot?"#342427":"#eadfca";
    loft([[.1,4.2,11.44,ankle,step+5.25],[.5,4.66,11.95,ankle,step+5.25],[sandal?1.4:2.56,4.9,12.1,ankle,step+5.27],[sandal?1.8:3.1,4.73,11.9,ankle,step+5.23]],soleColor,.1);
    const foot=sandal?skin:leather;
    if(sandal){
      // A low instep, rounded heel and individually staggered toes.
      loft([[1.59,4.46,10.36,ankle,step+3.99],[2.56,4.72,10.39,ankle,step+4.1],[4.04,4.62,9.23,ankle,step+3.66],
        [5.82,4.02,6.51,ankle,step+1.62],[8.49,3.54,5.04,ankle,step+.35],[10.23,3.04,3.91,ankle,step]],skin,0);
      for(let f=0;f<5;f++){
        const toe=ankle+s*[-3.14,-1.16,.52,2.01,3.31][f],r=[1.11,.94,.85,.77,.71][f];
        const dz=step+14.31-f*f*.108;
        oval(toe,2.75,dz,r,r*.91,2.15,skin,0,14);
        oval(toe,2.75+r*.79,dz+1,r*.58,.17,.68,tone(skin,1.12),0,10);
      }
    }else
    loft([[1.5,4.66,11.8,ankle,step+5.3],[3.95,4.84,11.72,ankle,step+5.28],[5.16,4.62,10.6,ankle,step+4.4],[6.8,4.46,7.51,ankle,step+2.25],[9.85,4,5.78,ankle,step+.68],[10.23,3.18,4,ankle,step]],foot,boot?2:0);
    if(boot){
      loft([[5.7,4.64,6.75,ankle,step+1],[8,4.94,6.69,ankle,step+.36],[11,4.58,5.27,ankle,step],[17.6,4.93,5.62,ankle,step-.16]],leather,2);
      line([[ankle+4.9*s,7.6,step],[ankle+4.9*s,11,step],[ankle+5.24*s,17.4,step]],.18,tone(leather,.65));
    }else if(sandal){
      for(const front of [true,false]){
        grid(24,5,(u,v)=>{
          const theta=u*PI;
          const w=front?4.19:4.72;
          const h=front?3.62-.48*v:6.42-1.46*v;
          const d=(front?10.81:6.51)+1.65*v+.29*s*cos(theta);
          return [ankle-w*cos(theta),1.69+h*pow(sin(theta),.65),step+d];
        },leather,2,false);
      }
      loft([[8.8,3.66,5.31,ankle,step+.34],[10.11,3.44,4.51,ankle,step+.21]],leather,2);
      for(const dir of [-1,1])line([[ankle+dir*4.49,1.71,step+1.21],[ankle+dir*3.65,7,step-.13],[ankle+dir*3.45,9.46,step-.4]],.52,leather,2);
      oval(ankle+s*3.75,9.22,step,.26,.75,.73,gold,2,12);
    }else{
      for(let i=0;i<4;i++)line([[-2.8+ankle,8.52-i*.65,step+5.93+1.5*i],[ankle,9.45-i*.77,step+6.6+1.5*i],[2.8+ankle,8.52-i*.65,step+5.93+1.5*i]],.27,"#fff8e6");
    }
  }
  part="torso";
  if(skirt){
    const columns=96;
    legs=legHull(data,rings,columns,(R+5)/(H+5));
    const hem=bottom==="dress"?46:32;
    if(bottom==="skirt")map=skirtChart;
    cloth("skirt",bottom);
    loft([[hem,H+7,R+6.6],[hem+.58,H+6.95,R+6.57],[hem+4.4,H+6.6,R+6.1],[59,H+4.66,R+5.32],
      [78,H+1.93,R+2.84],[88,H+.82,R+1.68],[95,(W+H)*.5+1.78,(R+B)*.5+1.6],[101,W+.84,B+.97],[103,W+.4,B+.46]],pant,1,0,columns,([x,y,z],t)=>{
      const drop=1-smooth(hem-4,106,y);
      const a=t+.017*sin(7*t+y*.067)+.019*cos(t*5-y*.052);
      const pleat=(1.34*sin(11*a+.013*y)+.72*sin(16*a-.021*y)+.49*sin(22*a)+1.08*cos(6*a-.016*y))*(.13+.87*drop);
      return [x+sin(t)*pleat-.84*drop,y+drop*(.87*sin(8*t)+.28*sin(17*t)+1.8*sq(sin(t))),z+cos(t)*pleat+.83*drop];
    });
    map=plain;
  }else{
    loft([[75,H*.26,R*.28],[77,H*.57,R*.6],[81,H-.62,R*.89],[87,H+.84,R+.69],[92,H+.12,R+.44],[102,W+1,B+1],[105,W+.35,B+.5]],pant,1,.12);
    for(const s of [-1,1]){
      const pocket=(x:number,y:number):Vec=>[x*s*H,y,-R*Math.sqrt(1-x*x)-.99];
      line([pocket(.27,94),pocket(.31,87),pocket(.54,85.5),pocket(.76,87),pocket(.75,94)],.12,tone(pant,1.6));
    }
  }
  // Body in a tucked shirt or knit. The open overcoat follows the covered torso.
  const layer=coat?1:0;
  const openNeck=!jacket && (under==="linen"||under==="shirt");
  if(openNeck){
    // Visible neckline beneath the collar, continuous with the base of the neck.
    map=neckChart;
    loft([[122,5.5,D-1.6,0,1.3],[128,9.3,D-.54,0,1.04],[134,10.8,D-.96,0,.52],
      [138,12.4,8.36],[141,10.42,7.23],[144,neck+1.6,5.48,0,-.55],[146,neck-.29,4.74,0,-.99]],skin,0,0,48);
    const chestHalf=body.chest?chest+.9:max(W+.25,S*.755);
    const rows=[
      [101.85,W+.38,B+.32,0],[104.2,W+.54,B+.72,0],[105.14,W+1.23,B+1.42,.19],
      [106.9,W+2.03,B+2.03,.22],[110.18,W+1.13,B+1.03,.34],[115,(chestHalf+W)*.5+.55,(D+B)*.5+.48,.87],
      [120,chestHalf+.12,D+.72,1.52],[126,chestHalf+.66,D+1.49,1.41],[130,chestHalf+.58,D+.95,1.08],
      [135,S-3.42,D+.14,.51],[138,S-3.23,9.14,0],[141.2,S-5.22,7.91,0],[143.25,10,7.47,0],[144.36,neck+.83,6.12,0],
    ];
    const seam=(u:number,v:number):Vec=>{
      const [y,w,d,cz]=spline(rows,v*(rows.length-1));
      const gap=.002+.54*smooth(125,144,y)+.41*smooth(139,145,y);
      const t=gap+u*(tau-2*gap),c=cos(t),s=sin(t),q=abs(s);
      const gather=bell((y-106)/5),fall=bell((y-115)/13);
      const wrinkle=(.43*sin(14*t+y*.124+sin(t*5))+.26*cos(22*t-.073*y)+.19*sin(t*9+.53*y))*(.36+fall*.66);
      const tuck=gather*(.53*sin(t*22-y*.54)+.61*cos(t*12-.54*y)+.43*sin(y*1.52+7*t));
      const folds=(wrinkle+tuck)*smooth(102,106,y);
      const front=bell((abs(s)-.44)/.28)*bell((y-126)/4.2)*max(0,c);
      const seamDrop=.72*sq(q)*smooth(123,142,y);
      return [(w+folds)*s,y-seamDrop+gather*(.59*sin(9*t)+.25*sin(23*t)),cz+(d+folds)*c+front*.84];
    };
    map=blouseChart;
    cloth("shirt",under);
    grid(96,39,seam,inner,1,false);
    map=plain;
    for(const s of [-1,1]){
      const index=s===1?0:1;
      const lip=(u:number,v:number):Vec=>{
        const [x,y,z]=seam(index+u*.012*s,v);
        return [x+.11*s,y,z+.13+.082*sin(u*PI)];
      };
      grid(6,39,lip,tone(inner,s===1?1.01:.95),1,false);
      // Fold the collar back onto the shoulder.
      const a:Vec[]=[[s*4.68,145.33,4.1],[s*6.66,143.82,5.4],[s*8.46,141.32,7.86],[s*11.74,138.16,7.38]];
      const b:Vec[]=[[s*5.96,146.42,.36],[s*8.11,144.63,2.52],[s*10.79,141.91,5.44],[s*11.93,138.18,7.35]];
      panel(a,b,tone(inner,1.03));line(a,.103,tone(inner,1.03),1);
    }
    for(const f of [.27,.363,.466,.536]){
      const [x,y,z]=seam(.005,f);
      oval(x,y,z+.25,.44,.44,.18,"#d4b895",2,12);
      oval(x,y,z+.38,.31,.31,.07,"#f8eadd",2,10);
    }
    finish();
  }else{
    if(!jacket)cloth("shirt",under);
    loft([[100,W+big,B+big],[106,W+big+.22,B+big],[110,W+big+1,B+big+.48],[117,(W+chest)*.5+big,(B+D)*.5+big],
      [125,chest+big,D+big,0,1.07],[131,chest+big,D+big,0,.7],[137,above,D-.63],[140,S-2.42,8.72],[143,10,7.6],[144.5,neck,5.88]],inner,1,.28,64,
      ([x,y,z],t)=>[x,y,z+.48*bell((abs(sin(t))-.39)/.27)*bell((y-126)/4.5)*max(0,cos(t))]);
    loft([[142.5,neck+3.7,8.17],[144.72,neck+.85,6.55],[loose?148:145,neck+.56,6.24]],tone(inner,.95),1,.09);
  }
  if(!jacket){
    const belt=bottom==="dress"?"#40303a":bottom==="skirt"?"#84452b":tone(pant,.78);
    const offset=openNeck?1.47:2.17;
    const bw=W+offset,bd=B+offset;
    loft([[100,bw-.19,bd],[100.42,bw,bd+.19],[103.2,bw,bd+.21],[103.55,bw-.16,bd]],belt,2,.034);
    for(const y of [100.43,103.11])line(Array.from({length:41},(_,i):Vec=>[bw*sin(tau*i/40),y,(bd+.22)*cos(tau*i/40)]),.051,tone(belt,1.36),1,5);
    for(const k of [-.54,.56,1.84,3.55,4.27]){
      line([[bw*sin(k),99.71,(bd+.24)*cos(k)],[(bw+.28)*sin(k),101.64,(bd+.36)*cos(k)],[bw*sin(k),104.21,(bd+.26)*cos(k)]],.43,tone(pant,1.08),1,6);
    }
    line([[-1.43,100.63,bd+.38],[-1.84,101.89,bd+.38],[-1.31,103,bd+.38],[1.38,103,bd+.38],[1.65,101.87,bd+.38],[1.31,100.63,bd+.38],[-1.43,100.63,bd+.38]],.17,gold,2);
    line([[.2,101.79,bd+.46],[1.18,101.82,bd+.51],[1.86,101.82,bd+.48]],.12,gold,2);
  }
  if(jacket){
    const hem=coat?60:shell?84:90;
    const p=max(W+3,H+2);
    const edge=(t:number)=>coat?.32+.14*bell((t-139)/7):.008;
    const rows=[[hem,p+3,R+4.3],[hem+2,p+3,R+4.4],[88,p+1,R+3.79],[101,max(W+4,H),B+4.1],[113,max(W+4,chest+1),B+4.32],
      [126,chest+4,D+4.85],[134,S+1.05,D+3.46],[139,S,11.8],[142,S-4,9.5],[144,8,7.31]];
    if(!coat)rows.splice(2,1);
    const at=(u:number,v:number):Vec=>{
      const [y,w,d]=spline(rows,v*(rows.length-1));
      const a=edge(y),t=a+u*(tau-2*a);
      const wr=.24*sin(t*12-.12*y)+.39*cos(7*t+.031*y)+.19*sin(t*17+.13*y);
      return [(w+wr)*sin(t),y,(d+wr)*cos(t)];
    };
    cloth("jacket",outer);
    grid(76,(rows.length-1)*4,at,top,1,false);
    for(const s of [-1,1]){
      const seam=Array.from({length:rows.length},(_,i)=>at(s<0?1:0,i/(rows.length-1)));
      line(seam,coat?.41:.22,tone(top,.75),1);
      if(coat){
        const p=seam.slice(-5);
        panel(p,[[s*9,125,D+3],[s*13.7,134,D+1.4],[s*8.5,137,D+2],[s*11.7,141,8.1],[s*5,145,5.5]],tone(top,1.25));
        for(const k of [3,4,5]){
          const [x,y,z]=at(s===1?.037:.963,k/(rows.length-1));
          oval(x,y,z+.36,.87,.87,.48,"#362626",2);
        }
      }
      const pocket=[at(s===1?.109:.891,.30),at(s===1?.127:.873,.37),at(s===1?.14:.86,.44)];
      line(pocket,.68,tone(top,.74),1);
    }
    line(rows.map((_,i)=>at(.5,i/(rows.length-1))),.12,tone(top,1.24),1);
    if(!coat){
      line(rows.map((_,i)=>at(0,i/(rows.length-1))),.24,gold,2);
      oval(.2,135,D+3.6,.64,1.23,.29,gold,2);
    }
    finish();
  }
  if(shell||under==="hoodie"){
    loft([[141,13,9,0,-1.7],[143,11.3,9.5,0,-1.6],[148,8.45,8,0,-1.6],[149,6.65,7,0,-1.2]],top,1,.29);
    loft([[121,2,1.9,0,-D-4.17],[126,8,4.5,0,-D-3.1],[137,13,6.47,0,-D-2],[144,12.1,5.3,0,-D-1.6],[147,6.1,2.5,0,-D-.4]],top,1,.4);
    for(const s of [-1,1])line([[s*3,146,8.3],[s*4.6,140,11.35],[s*4.22,131,D+5]],.23,"#e3d5bb");
  }
  if(has("silk")){
    const red=dye("silk");
    loft([[142,9.6,8.88],[143.2,9.61,8.5],[146,7.73,7.55],[147.4,6.68,6.7]],red,2,.28);
    oval(-5,143,7.8,2.32,2.47,2.15,red,2);
    cloth("scarf","silk");
    panel([[-5,143,9.7],[-8,137,11.34],[-7,128,D+1.53],[-9,125,D+.7]],[[-4,143,9.88],[-3,137,12.1],[-3,128,D+2.9],[-6,122,D+1]],red,2);
  }
  part="arm";
  for(const s of [-1,1]){
    side=s;
    const holding=s===1&&has("basket");
    const x=(hands+(holding?1.18:-.52))*s;
    const reach=holding?8.21:6.25-.82*s,shoulder=s*(S-4.1);
    const elbow=(hands-(holding?.82:1.39))*s;
    const size=body.arm??(4.62+(S-20)*.117);
    const forearm=body.forearm??3.16,ratio=forearm/3.16;
    const arm:Row[]=[[82,2.14,2.84,x,reach],[84,2.21,2.89,x,reach-.35],
      [89,2.56*Math.sqrt(ratio),3.33*Math.sqrt(ratio),x*.72+elbow*.28,reach*.73],[96,forearm,4.07*ratio,elbow*.68+x*.32,reach*.37],[101,3.57*ratio,4.33*ratio,elbow,reach*.13],
      [105,3.68,4.07,elbow-.25*s,-.41],[109,3.54,4.28,elbow-.39*s,-1.23],
      [115,size-.36,size+.42,s*(hands-2.85),-1.06],[125,size,size*1.18,s*(hands-4.72),-.62],
      [132,size*1.02,size*1.24,shoulder+1.4*s,0],[136,size*.99,size*1.17,shoulder+s*.91,0],
      [139.24,size*.75,size*.89,shoulder-.37*s,0],[140.83,1.31,1.66,shoulder-1.81*s,0],[141.36,.3,.3,shoulder-2.24*s,0]];
    const bare=has("dress")&&!jacket;
    const first=bare?arm.length:jacket?0:under==="tee"?8:under==="linen"?5:1;
    const roll=holding?.44:.97;
    const hand=(a:number,y:number,d:number):Vec=>[x+s*(a*cos(roll)-d*sin(roll)),y,reach+d*cos(roll)+a*sin(roll)];
    // Continue into the palm with the same cross sections to keep tangent
    // and shading continuous as the wrist turns to carry the bag.
    const wrist=first?arm.map(([y,w,d,x,z],i):Row=>{
      const taper=i>=first?.77:1;
      return [y,w*taper*(1-.041*bell((y-85)/5)),d*taper,x,z];
    }):arm.slice(0,2);
    map=forearmChart;
    loft([[74.78,.44,2.14,x,reach],[75.85,1.21,3.21,x,reach],[78.42,1.69,3.46,x,reach],
      [80.61,1.84,2.94,x,reach],...wrist],skin,0,0,36,([a,y,d])=>{
      const t=roll*s*smooth(87,78,y);
      return [x+(a-x)*cos(t)-(d-reach)*sin(t),y,reach+(d-reach)*cos(t)+(a-x)*sin(t)];
    });
    map=plain;
    if(!bare){
      const pad=(jacket?1.52:loose?1.24:.77)+layer*.19;
      const sleeve=arm.slice(first).map(([y,w,d,x,z],i,a):Row=>[y+pad*max(0,(y-134)/8),w+(i===a.length-1?0:pad),d+(i===a.length-1?0:pad),x,z]);
      const [y,w,d,cx,z]=sleeve[0];
      const linen=under==="linen"&&!jacket;
      if(linen)map=sleeveChart(s);
      sleeve.unshift([y-.6,w-.3,d-.1,cx,z],[y-.2,w+.1,d+.18,cx,z]);
      cloth("sleeve",outer||under);
      loft(sleeve,top,1,linen?.31:.21,36,([a,b,c],t)=>{
        const crumple=(linen?1.2:.49)*bell((b-111)/7);
        const fold=crumple*(.59*cos(1.34*b+t*2)+.43*sin(b*2.15+3*sin(t)));
        return [a+sin(t)*fold,b+.55*crumple*sin(t*3),c+cos(t)*fold];
      });
      if(linen){
        loft([[y-2,w-.14,d,cx,z],[y-1.62,w+.52,d+.65,cx,z],[y-.2,w+.68,d+.81,cx,z],
          [y+1,w+.41,d+.53,cx,z],[y+1.47,w+1,d+.92,cx,z],[y+3.46,w+.55,d+.57,cx,z],[y+4.25,w,d,cx,z]],top,1,.28,36,
          ([a,b,c],t)=>[a,b+1.08*sin(t*2+.4*s)+.35*sin(5*t),c]);
      }else{
        loft([[y-.8,w+.09,d+.27,cx,z],[y+.2,w+.36,d+.43,cx,z],[y+3.46,w+.34,d+.36,cx,z]],tone(top,.92),1,.08,32);
        oval(cx!+s*(w+.45),y+1.46,z!, .33,.57,.58,goldBtn?gold:tone(top,.64),2,12);
      }
      finish();
      map=plain;
    }
    for(let k=0;k<4;k++){
      const dz=-2.44+k*1.61,tip=[70.6,69.18,68.64,69.76][k],width=.69+k*.028;
      const last=hand(holding?-2.79:-.73,tip+(holding?2.17:0),dz+.24);
      line([hand(.27,76.4,dz),hand(.28,74.62,dz),hand(holding?-.27:.14,72.59,dz+.1),
        hand(holding?-1.48:-.16,tip+(holding?1.76:1.12),dz+.21),last],width,skin,0,10);
      oval(...last,width,width*1.05,width,skin,0,10);
      const nail=hand(holding?-2.54:-.16,tip+(holding?2.54:.62),dz+.3);
      oval(...nail,.23,.55,.42,tone(skin,1.12),0,9);
    }
    const last=hand(-1.65,73.21,3.41);
    line([hand(-.21,80.87,1.39),hand(-.15,78.47,2.72),hand(-.73,76,3.81),last],.93,skin,0,11);
    oval(...last,.91,.94,.92,skin,0,10);
  }
  part="bag";side=1;
  if(has("basket")){
    const straw=dye("basket"),x=hands+.87;
    loft([[42,5.63,10,x,6.45],[43.22,6.23,11.43,x,6.45],[54,8.35,15,x,6.45],[60,8.61,15.87,x,6.45]],straw,4,.09);
    oval(x,59.77,6.45,8.5,.51,15.66,tone(straw,.44),4,36);
    line(Array.from({length:33},(_,i):Vec=>[x+8.7*sin(tau*i/32),60,6.45+15.93*cos(tau*i/32)]),.62,tone(straw,.81));
    for(const s of [-1,1])line([[x+5.7*s,59,-5],[x+2.6*s,67,0],[x-.88,73.06,7],[x-.76,72.24,12],[x+2.6*s,66,16],[x+5.7*s,59,18]],.71,tone(straw,.72));
  }
  return {legs,mapping:new Float32Array(mapping),vertices:new Float32Array(data),indices:new Uint32Array(indices),sheets};
}
