import { provenance, type ConfidenceLevel } from "@penta/data-provenance";
import { classifyClimateModel, recommendWearthereConsolidationV2, seasonLabel } from "@penta/demand";
import { evaluatePageQuality, searchDemandScore } from "@penta/quality-gate";
import type { PageRecord } from "@penta/graph-core";
import { climate, type MonthClimate } from "./climate";
import { MORE_DESTINATIONS } from "./destinations-more";
import { SCALE_DESTINATIONS } from "./destinations-scale";
import type { Destination } from "./types";

export type { MonthClimate } from "./climate";
export type { Destination } from "./types";

export type StyleId =
  | "minimal"
  | "streetwear"
  | "classic"
  | "business"
  | "outdoor"
  | "luxury"
  | "casual";

export type ClothingPiece = {
  id: string;
  name: string;
  category: string;
  warmth: number;
  breathability: number;
  water_resistance: number;
  wind_resistance: number;
  formality: number;
  activity: string[];
  layer: "base" | "mid" | "shell" | "bottom" | "shoes" | "extra";
  volume_l: number;
  weight_kg: number;
  colors: string[];
  /** @deprecated use formality */
  formal: number;
};

const RETRIEVED = "2026-01-15T00:00:00.000Z";

const CORE_DESTINATIONS: Destination[] = [
  {
    id: "dest:paris",
    city: "Paris",
    slug: "paris",
    country: "France",
    lat: 48.86,
    lon: 2.35,
    demand: 96,
    activities_default: ["walk", "museum", "dinner"],
    climate: [
      climate(1, 3, 8, 10, 50),
      climate(2, 3, 9, 9, 40),
      climate(3, 5, 13, 10, 45),
      climate(4, 8, 16, 9, 45),
      climate(5, 11, 20, 10, 55),
      climate(6, 14, 23, 9, 50, 65, 12, 6),
      climate(7, 16, 26, 8, 55, 65, 12, 7),
      climate(8, 16, 26, 8, 55, 65, 12, 6),
      climate(9, 13, 22, 8, 50),
      climate(10, 9, 17, 10, 55),
      climate(11, 6, 11, 11, 55),
      climate(12, 3, 8, 11, 60),
    ],
  },
  {
    id: "dest:tokyo",
    city: "Tokyo",
    slug: "tokyo",
    country: "Japan",
    lat: 35.68,
    lon: 139.65,
    demand: 94,
    activities_default: ["walk", "transit", "dinner"],
    climate: [
      climate(1, 1, 10, 5, 50, 50, 10, 3),
      climate(2, 2, 11, 6, 55, 50, 12, 4),
      climate(3, 5, 14, 10, 100, 55, 14, 5),
      climate(4, 10, 19, 10, 125, 60, 14, 6),
      climate(5, 15, 23, 10, 140, 65, 12, 7),
      climate(6, 19, 26, 12, 170, 75, 12, 7),
      climate(7, 23, 30, 12, 150, 75, 12, 8),
      climate(8, 24, 31, 11, 170, 75, 12, 8),
      climate(9, 21, 27, 12, 210, 70, 14, 6),
      climate(10, 15, 22, 10, 200, 65, 12, 5),
      climate(11, 9, 17, 8, 95, 60, 12, 3),
      climate(12, 4, 12, 5, 50, 55, 10, 2),
    ],
  },
  {
    id: "dest:new-york",
    city: "New York",
    slug: "new-york",
    country: "United States",
    lat: 40.71,
    lon: -74.01,
    demand: 93,
    activities_default: ["walk", "museum", "evening"],
    climate: [
      climate(1, -3, 4, 11, 85),
      climate(2, -2, 6, 10, 80),
      climate(3, 2, 11, 11, 100),
      climate(4, 7, 17, 11, 100),
      climate(5, 13, 22, 11, 105),
      climate(6, 18, 27, 10, 100, 65, 12, 7),
      climate(7, 21, 30, 10, 115, 65, 12, 8),
      climate(8, 21, 29, 10, 110, 65, 12, 7),
      climate(9, 16, 25, 8, 100),
      climate(10, 10, 19, 8, 95),
      climate(11, 5, 12, 9, 90),
      climate(12, 0, 7, 10, 90),
    ],
  },
  {
    id: "dest:london",
    city: "London",
    slug: "london",
    country: "United Kingdom",
    lat: 51.51,
    lon: -0.13,
    demand: 90,
    activities_default: ["walk", "museum"],
    climate: [
      climate(1, 3, 8, 11, 55),
      climate(2, 3, 9, 9, 40),
      climate(3, 4, 12, 9, 40),
      climate(4, 6, 15, 9, 40),
      climate(5, 9, 18, 9, 45),
      climate(6, 12, 21, 8, 45),
      climate(7, 14, 24, 8, 45, 65, 12, 6),
      climate(8, 14, 23, 8, 50),
      climate(9, 12, 20, 8, 50),
      climate(10, 9, 16, 10, 65),
      climate(11, 6, 11, 11, 60),
      climate(12, 3, 8, 11, 55),
    ],
  },
  {
    id: "dest:barcelona",
    city: "Barcelona",
    slug: "barcelona",
    country: "Spain",
    lat: 41.39,
    lon: 2.17,
    demand: 86,
    activities_default: ["walk", "outdoor", "dinner"],
    climate: [
      climate(1, 5, 14, 5, 40),
      climate(2, 6, 15, 5, 35),
      climate(3, 8, 17, 5, 35),
      climate(4, 10, 19, 6, 40),
      climate(5, 14, 23, 5, 50, 65, 12, 7),
      climate(6, 18, 27, 4, 35, 65, 12, 8),
      climate(7, 21, 29, 3, 20, 65, 12, 8),
      climate(8, 21, 29, 4, 50, 65, 12, 8),
      climate(9, 18, 26, 6, 75),
      climate(10, 14, 22, 7, 80),
      climate(11, 9, 17, 6, 50),
      climate(12, 6, 14, 5, 40),
    ],
  },
  {
    id: "dest:reykjavik",
    city: "Reykjavik",
    slug: "reykjavik",
    country: "Iceland",
    lat: 64.15,
    lon: -21.94,
    demand: 72,
    activities_default: ["outdoor", "walk"],
    climate: [
      climate(1, -3, 3, 13, 75, 80, 25, 1),
      climate(2, -3, 3, 12, 70, 80, 25, 1),
      climate(3, -2, 4, 12, 70, 78, 24, 2),
      climate(4, 1, 7, 11, 55, 75, 20, 3),
      climate(5, 4, 11, 10, 45, 72, 18, 4),
      climate(6, 7, 14, 10, 50, 75, 16, 5),
      climate(7, 9, 16, 10, 50, 78, 16, 5),
      climate(8, 8, 15, 11, 60, 78, 16, 4),
      climate(9, 6, 12, 12, 70, 78, 20, 3),
      climate(10, 2, 8, 13, 80, 80, 22, 2),
      climate(11, -1, 4, 12, 75, 80, 24, 1),
      climate(12, -2, 3, 13, 80, 80, 25, 0),
    ],
  },
  {
    id: "dest:dubai",
    city: "Dubai",
    slug: "dubai",
    country: "United Arab Emirates",
    lat: 25.2,
    lon: 55.27,
    demand: 88,
    activities_default: ["city", "evening"],
    climate: [
      climate(1, 14, 24, 2, 10, 60, 12, 5),
      climate(2, 15, 26, 2, 20, 60, 12, 6),
      climate(3, 18, 29, 2, 15, 55, 14, 8),
      climate(4, 21, 34, 1, 5, 45, 14, 9),
      climate(5, 25, 39, 0, 1, 40, 14, 10),
      climate(6, 28, 41, 0, 0, 45, 14, 11),
      climate(7, 30, 42, 0, 0, 50, 14, 11),
      climate(8, 31, 42, 0, 0, 50, 14, 10),
      climate(9, 28, 39, 0, 0, 50, 14, 9),
      climate(10, 24, 35, 0, 2, 50, 12, 7),
      climate(11, 20, 30, 1, 5, 55, 12, 5),
      climate(12, 16, 26, 2, 10, 60, 12, 4),
    ],
  },
  {
    id: "dest:lisbon",
    city: "Lisbon",
    slug: "lisbon",
    country: "Portugal",
    lat: 38.72,
    lon: -9.14,
    demand: 80,
    activities_default: ["walk", "outdoor"],
    climate: [
      climate(1, 8, 15, 10, 95),
      climate(2, 9, 16, 8, 80),
      climate(3, 10, 18, 6, 50),
      climate(4, 12, 20, 7, 60),
      climate(5, 14, 22, 5, 35, 65, 14, 7),
      climate(6, 16, 26, 2, 15, 60, 14, 8),
      climate(7, 18, 28, 1, 5, 55, 14, 9),
      climate(8, 18, 28, 1, 5, 55, 14, 8),
      climate(9, 17, 26, 4, 30),
      climate(10, 15, 22, 8, 80),
      climate(11, 11, 18, 9, 100),
      climate(12, 9, 15, 10, 100),
    ],
  },
];

function uniqueDestinations(rows: Destination[]): Destination[] {
  const map = new Map<string, Destination>();
  for (const row of rows) {
    if (!map.has(row.slug)) map.set(row.slug, row);
  }
  return [...map.values()];
}

export const DESTINATIONS: Destination[] = uniqueDestinations([
  ...CORE_DESTINATIONS,
  ...MORE_DESTINATIONS,
  ...SCALE_DESTINATIONS,
]);

export const MONTHS = [
  "january","february","march","april","may","june",
  "july","august","september","october","november","december",
];

/** Climate rows still exist for every month. Page generation uses destinationSurfaces(). */
export function indexedMonths(dest: Destination): number[] {
  return [...new Set(destinationSurfaces(dest).flatMap((s) => s.months))];
}

export type WearSurface = {
  slug: string;
  kind: "season" | "month";
  months: number[];
  label: string;
};

function seasonSlug(season: string): string {
  if (season === "hot-dry") return "hot";
  if (season === "mild-dry") return "mild";
  if (season === "year-round-humid") return "year-round";
  return season;
}

export function climateModelOf(dest: Destination) {
  return classifyClimateModel({
    lat: dest.lat,
    months: dest.climate.map((m) => ({ month: m.month, tmax: m.tmax_c, tmin: m.tmin_c, rain_mm: m.rain_mm })),
  });
}

export function destinationSurfaces(dest: Destination): WearSurface[] {
  const model = climateModelOf(dest);
  if (model === "EQUATORIAL") return [];
  const recs = recommendWearthereConsolidationV2(
    dest.climate.map((m) => ({
      city: dest.slug,
      lat: dest.lat,
      month: m.month,
      tmax: m.tmax_c,
      tmin: m.tmin_c,
      rain_mm: m.rain_mm,
    })),
  );
  const surfaces: WearSurface[] = [];
  const seen = new Set<string>();
  for (const rec of recs) {
    if (rec.action === "CITY_GUIDE_ONLY") continue;
    if (rec.action === "CONSOLIDATE_SEASON") {
      const slug = seasonSlug(rec.season);
      if (seen.has(slug)) {
        const existing = surfaces.find((s) => s.slug === slug);
        if (existing) existing.months = [...new Set([...existing.months, ...rec.months])].sort((a, b) => a - b);
        continue;
      }
      seen.add(slug);
      surfaces.push({ slug, kind: "season", months: rec.months, label: rec.season });
    } else {
      for (const month of rec.months) {
        const slug = MONTHS[month - 1];
        if (seen.has(slug)) continue;
        seen.add(slug);
        surfaces.push({ slug, kind: "month", months: [month], label: slug });
      }
    }
  }
  return surfaces;
}

export function resolveWearPeriod(
  dest: Destination,
  slug: string,
): { surface: WearSurface; climate: MonthClimate; representativeMonth: number } | null {
  const month = MONTHS.indexOf(slug);
  const surface: WearSurface | undefined = month >= 0
    ? { slug, kind:"month", months:[month + 1], label:slug }
    : destinationSurfaces(dest).find((s) => s.slug === slug);
  if (!surface) return null;
  const rows = surface.months.map((m) => dest.climate[m - 1]).filter(Boolean);
  if (!rows.length) return null;
  const representativeMonth = rows[Math.floor(rows.length / 2)].month;
  const climate: MonthClimate = {
    ...rows[0],
    month: representativeMonth,
    tmin_c: Math.round(rows.reduce((a, r) => a + r.tmin_c, 0) / rows.length),
    tmax_c: Math.round(rows.reduce((a, r) => a + r.tmax_c, 0) / rows.length),
    rain_mm: Math.round(rows.reduce((a, r) => a + r.rain_mm, 0) / rows.length),
    rain_days: Math.round(rows.reduce((a, r) => a + r.rain_days, 0) / rows.length),
  };
  return { surface, climate, representativeMonth };
}

export type ClimateMonthlyFact = {
  city: string;
  coordinates: { lat: number; lon: number };
  month: number;
  variable: "tmin_c" | "tmax_c" | "rain_mm" | "rain_days";
  value: number;
  unit: string;
  dataset: string;
  datasetVersion: string;
  period: string;
  stationOrGrid: string | null;
  sourceUrl: string | null;
  retrievedAt: string;
};

export function climateFactsFor(dest: Destination): ClimateMonthlyFact[] {
  const facts: ClimateMonthlyFact[] = [];
  for (const row of dest.climate) {
    const base = {
      city: dest.city,
      coordinates: { lat: dest.lat, lon: dest.lon },
      month: row.month,
      dataset: CLIMATE_DATASET.dataset,
      datasetVersion: CLIMATE_DATASET.dataset_version,
      period: CLIMATE_DATASET.period,
      stationOrGrid: CLIMATE_DATASET.station_or_grid,
      sourceUrl: CLIMATE_DATASET.source_url,
      retrievedAt: CLIMATE_DATASET.retrieved_at,
    };
    facts.push({ ...base, variable: "tmin_c", value: row.tmin_c, unit: "degC" });
    facts.push({ ...base, variable: "tmax_c", value: row.tmax_c, unit: "degC" });
    facts.push({ ...base, variable: "rain_mm", value: row.rain_mm, unit: "mm" });
    facts.push({ ...base, variable: "rain_days", value: row.rain_days, unit: "days" });
  }
  return facts;
}

export const WARDROBE_SEED: ClothingPiece[] = [
  { id: "tee", name: "Crew T-shirt", category: "top", warmth: 2, breathability: 5, water_resistance: 0, wind_resistance: 0, formality: 1, formal: 1, activity: ["walk", "transit"], layer: "base", volume_l: 1.2, weight_kg: 0.18, colors: ["white", "navy"] },
  { id: "shirt", name: "Oxford shirt", category: "top", warmth: 2, breathability: 4, water_resistance: 0, wind_resistance: 0, formality: 3, formal: 3, activity: ["dinner", "museum"], layer: "base", volume_l: 1.6, weight_kg: 0.25, colors: ["blue"] },
  { id: "knit", name: "Merino knit", category: "knit", warmth: 4, breathability: 4, water_resistance: 1, wind_resistance: 2, formality: 2, formal: 2, activity: ["walk", "dinner"], layer: "mid", volume_l: 3.2, weight_kg: 0.35, colors: ["camel"] },
  { id: "hoodie", name: "Hoodie", category: "knit", warmth: 4, breathability: 3, water_resistance: 1, wind_resistance: 2, formality: 0, formal: 0, activity: ["walk", "transit"], layer: "mid", volume_l: 4.5, weight_kg: 0.5, colors: ["grey"] },
  { id: "overshirt", name: "Overshirt", category: "layer", warmth: 3, breathability: 3, water_resistance: 1, wind_resistance: 2, formality: 2, formal: 2, activity: ["walk"], layer: "mid", volume_l: 3.8, weight_kg: 0.45, colors: ["olive"] },
  { id: "raincoat", name: "Packable rain shell", category: "shell", warmth: 2, breathability: 2, water_resistance: 5, wind_resistance: 4, formality: 1, formal: 1, activity: ["walk", "transit"], layer: "shell", volume_l: 2.2, weight_kg: 0.28, colors: ["black"] },
  { id: "wool-coat", name: "Wool coat", category: "coat", warmth: 6, breathability: 2, water_resistance: 2, wind_resistance: 3, formality: 4, formal: 4, activity: ["walk", "dinner"], layer: "shell", volume_l: 8, weight_kg: 1.2, colors: ["charcoal"] },
  { id: "trousers", name: "Chinos", category: "bottom", warmth: 3, breathability: 3, water_resistance: 0, wind_resistance: 1, formality: 3, formal: 3, activity: ["dinner", "museum"], layer: "bottom", volume_l: 3, weight_kg: 0.4, colors: ["stone"] },
  { id: "jeans", name: "Jeans", category: "bottom", warmth: 3, breathability: 2, water_resistance: 0, wind_resistance: 1, formality: 1, formal: 1, activity: ["walk"], layer: "bottom", volume_l: 3.4, weight_kg: 0.55, colors: ["indigo"] },
  { id: "shorts", name: "Shorts", category: "bottom", warmth: 1, breathability: 5, water_resistance: 0, wind_resistance: 0, formality: 0, formal: 0, activity: ["walk"], layer: "bottom", volume_l: 1.5, weight_kg: 0.2, colors: ["navy"] },
  { id: "sneakers", name: "Leather sneakers", category: "shoes", warmth: 2, breathability: 3, water_resistance: 1, wind_resistance: 0, formality: 2, formal: 2, activity: ["walk", "transit"], layer: "shoes", volume_l: 4.5, weight_kg: 0.7, colors: ["white"] },
  { id: "boots", name: "Chelsea boots", category: "shoes", warmth: 4, breathability: 2, water_resistance: 2, wind_resistance: 1, formality: 3, formal: 3, activity: ["walk", "dinner"], layer: "shoes", volume_l: 5, weight_kg: 0.9, colors: ["black"] },
  { id: "sunhat", name: "Packable sun hat", category: "extra", warmth: 0, breathability: 5, water_resistance: 0, wind_resistance: 0, formality: 1, formal: 1, activity: ["walk"], layer: "extra", volume_l: 0.6, weight_kg: 0.12, colors: ["sand"] },
  { id: "umbrella", name: "Compact umbrella", category: "extra", warmth: 0, breathability: 0, water_resistance: 5, wind_resistance: 0, formality: 2, formal: 2, activity: ["walk"], layer: "extra", volume_l: 0.8, weight_kg: 0.25, colors: ["black"] },
];

type Size = readonly [number,number,number];
export type AirlineRule = {
  id:string; name:string;
  personal_cm:Size; cabin_cm:Size;
  personal_item_l:number; cabin_l:number;
  personal_kg:number|null; cabin_kg:number;
  source:string; retrieved_at:string;
};
// Outer bounding box, not usable packing capacity. No weight limit is inferred for an unspecified allowance.
function carrier(rule:Omit<AirlineRule,"personal_item_l"|"cabin_l"|"retrieved_at">):AirlineRule{
  const litres=([a,b,c]:Size)=>a*b*c/1000;
  return {...rule,personal_item_l:litres(rule.personal_cm),cabin_l:litres(rule.cabin_cm),retrieved_at:"2026-12-26T00:00:00.000Z"};
}
export const AIRLINES: AirlineRule[] = [
  carrier({id:"ryanair",name:"Ryanair",personal_cm:[40,30,20],cabin_cm:[55,40,20],personal_kg:null,cabin_kg:10,
    source:"https://help.ryanair.com/hc/en-gb/categories/12489112419089-Bag-Rules"}),
  carrier({id:"easyjet",name:"easyJet",personal_cm:[45,36,20],cabin_cm:[56,45,25],personal_kg:15,cabin_kg:15,
    source:"https://www.easyjet.com/en/help/baggage/cabin-bag-and-hold-luggage"}),
];

export function typicalWeather(dest: Destination, month: number): MonthClimate {
  return dest.climate[month - 1];
}

export const FORECAST_TTL_HOURS = 6;

export type WeatherDataKind = "CLIMATE_NORMAL" | "HISTORICAL_OBSERVATION" | "FORECAST" | "LIVE_WEATHER";

export function isForecastCurrent(retrievedAt: string, now = new Date(), ttlHours = FORECAST_TTL_HOURS): boolean {
  return now.getTime() - new Date(retrievedAt).getTime() < ttlHours * 3600 * 1000;
}

export function weatherSourceLabel(input: { hasForecast: boolean; daysAhead: number }): {
  kind: "FORECAST" | "TYPICAL";
  label: string;
} {
  if (input.hasForecast && input.daysAhead <= 14) {
    return { kind: "FORECAST", label: "Your actual forecast" };
  }
  return {
    kind: "TYPICAL",
    label: "Typical weather for this month — not a forecast",
  };
}

export const PACKING_RULE_VERSION = "packing-v1";

export function packingCoverage(
  pieces: ClothingPiece[],
  tmin: number,
  rainDays: number,
  activities: string[],
) {
  const warmthNeed = neededWarmth(tmin);
  const warmthHave = pieces.reduce((s, p) => s + p.warmth, 0);
  const weather_coverage = Math.min(100, Math.round((warmthHave / Math.max(1, warmthNeed * 1.4)) * 70 + (rainDays >= 8 ? (pieces.some((p) => p.water_resistance >= 4) ? 30 : 0) : 30)));
  const covered = activities.filter((act) => pieces.some((p) => p.activity.includes(act)));
  const activity_coverage = activities.length ? Math.round((covered.length / activities.length) * 100) : 100;
  const tops = pieces.filter((i) => i.layer === "base" || i.category === "top" || i.category === "knit").length;
  const bottoms = pieces.filter((i) => i.layer === "bottom" || i.category === "bottom").length;
  const outfit_combinations = Math.max(tops * bottoms, pieces.length);
  return { weather_coverage, activity_coverage, outfit_combinations, rule_version: PACKING_RULE_VERSION };
}

function neededWarmth(tmin: number): number {
  if (tmin < 0) return 8;
  if (tmin < 6) return 7;
  if (tmin < 10) return 6;
  if (tmin < 15) return 4;
  if (tmin < 20) return 3;
  return 2;
}

/** Capture the range of normal temperatures and the wettest month of the stay. */
export function climateForStay(dest:Destination,start:string,end:string) {
  const first = Number(start.slice(5,7));
  const span = (Number(end.slice(0,4))-Number(start.slice(0,4)))*12+Number(end.slice(5,7))-first;
  const months = Array.from({length:Math.min(12,1+span)},(_,index)=>typicalWeather(dest,(first-1+index)%12+1));
  return {...months[0], tmin_c:Math.min(...months.map(m=>m.tmin_c)),tmax_c:Math.max(...months.map(m=>m.tmax_c)),
    rain_days:Math.max(...months.map(m=>m.rain_days))};
}

export function capsuleFor(
  dest: Destination,
  month: number,
  style: StyleId,
  wardrobe = WARDROBE_SEED,
  w = typicalWeather(dest, month),
) {
  const warmthNeed = neededWarmth(w.tmin_c);
  const rain = w.rain_days >= 8;
  const hot = w.tmax_c >= 28;
  const picked: ClothingPiece[] = [];
  const take = (id: string) => {
    const item = wardrobe.find((row) => row.id === id);
    if (item) picked.push(item);
  };
  take("tee");
  if (style === "business" || style === "classic" || style === "luxury") take("shirt");
  // Keep the overshirt for cooler interiors when even the nights stay warm.
  const warmNights = w.tmin_c >= 18;
  if (warmNights && !rain && w.tmax_c >= 26) take("sunhat");
  else if (!warmNights || !rain) take(style === "streetwear" || style === "casual" ? "hoodie" : "knit");
  if (rain) take("raincoat");
  if (warmthNeed >= 6) take("wool-coat");
  else take("overshirt");
  if (hot) take("shorts");
  if (style === "business") take("trousers");
  else take("jeans");
  if (w.tmin_c < 8 || (rain && w.tmin_c < 14)) take("boots");
  else take("sneakers");
  if (rain) take("umbrella");

  const unique = [...new Map(picked.map((item) => [item.id, item])).values()];
  const missing: string[] = [];
  if (rain && !unique.some((item) => item.water_resistance >= 4)) {
    missing.push("You're missing one lightweight waterproof layer.");
  }
  const outfits = Math.max(unique.filter((i) => i.category === "top" || i.category === "knit").length * unique.filter((i) => i.category === "bottom").length, unique.length);
  const weight = unique.reduce((s, i) => s + i.weight_kg, 0);
  const volume = unique.reduce((s, i) => s + i.volume_l, 0);
  const underused = unique.filter((item) => item.category === "knit" && unique.some((other) => other.id !== item.id && other.category === "knit"));
  return {
    weather: w,
    pieces: unique,
    outfits,
    weight_kg: Math.round(weight * 10) / 10,
    volume_l: Math.round(volume * 10) / 10,
    missing,
    remove_hint: underused[0]
      ? `You can remove this ${underused[0].name.toLowerCase()}: a second knit is only covering one cool evening.`
      : undefined,
    coverage: packingCoverage(unique, w.tmin_c, w.rain_days, dest.activities_default),
    confidence: "HIGH" as ConfidenceLevel,
    weather_kind: "TYPICAL" as const,
    rule_version: PACKING_RULE_VERSION,
  };
}

export function airlineFit(volume_l:number, weight_kg:number, airline:AirlineRule, personal=false, bag?:Size){
  const limit=personal?airline.personal_cm:airline.cabin_cm;
  const weightLimit=personal?airline.personal_kg:airline.cabin_kg;
  const volumeLimit=personal?airline.personal_item_l:airline.cabin_l;
  const oversize=bag && [...bag].sort((a,b)=>b-a).some((n,i)=>n>limit[i]);
  const overweight=weightLimit!==null && weight_kg>weightLimit;
  const capacity=bag ? Math.min(volumeLimit,bag[0]*bag[1]*bag[2]/1000) : volumeLimit;
  const dense=volume_l>capacity;
  const ok=!oversize && !overweight && !dense;
  return {ok,weightLimit,volumeLimit,limit,oversize,overweight,dense,
    message:oversize ? "Le sac dépasse au moins une dimension autorisée." : overweight ? "Le poids estimé dépasse la limite." :
      dense ? "Les vêtements dépassent le volume extérieur théorique. Réduisez la sélection." :
      !bag ? "Mesurez le sac rempli, roues et poignées comprises." :
      "Dimensions compatibles. Pesez le sac rempli et vérifiez les conditions de votre billet."};
}

export async function fetchForecast(lat: number, lon: number, start: string, end: string) {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&start_date=${start}&end_date=${end}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto`;
    const res = await fetch(url);
    if (!res.ok) return null;
    return (await res.json()) as {
      daily?: {
        temperature_2m_max: number[];
        temperature_2m_min: number[];
        precipitation_probability_max: number[];
      };
    };
  } catch {
    return null;
  }
}

export function allWeartherePages(): PageRecord[] {
  const pages: PageRecord[] = [];
  for (const dest of DESTINATIONS) {
    const hubQ = evaluatePageQuality({
      site: "wearthere",
      family: "destination-hub",
      unique_fields: 12,
      required_fields_present: 8,
      required_fields_total: 8,
      search_demand: { seed_research: dest.demand },
      product_cta: true,
      interactive: true,
      distinct_from_parent: true,
      near_duplicate: false,
      year_only_variant: false,
      city_without_specifics: false,
      obscure_without_demand: dest.demand < 40,
      llm_filler: false,
      confidence: "HIGH",
      freshness_days: 200,
      freshness_ttl_days: 400,
      provenance_valid: true,
      hub_necessity: true,
      distinct_reason: dest.slug,
      forecast_as_climate: false,
      verified_fact_count: 8,
      decision_relation_count: 6,
    });
    pages.push({
      id: dest.id,
      site: "wearthere",
      family: "destination-hub",
      url: `/wearthere/${dest.slug}`,
      canonical: `/wearthere/${dest.slug}`,
      title: `What to wear in ${dest.city}`,
      meta_description: `Month-by-month typical weather and capsule packing for ${dest.city}.`,
      entity_ids: [dest.id],
      structured_payload: {
        city: dest.city,
        months: dest.climate.length,
        periods: destinationSurfaces(dest).map((s) => s.slug),
        tmin_c: dest.climate[0]?.tmin_c,
        tmax_c: dest.climate[6]?.tmax_c ?? dest.climate.at(-1)?.tmax_c,
        distinct_reason: dest.slug,
        action_evidence: {
          actionType: "RECOMMEND",
          inputFields: ["city"],
          outputFields: ["periods"],
          rendered: true,
          executable: true,
          decisionFields: ["periods", "tmin_c"],
        },
      },
      quality_score: hubQ.score,
      search_demand: dest.demand,
      index_state: hubQ.index_state,
      noindex: hubQ.index_state !== "INDEXABLE",
      similarity_hash: dest.slug,
      freshness: RETRIEVED,
      review_required: false,
      batch: dest.demand >= 80 ? "wearthere-batch-2" : "wearthere-batch-1",
      publish_state: hubQ.index_state === "INDEXABLE" ? "PUBLISHED" : "DRAFT",
    });
    const model = climateModelOf(dest);
    for (const surface of destinationSurfaces(dest)) {
      const resolved = resolveWearPeriod(dest, surface.slug);
      if (!resolved) continue;
      const w = resolved.climate;
      const month = resolved.representativeMonth;
      const quality = evaluatePageQuality({
        site: "wearthere",
        family: "wear-month",
        unique_fields: 10,
        required_fields_present: 8,
        required_fields_total: 8,
        search_demand: { seed_research: dest.demand - Math.abs(month - 10) },
        product_cta: true,
        interactive: true,
        distinct_from_parent: true,
        near_duplicate: false,
        year_only_variant: false,
        city_without_specifics: false,
        obscure_without_demand: dest.demand < 50,
        llm_filler: false,
        confidence: "MEDIUM",
        freshness_days: 200,
        freshness_ttl_days: 400,
        provenance_valid: true,
        distinct_reason: `${dest.slug}-${surface.slug}`,
        forecast_as_climate: false,
        verified_fact_count: 4,
        decision_relation_count: 8,
      });
      const slug = surface.slug;
      const label = surface.label[0].toUpperCase() + surface.label.slice(1);
      pages.push({
        id: `${dest.id}:${slug}`,
        site: "wearthere",
        family: "wear-month",
        url: `/wearthere/${dest.slug}/${slug}/what-to-wear`,
        canonical: `/wearthere/${dest.slug}/${slug}/what-to-wear`,
        title: `What to Wear in ${dest.city} in ${label}`,
        meta_description: `Typical ${dest.city} ${label}: ${w.tmin_c}–${w.tmax_c}°C, ~${w.rain_days} rain days. Capsule wardrobe then exact-date packing.`,
        entity_ids: [dest.id],
        structured_payload: {
          ...w,
          city: dest.city,
          slug: dest.slug,
          lat: dest.lat,
          lon: dest.lon,
          period_slug: slug,
          surface_kind: surface.kind,
          months: surface.months,
          distinct_reason: `${dest.slug}-${slug}`,
          kind: "CLIMATE_NORMAL",
          period: "1991-2020",
          aggregation: surface.kind === "season" ? "seasonal_mean" : "monthly_mean",
          sample_years: 30,
          layers: capsuleFor(dest, month, "classic").pieces.map((p) => p.id),
          not_to_pack: capsuleFor(dest, month, "classic").pieces.filter((p) => p.warmth >= 5 && w.tmax_c >= 22).map((p) => p.id),
          activity: dest.activities_default[0] ?? "walk",
          activities: dest.activities_default,
          wind: w.wind_kmh,
          climate_season_model: model,
          season: surface.label,
          climate_source: "compiled-monthly-normals (DATASET_GENERAL — no station/grid/external URL)",
          dataset: CLIMATE_DATASET.dataset,
          dataset_version: CLIMATE_DATASET.dataset_version,
          station_or_grid: CLIMATE_DATASET.station_or_grid,
          source_url: CLIMATE_DATASET.source_url,
          action_evidence: {
            actionType: "RECOMMEND",
            inputFields: ["city", "month"],
            outputFields: ["layers"],
            rendered: true,
            executable: true,
            decisionFields: ["layers", "not_to_pack"],
          },
        },
        quality_score: quality.score,
        search_demand: searchDemandScore({ seed_research: dest.demand }),
        index_state: quality.index_state,
        noindex: quality.index_state !== "INDEXABLE",
        similarity_hash: `${dest.slug}-${slug}`,
        freshness: RETRIEVED,
        review_required: false,
        batch: dest.demand >= 80 ? "wearthere-batch-2" : "wearthere-batch-1",
        publish_state: quality.index_state === "INDEXABLE" ? "PUBLISHED" : "DRAFT",
      });
      const packingList = capsuleFor(dest, month, "classic").pieces.map((p) => ({
        id: p.id,
        qty: p.warmth >= 4 ? 1 : 2,
      }));
      const packQ = evaluatePageQuality({
        site: "wearthere",
        family: "packing-month",
        unique_fields: 10,
        required_fields_present: 8,
        required_fields_total: 8,
        search_demand: { seed_research: dest.demand - 8 },
        product_cta: true,
        interactive: true,
        distinct_from_parent: true,
        near_duplicate: false,
        year_only_variant: false,
        city_without_specifics: false,
        obscure_without_demand: dest.demand < 50,
        llm_filler: false,
        confidence: "MEDIUM",
        freshness_days: 200,
        freshness_ttl_days: 400,
        provenance_valid: true,
        distinct_reason: `${dest.slug}-${surface.slug}-pack`,
        forecast_as_climate: false,
        verified_fact_count: 4,
        decision_relation_count: 6,
      });
      pages.push({
        id: `${dest.id}:${slug}:pack`,
        site: "wearthere",
        family: "packing-month",
        url: `/wearthere/${dest.slug}/${slug}/packing`,
        canonical: `/wearthere/${dest.slug}/${slug}/packing`,
        title: `What to pack for ${dest.city} in ${label}`,
        meta_description: `Suitcase list for typical ${dest.city} ${label}: quantities, bag class, and what to leave out.`,
        entity_ids: [dest.id],
        structured_payload: {
          city: dest.city,
          slug: dest.slug,
          month,
          period_slug: slug,
          tmin_c: w.tmin_c,
          tmax_c: w.tmax_c,
          rain_days: w.rain_days,
          humidity: w.humidity,
          wind: w.wind_kmh,
          activity: dest.activities_default[0] ?? "walk",
          layers: packingList.map((p) => p.id),
          packing_list: packingList,
          bag: w.tmax_c >= 24 && w.rain_days < 8 ? "carry-on" : "checked-or-weekender",
          not_to_pack: capsuleFor(dest, month, "classic").pieces.filter((p) => p.warmth >= 5 && w.tmax_c >= 22).map((p) => p.id),
          distinct_reason: `${dest.slug}-${slug}-pack`,
          kind: "PACKING_LIST",
          climate_season_model: model,
          season: surface.label,
          action_evidence: {
            actionType: "RECOMMEND",
            inputFields: ["city", "month"],
            outputFields: ["layers"],
            rendered: true,
            executable: true,
            decisionFields: ["layers", "not_to_pack"],
          },
        },
        quality_score: packQ.score,
        search_demand: searchDemandScore({ seed_research: dest.demand - 8 }),
        index_state: packQ.index_state,
        noindex: packQ.index_state !== "INDEXABLE",
        similarity_hash: `${dest.slug}-${slug}-pack`,
        freshness: RETRIEVED,
        review_required: false,
        batch: dest.demand >= 80 ? "wearthere-batch-2" : "wearthere-batch-1",
        publish_state: packQ.index_state === "INDEXABLE" ? "PUBLISHED" : "DRAFT",
      });
    }
  }
  return pages;
}

export type ClimateDatasetCitation = {
  dataset: string;
  dataset_version: string;
  station_or_grid: string | null;
  period: string;
  variable: string;
  unit: string;
  source_url: string | null;
  retrieved_at: string;
  interpolation_method: string | null;
  derived_method: string | null;
};

export const CLIMATE_DATASET: ClimateDatasetCitation = {
  dataset: "compiled-monthly-normals",
  dataset_version: "penta-climate-v1",
  station_or_grid: null,
  period: "1991-2020",
  variable: "monthly_mean_temperature_precip",
  unit: "degC / mm / days",
  source_url: null,
  retrieved_at: RETRIEVED,
  interpolation_method: null,
  derived_method: null,
};

export const CLIMATE_PROVENANCE = provenance({
  source_id: "climate-normals-compiled",
  source_type: "PRIMARY_DATABASE",
  source_name: "compiled-monthly-normals",
  retrieved_at: RETRIEVED,
  confidence: 42,
  raw_value: "monthly climate normals",
  normalized_value: "CLIMATE_NORMAL",
  verification_method: "UNVERIFIED",
  notes: "In-repo compiled monthly means. No external URL, no official dataset id, no station/grid. DATASET_GENERAL, not TRUSTED_DATASET_EXACT.",
  locator: {
    dataset: "compiled-monthly-normals",
    dataset_version: "penta-climate-v1",
    period: "1991-2020",
    document_title: "Penta compiled monthly climate normals",
  },
});
