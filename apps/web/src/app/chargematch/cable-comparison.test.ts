import {describe,it,expect} from "vitest";
import {CHARGERS,DEVICES} from "@penta/chargematch";
import {compareCables} from "./cable-comparison";
describe("ChargeMatch · conserver le port dans la comparaison",()=>{
  const laptop=DEVICES.find(d=>d.slug==="macbook-air-15-m3")!;
  const block=CHARGERS.find(c=>c.slug==="apple-70w")!;
  it("montre le gain sur 70 W et le plateau au-delà",()=>{
    expect(compareCables(laptop,block,"c1",["c1"]).map(q=>q.watts)).toEqual([60,70,70]);
  });
  it("ne compare pas des câbles USB-C sur un galet ou un port USB-A",()=>{
    expect(compareCables(DEVICES.find(d=>d.slug==="apple-watch")!,block,"c1",["c1"])).toEqual([]);
    expect(compareCables(laptop,block,"a1",["a1"])).toEqual([]);
  });
});
