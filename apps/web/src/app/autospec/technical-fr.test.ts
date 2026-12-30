import { describe, expect, it } from "vitest";
import { VEHICLES, fitmentScopeOf } from "@penta/autospec";
import { dimensions, precision, readingNotes, technicalLabel } from "./technical-fr";

describe("AutoSpec technical copy", () => {
  it("covers the dimensions and reading notes for every vehicle", () => {
    for (const vehicle of VEHICLES) {
      const scope = fitmentScopeOf(vehicle);
      expect(precision[scope.confidence]).toBeTruthy();
      for (const field of scope.requiredDimensions) expect(dimensions[field]).toBeTruthy();
      for (const issue of vehicle.issues) {
        expect(readingNotes.get(issue.id)?.title).toBeTruthy();
        expect(readingNotes.get(issue.id)?.body).toBeTruthy();
      }
    }
  });
  it("translates instructions without losing ratings and standards", () => {
    expect(technicalLabel("0W-30 or 5W-30 meeting LL-04")).toBe("0W-30 ou 5W-30 conforme à LL-04");
    expect(technicalLabel("12V lithium (vehicle-specific)")).toBe("12 V lithium · selon la version");
    expect(technicalLabel("WSS-M2C948-B / Ford spec")).toBe("WSS-M2C948-B / norme Ford");
  });
});
