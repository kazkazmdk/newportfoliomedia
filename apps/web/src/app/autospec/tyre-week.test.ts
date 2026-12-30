import {describe,it,expect} from "vitest";
import {readDot} from "./tyre-week";
describe("AutoSpec · marquage DOT",()=>{
  const now=new Date("2026-07-14T12:00Z");
  it("lit les semaines commençant par zéro",()=>{
    expect(readDot("0308",now)).toContain("Semaine 3 de 2008");
  });
  it("écarte les marquages impossibles",()=>{
    expect(readDot("0023",now)).toContain("01 à 53");
    expect(readDot("5422",now)).toContain("01 à 53");
    expect(readDot("0429",now)).toContain("future");
    expect(readDot("42a2",now)).toContain("quatre chiffres");
  });
});
