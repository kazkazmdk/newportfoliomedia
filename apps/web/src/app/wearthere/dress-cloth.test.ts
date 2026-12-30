import {describe,expect,it} from "vitest";
import {dressMesh,standard,initialStyle} from "./dress-mesh";
import {clothSolver,type Material} from "./dress-cloth";
import {aligned,faceAxes,type Landmarks} from "./dress-portrait";

describe("WearThere · tissus",()=>{
  function exercise(material:Material){
    const mesh=dressMesh(["linen","skirt","basket","sandals"],standard,initialStyle,true);
    const panel=mesh.sheets.find(p=>p.kind==="skirt")!;
    const original=mesh.vertices.slice();
    const simulation=clothSolver(mesh,material);
    let distance=0;
    for(let i=0;i<30;i++){
      simulation.tick(1/30,5,0);
      for(let j=panel.start;j<panel.start+panel.columns;j++)distance+=Math.abs(mesh.vertices[j*10]-original[j*10]);
    }
    const waist=(panel.end-panel.columns)*10;
    expect(mesh.vertices[waist]).toBe(original[waist]);
    expect(mesh.vertices[waist+1]).toBe(original[waist+1]);
    expect(mesh.vertices[waist+2]).toBe(original[waist+2]);
    expect(mesh.vertices.every(Number.isFinite)).toBe(true);
    simulation.reset();
    expect(mesh.vertices.every((v,i)=>v===original[i])).toBe(true);
    return distance;
  }
  it("la jupe reste attachée à la taille et la soie se déplace davantage que la laine",()=>{
    const wool=exercise("wool");
    expect(wool).toBeGreaterThan(0);
    expect(exercise("silk")).toBeGreaterThan(wool);
  });
  it("le vent et la rotation déforment le tissu sans déplacer la tête",()=>{
    for(const items of ["tee shorts sunhat sneakers","dress silk sandals","shirt knit jeans wool-coat boots","tee jeans raincoat sneakers"]){
      const mesh=dressMesh(items.split(" "),standard,initialStyle,true);
      const initial=mesh.vertices.slice();
      const model=clothSolver(mesh);
      model.tick(4,5,-12);
      expect(mesh.vertices.every(Number.isFinite)).toBe(true);
      expect(mesh.vertices.some((x,i)=>i%10===0&&Math.abs(initial[i]-x)>.12)).toBe(true);
      expect(mesh.vertices.every((x,i)=>initial[i-i%10+9]!==5||initial[i]===x)).toBe(true);
      expect(mesh.vertices.every((x,i)=>i%10>2||Math.abs(x-initial[i])<=17.01)).toBe(true);
    }
  });
  it("la subdivision en pas fixes produit le même état",()=>{
    const a=dressMesh(["linen","skirt","sandals"],standard,initialStyle);
    const b=dressMesh(["linen","skirt","sandals"],standard,initialStyle);
    const x=clothSolver(a),y=clothSolver(b);
    for(let i=0;i<6;i++)x.tick(1/60,4,0);
    for(let i=0;i<3;i++)y.tick(1/30,4,0);
    expect(a.vertices.every((v,i)=>v===b.vertices[i])).toBe(true);
  });
});
describe("WearThere · portrait",()=>{
  it("projette les deux pupilles et le menton même si la prise est inclinée",()=>{
    const marks:Landmarks=[[208,216],[398,239],[284,541]];
    expect(aligned(marks)).toBe(true);
    const [u,v,x,y,a,b]=faceAxes(marks);
    expect(640*(u-2.97*x)).toBeCloseTo(208);
    expect(640*(v+2.97*y)).toBeCloseTo(239);
    expect(640*(u+9.38*a)).toBeCloseTo(284);
    expect(640*(v+9.38*b)).toBeCloseTo(541);
    expect(aligned([marks[0],marks[0],marks[2]])).toBe(false);
    expect(aligned([marks[1],marks[0],marks[2]])).toBe(false);
  });
});
