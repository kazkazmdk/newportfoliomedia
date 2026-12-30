import {describe,it,expect} from "vitest";
import {getError,diagnose,initialState} from "@penta/fixcode";
import {findGuides} from "./find-code";

describe("FixCode · lave-linge Samsung",()=>{
  const washer=(code:string)=>getError("samsung","washer",code)!;
  it("distingue Ub de UC et réserve les contrôles électriques à un professionnel",()=>{
    expect(washer("Ub").meaning).toContain("Unbalanced");
    expect(washer("UC").meaning).toContain("supply voltage");
    for(const code of ["UC","8E","AE"]){
      const p=washer(code);
      expect(diagnose(p,initialState(p)).self_service_blocked).toBe(true);
      expect(p.questions.length).toBe(0);
    }
  });
  it("sépare la vidange du contrôle de niveau",()=>{
    expect(washer("E2").meaning).toContain("drainage");
    expect(washer("E7").meaning).toContain("level sensor");
  });
  const entries=[{code:"4C2",text:"Température de l’eau",href:"a"},{code:"4C",text:"Arrivée d’eau",href:"b"},
    {code:"",text:"Verrouillage",href:"c",observation:"door-wont-lock"},{code:"",text:"Vidange",href:"d",observation:"not-draining"}];
  it("donne priorité au code entier et accepte les espaces",()=>{
    expect(findGuides(entries," 4 c ").map(e=>e.code)).toEqual(["4C"]);
    expect(findGuides(entries,"arrivee d’eau")[0].href).toBe("b");
  });
  it("accepte des symptômes en français courant",()=>{
    expect(findGuides(entries,"porte bloquée")[0].href).toBe("c");
    expect(findGuides(entries,"eau dans la cuve")[0].href).toBe("d");
  });
});
