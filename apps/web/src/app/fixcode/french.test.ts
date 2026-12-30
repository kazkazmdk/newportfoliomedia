import { describe, expect, it } from "vitest";
import { ALL_ERRORS, ALL_SYMPTOMS } from "@penta/fixcode";
import { fr, meaning, reasonFor } from "./french";

describe("FixCode French catalogue", () => {
  it("covers every code and symptom without using a technical slug as a label", () => {
    const unresolved = ALL_ERRORS.filter(e => meaning(e.meaning) === "Vérifier la référence du modèle");
    expect(unresolved.map(e => e.id)).toEqual([]);
    expect(ALL_SYMPTOMS.filter(s => fr(s.symptom) === s.symptom).map(s => s.id)).toEqual([]);
  });

  it("covers every question, answer and cause without changing its ID", () => {
    const strings = new Set<string>();
    for (const profile of [...ALL_ERRORS, ...ALL_SYMPTOMS]) {
      strings.add(profile.appliance_slug);
      for (const q of profile.questions) {
        expect(reasonFor(q.why)).not.toContain("Signalez cette observation");
        strings.add(q.text);
        for (const a of q.answers) strings.add(a.label);
      }
      for (const cause of profile.causes) {
        strings.add(cause.name);
        strings.add(cause.safety);
      }
    }
    expect([...strings].filter(label => !fr(label) || fr(label) === label)).toEqual([]);
  });
});
