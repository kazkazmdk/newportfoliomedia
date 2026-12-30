import { CABLES, type CableProfile } from "@penta/chargematch";
// A hypothetical 5 A cable, kept separate from the verified catalogue.
export const testCable: CableProfile = {
  id: "simulation:100w", slug: "simulation-100w", name: "USB-C 100 W",
  max_volts: 20, max_watts: 100, connector: "USB-C to USB-C", e_marker: true, tag: "UNKNOWN",
};
export const baseline = CABLES.find(c => c.slug === "apple-usbc-60w")!;
export const options = [testCable, ...CABLES];
