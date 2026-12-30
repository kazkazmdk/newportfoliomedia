import {VEHICLES, getVehicle, vehicleUrl} from "@penta/autospec";
import {ALL_ERRORS, getError} from "@penta/fixcode";
import {describe,expect,it} from "vitest";
import {allocate, getDevice, getCharger, powerChain} from "@penta/chargematch";
import {getRoute, ROUTES, compareRoute, railSource} from "@penta/tripcost";
import {DESTINATIONS, MONTHS, resolveWearPeriod} from "@penta/wearthere";
import {baseline, testCable} from "../apps/web/src/app/chargematch/cables";

describe("Public catalogue continuity", () => {
  it("preserves each distinct vehicle through its public path and garage lookup", () => {
    expect(new Set(VEHICLES.map(car=>vehicleUrl(car))).size).toBe(VEHICLES.length);
    for(const car of VEHICLES) {
      expect(getVehicle(car.make_slug,car.model_slug,car.generation_slug,car.variant_slug)?.id).toBe(car.id);
    }
  });
  it("recovers every appliance code even when spaces are missing or added", () => {
    for(const item of ALL_ERRORS) {
      expect(getError(item.brand_slug,item.appliance_slug,item.code_slug)?.id).toBe(item.id);
      expect(getError(item.brand_slug,item.appliance_slug,item.code.replace(/\s/g,"").split("").join(" "))?.id).toBe(item.id);
    }
  });
  it("uses the requested calendar month even for consolidated city pages", () => {
    const invalid = DESTINATIONS.flatMap(city => MONTHS.filter((slug,i) =>
      resolveWearPeriod(city,slug)?.representativeMonth !== i+1
    ).map(slug=>[city.slug,slug]));
    expect(invalid).toEqual([]);
  });
  it("does not simulate a USB-C input for a mains desktop", () => {
    expect(getDevice("mac-mini-m4")).toBeUndefined();
  });
  it("distinguishes the default cable from a 100 W simulation on C2", () => {
    const pair = {device:getDevice("macbook-air-13-m3")!,charger:getCharger("anker-100w-2c")!,selectedPort:"c2",usedPorts:["c2"]};
    expect(allocate(pair.charger,["c2"]).ports).toEqual(["c2"]);
    expect(powerChain({...pair,cable:baseline}).watts).toBe(60);
    expect(powerChain({...pair,cable:testCable}).watts).toBe(70);
  });
  it("keeps the identity of reverse estimates while using the documented direction", () => {
    const reverses = ROUTES.filter(r=>r.reverse_estimate);
    expect(reverses.length).toBeGreaterThan(0);
    for(const route of reverses) {
      const other = getRoute(route.to.slug,route.from.slug)!;
      expect(route.id).not.toBe(other.id);
      expect(route.compare_only).toBe(true);
      expect(route.km).toBe(other.km);
      const timetable=railSource(route);
      // A published direction-specific average takes precedence over a reverse estimate.
      expect(route.train_minutes).toBe(timetable?.minutes ?? other.train_minutes);
      const reverseModes=compareRoute(other,2).modes;
      for (const quote of compareRoute(route,2).modes) {
        const reverse=reverseModes.find(m=>m.mode===quote.mode)!;
        expect(quote.minutes_door).toBe(quote.mode==="train" && timetable
          ? timetable.minutes+40+timetable.checkin
          : reverse.minutes_door);
      }
    }
  });
});
