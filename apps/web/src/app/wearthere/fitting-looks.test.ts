import {describe,it,expect} from "vitest";
import {fittingPrompt,moments,outfitAt} from "./fitting-looks";

describe("WearThere · cabine d’essayage",()=>{
  it("habille la personne pour chaque moment, même en dehors de la saison",()=>{
    for(const climate of [[-12,-6],[1,10],[14,23],[20,31],[26,34]]){
      for(const i of moments.keys()){
        const {items}=outfitAt(climate[0],climate[1],i,["shirt","boots","knit"]);
        expect(fittingPrompt(items,[])).toContain("fully dressed");
        expect(items.includes("raincoat")).toBe(i===2);
        if(climate[1]<8 && i!==2)expect(items).toContain("wool-coat");
      }
    }
  });
  it("sépare le matin, la journée et le dîner",()=>{
    const combos=moments.map((_,i)=>outfitAt(1,10,i,["shirt","boots"]).items.join(","));
    expect(new Set(combos).size).toBe(4);
    expect(outfitAt(20,31,3,[],true).items).toEqual(["dress","silk","sandals"]);
  });
  it("associe chaque photo à la bonne pièce",()=>{
    const prompt=fittingPrompt(["tee","jeans","overshirt","sneakers"],["jeans","tee"]);
    expect(prompt).toContain("image 1 as the clothing reference for the dark blue");
    expect(prompt).toContain("image 2 as the clothing reference for the white crew");
  });
  it("rejette les instructions libres, doublons, références hors tenue et tenues incomplètes",()=>{
    for(const data of [["tee","tee","jeans"],["tee","jeans","arbitrary text"],["tee","jeans","constructor"],["boots","tee"],["trousers","boots"]])expect(fittingPrompt(data,[])).toBeNull();
    expect(fittingPrompt(["tee","jeans"],["boots"])).toBeNull();
    expect(fittingPrompt(["tee","jeans","sneakers","knit"],["tee","jeans","sneakers","knit"])).toBeNull();
  });
});
