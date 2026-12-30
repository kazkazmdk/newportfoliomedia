import {describe,it,expect} from "vitest";
import {convertPressure} from "./pressure";
describe("AutoSpec · unités de pression",()=>{
  it("convertit la virgule française et les pressions anglo-saxonnes",()=>{
    expect(convertPressure("2,3","bar")?.psi).toBeCloseTo(33.36,2);
    expect(convertPressure("230","kPa")?.bar).toBe(2.3);
    expect(convertPressure("32","psi")?.kPa).toBeCloseTo(220.63,2);
  });
  it("ne complète pas un relevé ambigu",()=>{
    for(const entry of ["", "2 bar","2.","3,2,4","-1","1e2","0","230"])expect(convertPressure(entry,"bar")).toBe(null);
  });
});
