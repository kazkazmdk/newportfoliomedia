import { describe, expect, it } from "vitest";
import { ROUTES } from "@penta/tripcost";
import { splitRoadCost, journeyQuotes, budgetParams, crossingStatus, travelTiming, tripBudget } from "./budget";

describe("TripCost · traversée de la Manche", () => {
  const parisLondon = ROUTES.find(r => r.from.slug === "paris" && r.to.slug === "london")!;
  const parisLyon = ROUTES.find(r => r.from.slug === "paris" && r.to.slug === "lyon")!;
  const params = (s:string) => budgetParams(new URLSearchParams(s));

  it("laisse les deux voitures hors classement quand le billet manque", () => {
    const status = crossingStatus(parisLondon, params("delay=80&ferry=-1"));
    expect(status.pending("car")).toBe(true);
    expect(status.pending("ev")).toBe(true);
    expect(status.pending("train")).toBe(false);
    expect(status.missing).toBe("le prix de la traversée");
  });

  it("affiche le prix saisi sans inventer la durée", () => {
    const p = params("ferry=125&delay=");
    const status = crossingStatus(parisLondon, p);
    expect(status.fareMissing).toBe(false);
    expect(status.timeMissing).toBe(true);
    expect(tripBudget(parisLondon,p).tolls_eur).toBe(parisLondon.tolls_eur+125);
  });

  it("ajoute le délai sur chaque trajet et accepte un prix saisi à zéro", () => {
    const p = params("ferry=0&delay=80&return=1");
    expect(crossingStatus(parisLondon,p).incomplete).toBe(false);
    expect(travelTiming(parisLondon,p).door({mode:"ev",minutes_door:300})).toBe(760);
  });

  it("ignore les paramètres de traversée sur Paris–Lyon", () => {
    const p = params("ferry=135");
    expect(crossingStatus(parisLyon,p).incomplete).toBe(false);
    expect(tripBudget(parisLyon,p).tolls_eur).toBe(parisLyon.tolls_eur);
  });
});

describe("TripCost · trajets autour des gares",()=>{
  const route=ROUTES.find(r=>r.from.slug==="paris" && r.to.slug==="lyon")!;
  const train={mode:"train",minutes_door:194};
  it("recalcule le porte à porte dans les deux sens",()=>{
    const timing=travelTiming(route,budgetParams(new URLSearchParams("access=5&exit=10&return=1")));
    expect(timing.door(train)).toBe(339);
    expect(timing.door({mode:"car",minutes_door:294})).toBe(588);
  });
  it("accepte un départ de la gare et rejette les durées négatives",()=>{
    expect(travelTiming(route,budgetParams(new URLSearchParams("access=0&exit=-1"))).door(train)).toBe(174);
  });
  it("utilise la moyenne SNCF du trajet Paris–Marseille",()=>{
    expect(ROUTES.find(r=>r.from.slug==="paris" && r.to.slug==="marseille")?.train_minutes).toBe(218);
  });
});

describe("TripCost · tarifs aller et retour",()=>{
  const route=ROUTES.find(r=>r.from.slug==="paris" && r.to.slug==="lyon")!;
  function quote(input:string, mode:string, people=2) {
    const p=budgetParams(new URLSearchParams(input));
    return journeyQuotes(tripBudget(route,p),p,people).modes.find(m=>m.mode===mode)!.cash_eur*(p.has("return")?2:1);
  }
  it("additionne les deux billets avant de multiplier par la taille du groupe",()=>{
    expect(quote("return=1&train=29.99&backFare=42.70","train",3)).toBeCloseTo(218.07,2);
    expect(quote("return=1&train=30.50","train",3)).toBe(183);
    expect(quote("train=30.50&backFare=200","train")).toBe(61);
    expect(quote("return=1&train=45&backFare=0","train")).toBe(90);
  });
  it("conserve les centimes des billets et des péages pour chaque trajet",()=>{
    expect(quote("return=1&parking=15.01&tolls=36.15","car")).toBeCloseTo(207.31,2);
  });
  it("compte le stationnement une fois pour les deux types de voiture",()=>{
    for(const mode of ["car","ev"]) {
      const base=quote("return=1&parking=0",mode);
      expect(quote("return=1&parking=15.01",mode)-base).toBeCloseTo(15.01,2);
    }
  });
});

describe("TripCost · partage des frais de route",()=>{
  const route=ROUTES.find(r=>r.from.slug==="paris" && r.to.slug==="lyon")!;
  it("répartit les centimes sans changer le total ni le nombre de personnes",()=>{
    expect(splitRoadCost(207.01,3)).toEqual([{count:2,amount:69},{count:1,amount:69.01}]);
    for(let people=1;people<=6;people++) for(const amount of [0,0.01,10.43,448.66,1000]) {
      const shares=splitRoadCost(amount,people);
      expect(shares.reduce((sum,row)=>sum+row.count,0)).toBe(people);
      expect(shares.reduce((sum,row)=>sum+row.count*row.amount,0)).toBeCloseTo(amount,2);
    }
  });
  it("recalcule le carburant des deux trajets et garde un seul stationnement",()=>{
    const params=budgetParams(new URLSearchParams("consumption=5.5&fuel=1.8&parking=11&tolls=0&return=1"));
    const adjusted=tripBudget(route,params);
    const car=journeyQuotes(adjusted,params,3).modes.find(m=>m.mode==="car")!;
    expect(car.cash_eur*2).toBe(2*Math.round(route.km*5.5*1.8/100)+11);
    for (const raw of ["","-2","0","NaN","100.1"]) {
      expect(tripBudget(route,new URLSearchParams("consumption="+raw)).fuel_l_per_100).toBe(route.fuel_l_per_100);
    }
  });
});
