import {describe,expect,it} from "vitest";
import {dressMesh,initialStyle,standard} from "./dress-mesh";
import {clothSolver} from "./dress-cloth";
import {stance} from "./dress-surface";

describe("WearThere · matières et posture",()=>{
  it("sépare le portrait et les références de tissu, peau et cheveux",()=>{
    const {vertices,mapping}=dressMesh(["linen","skirt","basket","sandals"],standard,initialStyle,true);
    expect(mapping.length).toBe(vertices.length/10*6);
    expect(mapping.every(Number.isFinite)).toBe(true);
    const groups=new Set<number>();
    let outside=0;
    for(let i=0;i<mapping.length;i+=6){
      const group=mapping[i+5];
      groups.add(group);
      if(group===6)continue;
      for(let j=0;j<4;j++)if(mapping[i+j]<0 || mapping[i+j]>=1254)outside++;
      if(mapping[i+4]<0 || mapping[i+4]>1)outside++;
    }
    expect(outside).toBe(0);
    expect([...groups].sort()).toEqual([0,1,2,3,4,6]);
  });
  it("garde la texture ancrée aux mêmes sommets quand le tissu bouge",()=>{
    const mesh=dressMesh(["linen","skirt","sandals"],standard,initialStyle);
    const initial=mesh.mapping.slice();
    const cloth=clothSolver(mesh);
    cloth.tick(.09,5,12);
    expect(mesh.mapping.every((n,i)=>n===initial[i])).toBe(true);
  });
  it("pose les deux pieds au sol avec un appui avancé",()=>{
    const left=stance([-7,0,-3.4],"legs",-1);
    const right=stance([10,0,3.4],"legs",1);
    expect(left[1]).toBeCloseTo(0,2);
    expect(right[1]).toBeCloseTo(0,2);
    expect(left[2]-right[2]).toBeGreaterThan(6);
  });
});

it("garde les plis de la jupe et de la robe devant le genou avancé, même en rafale",()=>{
  for(const look of ["skirt","dress"]){
    for(const shape of [standard,{...standard,hips:30,hipSide:19}]){
      const mesh=dressMesh([look,"sandals"],shape,initialStyle,true);
      const skirt=mesh.sheets.find(s=>s.kind==="skirt")!;
      const fabric=clothSolver(mesh);
      let minimum=Infinity;
      for(let f=0;f<28;f++){
        fabric.tick(.1,f<14?5:8,f<14?0:-14);
        for(let i=0;i<skirt.columns*skirt.rows;i++){
          const margin=mesh.legs!.clearance(i%skirt.columns,mesh.vertices,(skirt.start+i)*10);
          minimum=Math.min(minimum,margin);
        }
      }
      expect(minimum).toBeGreaterThan(1);
    }
  }
});
