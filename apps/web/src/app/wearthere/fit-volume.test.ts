import {describe,expect,it} from "vitest";
import {type Capture,dimensions,fittedHeight,reconstruct,section} from "./fit-volume";
import {type Outline} from "./fit-measures";
import {initialStyle,dressMesh} from "./dress-mesh";
import {clothSolver} from "./dress-cloth";

const size={height:164,chest:92,waist:74,hips:99};
function frame(width:number,height=420):Outline{
  return {crown:15,floor:15+height,lines:[.27,.39,.48].map(y=>({left:160-width/2,right:160+width/2,y:y*height+15}))};
}
function view(head:number,body:number):Capture{
  const data=new Uint8ClampedArray(320*480*4).fill(222);
  const mark=(x:number,y:number,n:number)=>data.fill(65,4*(320*y+x),4*(320*y+x+n));
  for(let y=15;y<436;y++){
    const width=y<82?head:body;
    if(y>=301){
      mark(106,y,24);mark(189,y,22);
    }else{
      mark(160-width/2,y,width);
      if(y>118&&y<217){mark(77,y,19);mark(223,y,19);}
    }
  }
  return {data,outline:frame(body),inset:0};
}

describe("Volume issu de deux vues",()=>{
  it("conserve le rapport des diamètres et le tour corrigé, quelle que soit la distance",()=>{
    const front=frame(96),side=frame(48,315);
    const section1=section(front,side,1,size);
    const {width,depth}=section1;
    expect(width/depth).toBeCloseTo(1.5);
    const atDistance=section(front,frame(64),1,size);
    expect(width).toBeCloseTo(atDistance.width,8);
    expect(depth).toBeCloseTo(atDistance.depth,8);
    expect(section1.level).toBeCloseTo(atDistance.level,8);
    const a=width*size.height/340,b=depth*size.height/340;
    expect(Math.PI*(3*(a+b)-Math.sqrt((3*a+b)*(a+3*b)))).toBeCloseTo(74);
    const change=section(front,side,1,{...size,waist:111});
    expect(change.depth/depth).toBeCloseTo(1.5);
    expect(change.width/width).toBeCloseTo(1.5);
  });
  it("aligne le vêtement aux hauteurs observées et refuse les repères croisés",()=>{
    const front=frame(84),side=frame(62);
    const {levels}=dimensions(front,side,size,38);
    expect(fittedHeight(103,levels)).toBeCloseTo(.61*170);
    expect(fittedHeight(126,levels)).toBeCloseTo(.73*170);
    front.lines[2].y=30;
    expect(()=>dimensions(front,side,size,38)).toThrow(/repères/);
  });
  it("suit la profondeur du profil, ses coordonnées et les segments visibles",()=>{
    const front=view(40,84),side=view(56,60);
    const a=reconstruct(front,side,size);
    const b=reconstruct(front,view(44,60),size,true);
    expect(a.shape.calf).toBeCloseTo(11.5*170/420);
    expect(a.shape.arm).toBeCloseTo(9.5*170/420);
    expect(a.vertex(0,.5).point[2]).toBeGreaterThan(b.vertex(0,.5).point[2]);
    expect(a.vertex(0,.5).uv[4]).toBe(0);
    expect(a.vertex(.25,.5).uv[4]).toBe(1);
    expect(a.facing).toBe(-b.facing);
    front.data.fill(128);
    expect(()=>reconstruct(front,side,size)).toThrow(/Contours/);
  });
  it("emploie les projections personnelles et garde les valeurs finies dans le vent",()=>{
    const scan={...reconstruct(view(40,84),view(56,60),size),
      cloth:{linen:{slot:0,color:"#603188"}},atlas:{} as HTMLCanvasElement};
    const mesh=dressMesh(["linen","skirt","sandals"],scan.shape,initialStyle,false,1,scan);
    const groups=new Set<number>();
    for(let i=5;i<mesh.mapping.length;i+=6)groups.add(mesh.mapping[i]);
    expect(groups.has(7)).toBe(true);
    expect(groups.has(8)).toBe(true);
    expect(groups.has(6)).toBe(false);
    const cloth=clothSolver(mesh,"auto");
    for(let i=0;i<5;i++)cloth.tick(.05,5,10,1);
    expect(mesh.vertices.every(Number.isFinite)).toBe(true);
    expect(mesh.mapping.every(Number.isFinite)).toBe(true);
  });
});
