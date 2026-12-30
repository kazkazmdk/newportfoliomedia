import { describe, expect, it } from "vitest";
import { romeLooks, romeSelection } from "./rome-pieces";

describe("WearThere · de la tenue à la valise", () => {
  it("compte la chemise une fois, même si elle apparaît dans deux tenues", () => {
    const pieces = romeSelection("rome",7,"linen,silk,unknown,linen");
    expect(pieces.map(p=>p.id)).toEqual(["linen","silk"]);
  });
  it("ne reporte pas les tenues sur un autre voyage", () => {
    expect(romeSelection("rome",1,"linen")).toEqual([]);
    expect(romeSelection("lisbon",7,"linen")).toEqual([]);
  });
  it("propose une tenue cohérente pour chaque sortie", () => {
    const both = romeLooks(["tee","linen","skirt","jeans","sandals","sneakers","basket","silk","dress"]);
    expect(both.day).toEqual(["linen","skirt","sneakers","basket"]);
    expect(both.evening).toEqual(["dress","silk","sandals"]);
    expect(romeLooks(["tee","jeans","sneakers"]).evening).toEqual(["tee","jeans","sneakers"]);
  });
});
