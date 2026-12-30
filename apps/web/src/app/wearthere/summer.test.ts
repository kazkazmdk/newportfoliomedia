import {describe,it,expect} from "vitest";
import {capsuleFor, DESTINATIONS} from "@penta/wearthere";
describe("WearThere · tenues d’été",()=>{
  it("évite les couches d’hiver à Tokyo et Singapour par temps chaud",()=>{
    for(const slug of ["tokyo","singapore"]){
      const city=DESTINATIONS.find(d=>d.slug===slug)!;
      const pack=capsuleFor(city,7,"classic");
      const ids=pack.pieces.map(p=>p.id);
      expect(ids).toContain("raincoat");
      expect(ids).not.toContain("boots");
      expect(ids).not.toContain("knit");
    }
  });
  it("propose un chapeau à Rome en juillet et garde la maille pour les nuits fraîches",()=>{
    const rome=DESTINATIONS.find(d=>d.slug==="rome")!;
    for (const style of ["classic","casual","business","streetwear"] as const) {
      const ids=capsuleFor(rome,7,style).pieces.map(p=>p.id);
      expect(ids).toContain("sunhat");
      expect(ids).not.toContain("knit");
      expect(ids).not.toContain("hoodie");
    }
    const winter=capsuleFor(rome,1,"classic").pieces.map(p=>p.id);
    expect(winter).toContain("knit");
    expect(winter).not.toContain("sunhat");
  });
});
