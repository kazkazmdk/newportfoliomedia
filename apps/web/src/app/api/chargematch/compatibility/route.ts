import { NextResponse } from "next/server";
import { CABLES, compatibility, getCharger, getDevice } from "@penta/chargematch";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { readJsonBody } from "@/lib/read-json";

export async function POST(request: Request) {
  const limited = rateLimit(`chargematch:${clientKey(request)}`, 60);
  if (!limited.ok) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  const parsed = await readJsonBody<{ device?: string; charger?: string; cable?: string }>(request);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  const device = getDevice(parsed.value.device ?? "");
  const charger = getCharger(parsed.value.charger ?? "");
  if (!device || !charger) {
    return NextResponse.json({ error: "unknown_entity", confidence: "UNKNOWN" }, { status: 404 });
  }
  const cable = CABLES.find(c => c.slug === (parsed.value.cable ?? "apple-usbc-60w"));
  if (!cable) return NextResponse.json({error:"unknown_cable"},{status:404});
  const result = compatibility(device, charger, cable);
  const supported = device.connector === "USB-C" && !/^a/i.test(charger.ports[0].id) && (result.max_power ?? 0) >= device.min_watts;
  if (!supported) return NextResponse.json({compatible:false, max_power:null, connector:device.connector});
  return NextResponse.json({
    cable_watts:cable.max_watts,
    comparison_only:device.slug==="iphone-16",
    compatible: result.compatible,
    safe: result.safe,
    safety_note: result.safety_note,
    max_power: result.max_power,
    protocol: result.protocol,
    bottleneck: result.bottleneck,
    confidence: result.confidence,
    tag: result.tag,
    explanation: result.explanation,
    evidence: result.evidence,
    theoretical: result.theoretical,
    rule_version: result.rule_version,
    trace: result.trace,
  });
}
