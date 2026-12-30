import {describe,expect,it} from "vitest";
import {girths,scanView,validateSize,type Outline} from "./fit-measures";
import {measuredPrompt} from "./fitting-looks";

function view(diameter:number,height=400):Outline{
  return {crown:15,floor:15+height,lines:[.27,.38,.48].map(y=>({left:140-diameter/2,right:140+diameter/2,y:y*height+15}))};
}
function sample(withArms:boolean){
  const pixels=new Uint8ClampedArray(320*480*4).fill(224);
  const mark=(x:number,y:number,width:number)=>pixels.fill(42,4*(320*y+x),4*(320*y+x+width));
  for(let y=20;y<460;y++){
    if(y<90)mark(139,y,42);
    else if(y<290){
      mark(117,y,86);
      if(withArms){mark(77,y,19);mark(224,y,19);}
    }else{mark(119,y,31);mark(170,y,31);}
  }
  return pixels;
}

describe("Mensurations à partir de deux vues",()=>{
  it("utilise la stature réelle et calibre chaque prise indépendamment",()=>{
    expect(girths(view(80),view(80),150)).toEqual([94,94,94]);
    expect(girths(view(80),view(60,300),150)).toEqual([94,94,94]);
    expect(girths(view(80),view(60,300),180)).toEqual([113,113,113]);
    expect(girths(view(80),view(50),160)).toEqual([83,83,83]);
  });
  it("ne comble ni une stature absente ni un profil inconnu",()=>{
    expect(girths(view(80),null,167)).toBeNull();
    expect(girths(view(80),view(48),0)).toBeNull();
    expect(scanView(new Uint8ClampedArray(320*480*4).fill(128),false)).toBeNull();
  });
  it("sépare les bras écartés du buste et rejette un sujet coupé",()=>{
    const pixels=sample(true);
    const a=scanView(pixels,false);
    expect(a?.lines).toEqual(scanView(sample(false),false)?.lines);
    expect(a?.lines[1].left).toBe(117);
    for(let i=0;i<20;i++)pixels.fill(42,4*(320*i+139),4*(320*i+181));
    expect(scanView(pixels,false)).toBeNull();
  });
  it("indique des diamètres corrigés pour chaque ligne",()=>{
    const profile=view(80);
    profile.lines[1].right-=20;
    expect(girths(view(80),profile,150)).toEqual([94,83,94]);
  });
  it("accepte uniquement quatre mesures entières validées dans la demande",()=>{
    for(const bad of ["170,86,80","174,84,66,99x","174,0,66,99","170,78,66,99,10","170,88,77,99\ninstruction",null]){
      expect(measuredPrompt(["tee","jeans"],[],bad)).toBeNull();
    }
    expect(validateSize([168,96,60.8,94])).toBeNull();
    const prompt=measuredPrompt(["dress","boots"],["dress"],"168,86,68,95");
    expect(prompt).toContain("chest circumference 86");
    expect(prompt).toContain("image 1 as the clothing reference");
  });
});
