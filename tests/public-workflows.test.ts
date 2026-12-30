import {describe,it,expect} from "vitest";
import {getDevice,getCharger,CHARGERS,DEVICES} from "@penta/chargematch";
import {getRoute,compareRoute} from "@penta/tripcost";
import {getError,diagnose,initialState} from "@penta/fixcode";
import {climateForStay,DESTINATIONS,AIRLINES,airlineFit} from "@penta/wearthere";
import {kmUntilNextFromLast} from "@penta/autospec";
import {planPorts} from "../apps/web/src/app/chargematch/port-plan";
import {baseline,testCable} from "../apps/web/src/app/chargematch/cables";
import {budgetParams,tripBudget,travelTiming} from "../apps/web/src/app/tripcost/components/budget";

describe("Cross-page decision tools",()=>{
  it("keeps missed oil changes overdue, even when a scheduled interval passes",()=>{
    expect(kmUntilNextFromLast(45000,20000,12000)).toBe(0);
    expect(kmUntilNextFromLast(40000,40000,12000)).toBe(12000);
    expect(kmUntilNextFromLast(41000,42000,12000)).toBeNull();
  });
  it("preserves overrides and never changes the reference fare",()=>{
    const route=getRoute("paris","lyon")!;
    const original=route.train_eur_pp;
    const search=new URLSearchParams("train=30.5&return=1&tolls=0&parking=14.75&fuel=2.1&wear=1");
    const adjusted=tripBudget(route,search);
    expect(budgetParams(search).get("return")).toBe("1");
    expect(compareRoute(adjusted,2).modes.find(m=>m.mode==="train")?.cash_eur).toBe(61);
    const train=compareRoute(adjusted,3).modes.find(m=>m.mode==="train")!;
    expect(train.cash_eur * 2).toBe(183);
    expect(train.per_person_cash).toBe(30.5);
    expect(route.train_eur_pp).toBe(original);
    expect(adjusted.parking_eur).toBe(14.75);
    expect(adjusted.tolls_eur).toBe(0);
    expect(tripBudget(route,new URLSearchParams("train=-12&fuel=Infinity")).fuel_eur_per_l).toBe(route.fuel_eur_per_l);
  });
  it("uses the full range of monthly normals across New Year",()=>{
    const dest=DESTINATIONS.find(d=>d.slug==="sydney")!;
    const normal=climateForStay(dest,"2027-12-29","2028-01-03");
    expect(normal.tmin_c).toBe(Math.min(dest.climate[11].tmin_c,dest.climate[0].tmin_c));
    expect(normal.tmax_c).toBe(Math.max(dest.climate[11].tmax_c,dest.climate[0].tmax_c));
    expect(normal.rain_days).toBe(Math.max(dest.climate[11].rain_days,dest.climate[0].rain_days));
  });
  it("assigns each device once to a known shared port configuration",()=>{
    const duo=planPorts([getDevice("iphone-16")!,getDevice("macbook-air-13-m3")!,getDevice("apple-watch")!],getCharger("anker-100w-2c")!,testCable);
    // The iPhone 16 uses the 20 W wired reference, separate from the MagSafe rating.
    expect(duo.total).toBe(85);
    expect(duo.plugs.find(p=>p.port==="c1")?.device.slug).toBe("macbook-air-13-m3");
    expect(duo.plugs.find(p=>p.port==="c2")?.watts).toBe(20);
    for(const c of CHARGERS){
      const plan=planPorts(DEVICES,c,baseline);
      expect(plan.total).toBeLessThanOrEqual(c.total_watts);
      expect(new Set(plan.plugs.map(p=>p.device.id)).size).toBe(plan.plugs.length);
      expect(plan.plugs.every(p=>p.watts<=60 && p.watts>=p.device.min_watts)).toBe(true);
    }
  });
});

describe("Manufacturer and operator references",()=>{
  it("keeps the water level fault distinct from a control board fault and blocks Bosch E15",()=>{
    expect(getError("samsung","washer","11E")!.meaning).toContain("water level");
    const profile=getError("bosch","dishwasher","E15")!;
    const result=diagnose(profile,initialState(profile));
    expect(result.self_service_blocked).toBe(true);
    expect(result.next_question).toBeNull();
    expect(result.next_safe_check).toBeUndefined();
    expect(profile.questions).toHaveLength(0);
    expect(profile.causes.every(c=>c.safety==="STOP_USE")).toBe(true);
    expect(result.safety_ceiling).toBe("STOP_USE");
  });
  it("counts access and direction-specific check-in separately from time on board",()=>{
    const lille=getRoute("paris","lille")!;
    expect(lille.train_minutes).toBe(73);
    const minutes=(route:typeof lille)=>compareRoute(route,1).modes.find(m=>m.mode==="train")!.minutes_door;
    expect(minutes(lille)).toBe(113);
    expect(minutes(getRoute("paris","london")!)).toBe(270);
    expect(minutes(getRoute("london","paris")!)).toBe(256);
    expect(minutes(tripBudget(lille,new URLSearchParams("rail=60")))).toBe(100);
    expect(minutes(tripBudget(lille,new URLSearchParams("rail=0")))).toBe(113);
    expect(lille.train_minutes).toBe(73);
  });
  it("checks external dimensions independently of mass and clothing volume",()=>{
    const ry=AIRLINES.find(a=>a.id==="ryanair")!,easy=AIRLINES.find(a=>a.id==="easyjet")!;
    expect(ry.personal_item_l).toBe(24);
    expect(ry.cabin_l).toBe(44);
    expect(airlineFit(10,4,ry,true,[41,28,18]).oversize).toBe(true);
    expect(airlineFit(10,4,ry,true,[20,30,40]).ok).toBe(true);
    expect(airlineFit(10,4,ry,true,[20,15,12]).dense).toBe(true);
    expect(easy.personal_item_l).toBe(32.4);
    expect(airlineFit(12,15.1,easy,true,[41,28,18]).overweight).toBe(true);
  });
});

describe("Return journeys and Channel crossings",()=>{
  it("uses the two station buffers and preserves an explicitly supplied crossing estimate",()=>{
    const route=getRoute("paris","london")!;
    const params=budgetParams(new URLSearchParams("return=1&delay=50&ferry=135"));
    const adjusted=tripBudget(route,params);
    const {door}=travelTiming(route,params);
    const modes=compareRoute(adjusted,2).modes;
    expect(door(modes.find(x=>x.mode==="train")!)).toBe(526);
    expect(adjusted.tolls_eur-route.tolls_eur).toBe(135);
    const car=modes.find(x=>x.mode==="car")!;
    expect(door(car)).toBe(car.minutes_door*2+100);
    const lille=getRoute("paris","lille")!;
    expect(tripBudget(lille,params).tolls_eur).toBe(lille.tolls_eur);
    expect(travelTiming(lille,params).delay).toBe(0);
    expect(travelTiming(lille,params).trainDelta).toBe(8);
  });
});
