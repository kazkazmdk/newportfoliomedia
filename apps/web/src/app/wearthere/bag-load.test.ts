import {describe,it,expect} from "vitest";
import {bagLoad} from "./bag-load";
const sneakers={id:"sneakers",weight_kg:.7,volume_l:4.5};
const tee={id:"tee",weight_kg:.18,volume_l:1.2};
describe("WearThere · chaussures portées",()=>{
  it("soustrait une paire même si deux sont sélectionnées",()=>{
    expect(bagLoad([sneakers,tee],()=>2,"sneakers")).toEqual({kg:1.06,litres:6.9,packed:3,worn:sneakers});
  });
  it("ignore une paire retirée et refuse une pièce qui n’est pas une paire",()=>{
    expect(bagLoad([tee],()=>1,"sneakers").kg).toBe(.18);
    expect(bagLoad([tee],()=>1,"tee").packed).toBe(1);
    expect(bagLoad([sneakers],()=>1,"sneakers").litres).toBe(0);
  });
});
