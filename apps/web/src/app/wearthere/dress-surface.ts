// Rest-space material coordinates on the front, back and side of the garment.
// Each chart contains two UV pairs, a crossfade weight and a surface index.
type Triple=[number,number,number];
export type Chart=[number,number,number,number,number,number];
export type Mapping=(point:Triple,u:number,v:number)=>Chart;
const {sin,cos,min,max,abs,PI}=Math;
const clamp=(x:number,lo=0,hi=1)=>max(lo,min(hi,x));
const tau=PI*2;
export const smooth=(a:number,b:number,q:number)=>{const t=clamp((q-a)/(b-a));return t*t*(3-2*t);};
const single=(x:number,y:number,group:number):Chart=>[x,y,x,y,0,group];
export const plain:Mapping=()=>[0,0,0,0,0,0];
export const faceChart:Mapping=([x,y,z])=>[x,y,z,0,0,6];
function sample(rows:number[][],y:number){
  let i=1;
  while(i<rows.length-1 && y>rows[i][0])i++;
  const a=rows[i-1],b=rows[i],q=clamp((y-a[0])/(b[0]-a[0]));
  return a.map((v,k)=>v+q*(b[k]-v));
}
// Horizontal limits measured at the seams. Keep the sleeve out of the blouse
// and the hands out of the skirt, even as the user changes body proportions.
const shirt=[
  [104,468,75,77],[108,446,90,75],[114,405,85,75],[124,345,86,80],
  [132,293,92,93],[139,258,104,101],[142,243,79,77],[145,225,47,44],
];
export const blouseChart:Mapping=([,y],u)=>{
  const t=u*tau,c=cos(t),s=sin(t),[,h,w,b]=sample(shirt,y);
  const opening=46*smooth(125,142,y);
  const x=c>=0?233+(u<.5?1:-1)*opening+s*(w-opening):1033-s*b;
  const edge=smooth(.6,.12,abs(c));
  // The side panel alongside the underarm is a continuation of shirt linen.
  return [x,h,175+c*23,min(450,h+8),edge,2];
};
const sleeves=[[101,483,351,26],[104,464,349,26],[109,434,349,23],[116,386,347,16],[124,340,344,18],[131,295,339,19],[136,272,329,15],[142,249,308,7]];
export const sleeveChart=(side:number):Mapping=>([,y],u)=>{
  const [,h,x,w]=sample(sleeves,y),t=side*u*tau;
  const a=sin(t);
  const front=x+a*w, back=1142+a*w;
  return [front,h,back,min(h+7,484),smooth(.14,-.4,cos(t))*.55,2];
};
export const skirtChart:Mapping=([,y],u)=>{
  const t=u*tau,a=sin(t),c=cos(t),q=clamp((101-y)/70);
  const w=75+69*Math.pow(q,.63)-14*Math.exp(-(((q-.41)/.13)**2));
  const front=229+w*a,back=1032-w*a;
  const side=616+82*c-12*q;
  const top=c>0?498:491;
  return [c>=0?front:back,top+(1002-top)*q,side,498+q*480,smooth(.7,.12,abs(c)),3];
};
const hairline=[[0,1038,14],[.1,1038,47],[.2,1035,62],[.32,1032,68],[.45,1031,70],[.64,1030,78],[.83,1028,71],[1,1031,68]];
export const hairChart:Mapping=([x,y,z])=>{
  const [,center,width]=sample(hairline,clamp((171.5-y)/30.6));
  const h=clamp(23+(171.4-y)*6.37,30,216);
  const backX=center-clamp(x/13,-1,1)*width;
  const sideX=565+3.46*z+5*sin(.54*x+.26*y)-4*cos(.44*z+.35*y);
  return [backX,h,sideX,h+3*sin(.61*x+.31*z),smooth(5,9,abs(x))*smooth(167,159,y)*smooth(-9,0,z),1];
};
export const forearmChart:Mapping=([,y],u)=>{
  const h=clamp((104-y)/21);
  const x=102-13*h;
  return single(x+sin(tau*u)*(18-6*h),485+h*124,4);
};
export const shinChart:Mapping=([,y],u)=>{
  const h=clamp((35-y)/25);
  return single(255-h*17+sin(tau*u)*(20-h*7),1036+h*120,4);
};
export const neckChart:Mapping=([x,y])=>single(229+32*Math.tanh(x*.14),clamp(221+(146-y)*3.54,201,267),4);

export type Part="head"|"torso"|"legs"|"arm"|"bag";
// Shift the pelvis over the supporting leg, counter-tilt the shoulder line and
// incline the head locally. The cloth grid is built after this transformation.
export function stance(p:Triple,part:Part,side:number):Triple{
  const [x,y,z]=p;
  const hip=Math.exp(-(((y-89)/33)**2));
  const top=smooth(96,139,y);
  const waist=1.94*hip;
  const tilt=.046*hip-.047*top;
  let px=x+waist-.96*top,pz=z+1.25*top;
  let py=y+tilt*x;
  if(part==="head"){
    const q=smooth(142,153,y);
    px+=q*((y-149)*.067-.076*z);
    pz+=q*(.076*x+.32);
    py+=q*(.021*x+.022*z);
  }else if(part==="legs"){
    const free=side<0;
    const foot=smooth(81,8,y);
    const bend=Math.exp(-(((y-48)/22)**2));
    px+=foot*(free?-5.75:-5.05)+bend*(free?-2.3:-1.6);
    pz+=foot*(free?9.8:-6.3)+bend*(free?4.7:1.32);
    const toe=smooth(20,7,y)*side*(free?.295:.14);
    px+=sin(toe)*(z-side*3.4);
    pz+=(cos(toe)-1)*(z-side*3.4);
  }else if(part==="arm"||part==="bag"){
    const hand=part==="bag"?1:smooth(120,80,y);
    const q=part==="bag"?72:max(72,y);
    const center=1.52*smooth(133,91,q)-.96*top;
    px=x+center+hand*(side<0?-.95:.52);
    py=y+(.046*Math.exp(-(((q-89)/33)**2))-.047*top)*x;
    pz+=hand*(side>0?1.54:2.31);
  }
  return [px,py,pz];
}
