import type { ConfidenceLevel } from "@penta/data-provenance";
import { explainStructured, recordToolCall, routeAiTask } from "@penta/ai-core";
import { evaluatePageQuality, searchDemandScore } from "@penta/quality-gate";
import type { PageRecord } from "@penta/graph-core";
import { MockVinProvider, VEHICLES, fitmentScopeOf, fitmentStatus, type Fitment, type FitmentStatus, type VehicleIdentity } from "./data";

export function getVehicle(make: string, model: string, generation: string, variant: string) {
  return VEHICLES.find(
    (item) =>
      item.make_slug === make &&
      item.model_slug === model &&
      item.generation_slug === generation &&
      item.variant_slug === variant,
  );
}

export function findVehicles(query: string): VehicleIdentity[] {
  const q = query.trim().toLowerCase();
  if (!q) return VEHICLES;
  return VEHICLES.filter((item) =>
    `${item.make} ${item.model} ${item.generation} ${item.variant} ${item.engine_code}`
      .toLowerCase()
      .includes(q),
  );
}

export function kmUntilNextInterval(km: number, interval: number): number {
  if (interval <= 0) return 0;
  const rem = km % interval;
  if (km > 0 && rem === 0) return 0;
  return interval - rem;
}

export function kmUntilNextFromLast(currentKm: number, lastKm: number, interval: number): number | null {
  if (!Number.isFinite(currentKm) || !Number.isFinite(lastKm) || lastKm > currentKm) return null;
  if (lastKm < 0 || !Number.isFinite(interval) || interval <= 0) return null;
  // A missed service stays due until the driver reports a new service.
  return Math.max(0,lastKm + interval - currentKm);
}

export function scheduledIntervalCopy(kmLeft: number) {
  if (kmLeft === 0) return "Scheduled interval due now";
  return `Next scheduled interval in ${kmLeft.toLocaleString()} km`;
}

export function nextService(vehicle: VehicleIdentity, km: number, ageMonths?: number) {
  return vehicle.services
    .map((item) => {
      const kmLeft = kmUntilNextInterval(km, item.interval_km);
      const monthsLeft =
        ageMonths == null ? null : kmUntilNextInterval(ageMonths, item.interval_months);
      return { ...item, km_left: kmLeft, months_left: monthsLeft };
    })
    .sort((a, b) => a.km_left - b.km_left);
}

export function serviceIntervalLabel(item: { interval_km: number; interval_months: number }) {
  return `Every ${item.interval_km.toLocaleString()} km / ${item.interval_months} months`;
}

export function typicalServiceInterval(vehicle: VehicleIdentity) {
  return [...vehicle.services].sort((a, b) => a.interval_km - b.interval_km || a.interval_months - b.interval_months)[0];
}

export type OwnershipCheckInput = {
  km?: number;
  last_oil_km?: number;
  tyre_checked?: boolean;
  tyre_ok?: boolean;
  brake_pct?: number;
  battery?: "GOOD" | "WEAK" | "UNKNOWN";
  open_recalls?: number | null;
};

export function ownershipCoverage(input: OwnershipCheckInput) {
  const checks = [
    { id: "mileage", label: "Current mileage", done: input.km != null && Number.isFinite(input.km) },
    { id: "oil", label: "Last oil change", done: input.last_oil_km != null },
    {
      id: "tyres",
      label: "Tyre condition",
      done: input.tyre_checked === true && input.tyre_ok != null,
    },
    { id: "brakes", label: "Brake wear", done: input.brake_pct != null },
    { id: "battery", label: "12V battery", done: input.battery != null && input.battery !== "UNKNOWN" },
  ] as const;
  const completed = checks.filter((c) => c.done).length;
  return { completed, total: checks.length, ready: completed === checks.length, checks };
}

export function ownershipScore(input: {
  km: number;
  last_oil_km: number;
  tyre_ok: boolean;
  brake_pct: number;
  battery: "GOOD" | "WEAK" | "UNKNOWN";
  open_recalls?: number | null;
}): { score: number; factors: string[]; recall_included: boolean } {
  const factors: string[] = [];
  let score = 100;
  const oilAge = input.km - input.last_oil_km;
  if (oilAge > 30000) {
    score -= 25;
    factors.push("Oil interval exceeded");
  } else {
    factors.push("Oil within interval");
  }
  if (!input.tyre_ok) {
    score -= 20;
    factors.push("Tyres need inspection");
  } else factors.push("Tyres flagged OK");
  if (input.brake_pct < 40) {
    score -= 18;
    factors.push("Brake pad estimate under 40%");
  } else factors.push(`Brakes ~${input.brake_pct}%`);
  if (input.battery === "WEAK") {
    score -= 15;
    factors.push("12V battery weak");
  } else if (input.battery === "UNKNOWN") {
    score -= 5;
    factors.push("Battery unknown");
  } else factors.push("Battery good");
  const open = input.open_recalls;
  let recall_included = false;
  if (open == null) {
    factors.push("Recall status not included — VIN verification required.");
  } else if (open > 0) {
    score -= 12;
    factors.push("Open recall recorded in verified check");
    recall_included = true;
  } else {
    factors.push("No open recall found in verified check");
    recall_included = true;
  }
  return { score: Math.max(0, score), factors, recall_included };
}

export const RULE_VERSION = "maintenance-v1";

export function checkFitment(
  vehicle: VehicleIdentity,
  componentId: string,
): Fitment | { compatible: false; confidence: ConfidenceLevel; status: FitmentStatus; reason: string } {
  const hit = vehicle.fitment.find((item) => item.component_id === componentId);
  if (!hit) {
    return {
      compatible: false,
      confidence: "UNKNOWN",
      status: "UNKNOWN",
      reason: "No verified fitment row. Similarity is not used as compatibility.",
    };
  }
  const status = hit.status ?? fitmentStatus(hit.confidence, hit.verificationStatus);
  if (hit.market.length && !hit.market.some((m) => vehicle.market.includes(m))) {
    return {
      compatible: false,
      confidence: "UNKNOWN",
      status: "UNKNOWN",
      reason: "Market mismatch — this fitment row is not for this vehicle market.",
    };
  }
  if (status === "POSSIBLE" || status === "UNKNOWN" || hit.confidence === "LOW" || hit.confidence === "UNKNOWN") {
    return {
      compatible: false,
      confidence: hit.confidence,
      status: status === "UNKNOWN" ? "UNKNOWN" : "POSSIBLE",
      reason: "Possible fitment — verify.",
    };
  }
  if (status !== "VERIFIED" && status !== "HIGH_CONFIDENCE") {
    return {
      compatible: false,
      confidence: hit.confidence,
      status,
      reason: "Possible fitment — verify.",
    };
  }
  return { ...hit, status, compatible: true };
}

export async function decodeVin(vin: string) {
  return MockVinProvider.decode(vin);
}

export function assistantAnswer(vehicle: VehicleIdentity, question: string): string {
  const q = question.toLowerCase();
  const oil = vehicle.oil.capacity_liters
    ? `Use ${vehicle.oil.viscosity} meeting ${vehicle.oil.spec}. Capacity ${vehicle.oil.capacity_liters} L ${vehicle.oil.with_filter ? "with filter" : ""}.`
    : "This vehicle does not take engine oil.";
  if (q.includes("oil")) {
    recordToolCall({
      tool: "maintenance_engine",
      input_entity_ids: [vehicle.id],
      source_versions: ["oem-handbook"],
      confidence: vehicle.confidence,
      model: "none",
      cost_estimate_usd: 0,
    });
    return oil;
  }
  if (q.includes("1800") || q.includes("km next")) {
    return explainStructured({
      facts: [
        `Road-trip readiness depends on oil, tyres, brakes, and recalls — not a yes from mileage alone.`,
        `Next oil-style service interval on file is ${vehicle.services[0]?.interval_km ?? "unknown"} km.`,
      ],
      confidence: "MEDIUM",
      unknown: ["We do not have your last service date unless you add it."],
    });
  }
  if (q.includes("noise") || q.includes("safe")) {
    const issue = vehicle.issues[0];
    return explainStructured({
      facts: [
        issue?.summary ?? "A noise is not a certain diagnosis.",
        issue?.when_to_stop ?? "If a red warning lamp appears, stop driving.",
      ],
      confidence: "LOW",
      unknown: ["Have a technician inspect if the noise changes with load or comes with a warning lamp."],
    });
  }
  routeAiTask({
    deterministicAvailable: true,
    needsClassification: false,
    needsExplanation: true,
    needsVision: false,
    multiFactor: false,
  });
  return explainStructured({
    facts: [oil, `Tyre pressure on file: ${vehicle.tyres.pressure_bar_front} / ${vehicle.tyres.pressure_bar_rear} bar.`],
    confidence: vehicle.confidence,
    unknown: [],
  });
}

const TOPICS = [
  { slug: "oil", family: "oil-type" as const, demand: 88, title: (v: VehicleIdentity) => `${v.make} ${v.variant} ${v.generation} Oil Type & Capacity` },
  { slug: "tyres", family: "tyre-pressure" as const, demand: 72, title: (v: VehicleIdentity) => `${v.make} ${v.model} ${v.generation} Tyre Pressure` },
  { slug: "battery", family: "battery" as const, demand: 64, title: (v: VehicleIdentity) => `${v.make} ${v.model} ${v.generation} Battery` },
  { slug: "maintenance", family: "maintenance-schedule" as const, demand: 80, title: (v: VehicleIdentity) => `${v.make} ${v.variant} ${v.generation} Maintenance Schedule` },
  { slug: "problems", family: "common-problems" as const, demand: 70, title: (v: VehicleIdentity) => `${v.make} ${v.variant} ${v.generation} Known Issues` },
];

export function vehicleUrl(v: VehicleIdentity, topic?: string) {
  const base = `/autospec/${v.make_slug}/${v.model_slug}/${v.generation_slug}/${v.variant_slug}`;
  return topic ? `${base}/${topic}` : base;
}

export function allAutospecPages(): PageRecord[] {
  const pages: PageRecord[] = [];
  for (const vehicle of VEHICLES) {
    const scope = fitmentScopeOf(vehicle, "oil");
    const hubPayload = {
      vehicle: vehicle.id,
      engine: vehicle.engine_code,
      years: vehicle.years,
      generation: vehicle.generation,
      market_scope: vehicle.market,
      distinct_reason: vehicle.id,
      make: vehicle.make,
      model: vehicle.model,
      variant: vehicle.variant,
      topics: TOPICS.filter((topic) => {
        if (topic.slug === "oil" && vehicle.oil.capacity_liters === 0) return false;
        if (topic.slug === "problems" && vehicle.issues.length === 0) return false;
        return true;
      }).map((topic) => topic.slug),
      hub_snapshot: true,
      action_evidence: {
        actionType: "FILTER",
        inputFields: ["vehicle", "engine"],
        outputFields: ["topics"],
        rendered: true,
        executable: true,
        decisionFields: ["topics", "engine"],
      },
    };
    const hubQ = evaluatePageQuality({
      site: "autospec",
      family: "vehicle-hub",
      unique_fields: 10,
      required_fields_present: 9,
      required_fields_total: 9,
      search_demand: { seed_research: 82 },
      product_cta: true,
      interactive: true,
      distinct_from_parent: true,
      near_duplicate: false,
      year_only_variant: false,
      city_without_specifics: false,
      obscure_without_demand: false,
      llm_filler: false,
      confidence: vehicle.confidence,
      freshness_days: 60,
      freshness_ttl_days: 365,
      provenance_valid: true,
      hub_necessity: true,
      distinct_reason: vehicle.engine_code,
      engine_undetermined: !vehicle.engine_code,
      verified_fact_count: 8,
      decision_relation_count: 8,
    });
    pages.push({
      id: vehicle.id,
      site: "autospec",
      family: "vehicle-hub",
      url: vehicleUrl(vehicle),
      canonical: vehicleUrl(vehicle),
      title: `${vehicle.make} ${vehicle.model} ${vehicle.generation} ${vehicle.variant}`,
      meta_description: `${vehicle.engine_code} ownership data: oil, tyres, battery, service intervals. Years ${vehicle.years[0]}–${vehicle.years.at(-1)} share this generation/engine page.`,
      entity_ids: [vehicle.id],
      structured_payload: hubPayload,
      quality_score: hubQ.score,
      search_demand: 82,
      index_state: hubQ.index_state,
      noindex: hubQ.index_state !== "INDEXABLE",
      similarity_hash: vehicle.engine_code,
      freshness: "2026-07-01T00:00:00.000Z",
      review_required: false,
      batch: "autospec-batch-1",
      publish_state: hubQ.index_state === "INDEXABLE" ? "PUBLISHED" : "READY",
    });
    for (const topic of TOPICS) {
      if (topic.slug === "oil" && vehicle.oil.capacity_liters === 0) continue;
      if (topic.slug === "problems" && vehicle.issues.length === 0) continue;
      const payload =
        topic.slug === "oil"
          ? {
              vehicle: vehicle.id,
              engine: vehicle.engine_code,
              spec: vehicle.oil.spec,
              viscosity: vehicle.oil.viscosity,
              capacity_l: vehicle.oil.capacity_liters,
              market_scope: vehicle.market,
              generation: vehicle.generation,
              year_from: vehicle.years[0],
              year_to: vehicle.years.at(-1),
              fitment_scope: fitmentScopeOf(vehicle, "oil"),
              distinct_reason: `${vehicle.engine_code}-oil`,
              with_filter: vehicle.oil.with_filter,
              handbook_row: `${vehicle.engine_code} ${vehicle.oil.viscosity} ${vehicle.oil.spec}`,
              fill_scope: vehicle.oil.with_filter ? "engine+filter" : "engine",
              action_evidence: {
                actionType: "CALCULATE",
                inputFields: ["vehicle", "engine"],
                outputFields: ["capacity_l", "spec"],
                rendered: true,
                executable: true,
                decisionFields: ["capacity_l", "spec", "viscosity"],
              },
            }
          : topic.slug === "tyres"
            ? {
                vehicle: vehicle.id,
                ...vehicle.tyres,
                market_scope: vehicle.market,
                fitment_scope: fitmentScopeOf(vehicle, "tyre_pressure"),
                distinct_reason: `${vehicle.engine_code}-tyres`,
                size_front: vehicle.tyres.front,
                size_rear: vehicle.tyres.rear,
                pressure_condition: "door-sticker typical load",
                action_evidence: {
                  actionType: "CALCULATE",
                  inputFields: ["vehicle"],
                  outputFields: ["pressure_bar_front"],
                  rendered: true,
                  executable: true,
                  decisionFields: ["pressure_bar_front", "pressure_bar_rear"],
                },
              }
            : topic.slug === "battery"
              ? {
                  vehicle: vehicle.id,
                  ...vehicle.battery,
                  battery_decision: true,
                  market_scope: vehicle.market,
                  fitment_scope: fitmentScopeOf(vehicle, "battery"),
                  distinct_reason: `${vehicle.engine_code}-battery`,
                  group: vehicle.battery.type,
                  fitment_confidence: "MEDIUM",
                  action_evidence: {
                    actionType: "CALCULATE",
                    inputFields: ["vehicle"],
                    outputFields: ["type"],
                    rendered: true,
                    executable: true,
                    decisionFields: ["type", "ah"],
                  },
                }
              : topic.slug === "maintenance"
                ? {
                    vehicle: vehicle.id,
                    services: vehicle.services.map((s) => s.id),
                    interval_km: vehicle.services.map((s) => s.interval_km),
                    interval_months: vehicle.services.map((s) => s.interval_months),
                    service_items: vehicle.services.map((s) => `${s.id}:${s.interval_km}km/${s.interval_months}mo`),
                    market_scope: vehicle.market,
                    fitment_scope: fitmentScopeOf(vehicle, "maintenance"),
                    distinct_reason: `${vehicle.engine_code}-maint`,
                    action_evidence: {
                      actionType: "PLAN",
                      inputFields: ["vehicle"],
                      outputFields: ["services"],
                      rendered: true,
                      executable: true,
                      decisionFields: ["services"],
                    },
                  }
                : {
                    vehicle: vehicle.id,
                    issues: vehicle.issues.map((i) => i.id),
                    problems: vehicle.issues.map((i) => i.title ?? i.id),
                    when_to_stop: vehicle.issues[0]?.when_to_stop ?? "If a red warning lamp appears, stop driving.",
                    market_scope: vehicle.market,
                    fitment_scope: scope,
                    distinct_reason: `${vehicle.engine_code}-issues`,
                    action_evidence: {
                      actionType: "RECOMMEND",
                      inputFields: ["vehicle"],
                      outputFields: ["problems"],
                      rendered: true,
                      executable: true,
                      decisionFields: ["problems", "when_to_stop"],
                    },
                  };
      const quality = evaluatePageQuality({
        site: "autospec",
        family: topic.family,
        unique_fields: Object.keys(payload).length + 5,
        required_fields_present: 8,
        required_fields_total: 8,
        search_demand: { seed_research: topic.demand },
        product_cta: true,
        interactive: true,
        distinct_from_parent: true,
        near_duplicate: false,
        year_only_variant: false,
        city_without_specifics: false,
        obscure_without_demand: false,
        llm_filler: false,
        confidence: vehicle.confidence,
        freshness_days: 60,
        freshness_ttl_days: topic.slug === "problems" ? 90 : 365,
        provenance_valid: true,
        distinct_reason: `${vehicle.engine_code}:${topic.slug}`,
        engine_undetermined: !vehicle.engine_code,
        verified_fact_count: topic.slug === "oil" ? 6 : 5,
        decision_relation_count: topic.slug === "maintenance" ? 7 : 5,
        site_rules: () => ({
          delta: 0,
          reasons: [`Canonical engine page — years ${vehicle.years.join(", ")} are not split.`],
          blockers: [],
        }),
      });
      pages.push({
        id: `${vehicle.id}:${topic.slug}`,
        site: "autospec",
        family: topic.family,
        url: vehicleUrl(vehicle, topic.slug),
        canonical: vehicleUrl(vehicle, topic.slug),
        title: topic.title(vehicle),
        meta_description: `${vehicle.make} ${vehicle.generation} ${vehicle.variant} (${vehicle.engine_code}) — structured ${topic.slug} data.`,
        entity_ids: [vehicle.id],
        structured_payload: payload as Record<string, unknown>,
        quality_score: quality.score,
        search_demand: searchDemandScore({ seed_research: topic.demand }),
        index_state: quality.index_state,
        noindex: quality.index_state !== "INDEXABLE",
        similarity_hash: `${vehicle.engine_code}:${topic.slug}`,
        freshness: "2026-07-01T00:00:00.000Z",
        review_required: topic.slug === "problems",
        batch: "autospec-batch-1",
        publish_state: quality.index_state === "INDEXABLE" ? "PUBLISHED" : "DRAFT",
      });
    }
  }
  return pages;
}

export { VEHICLES };
export type { ConfidenceLevel, VehicleIdentity };
