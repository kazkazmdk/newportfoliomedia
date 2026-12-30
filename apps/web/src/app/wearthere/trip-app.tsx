"use client";

import { DESTINATIONS, type StyleId } from "@penta/wearthere";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Journal } from "./journal";

function validDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
}

export function TripApp() {
  const params = useSearchParams();
  const dest = DESTINATIONS.find(d => d.slug === (params.get("city") ?? "rome"));
  const start = params.get("start") ?? "2027-07-12";
  const end = params.get("end") ?? "2027-07-16";
  const style = params.get("style") as StyleId;
  if (!dest || !validDate(start) || !validDate(end) || end < start) {
    return <main className="in-section in-stack"><h1>Voyage introuvable</h1>
      <p>Vérifiez la ville et les dates du séjour.</p><Link className="ed-action" href="/wearthere/trip">Choisir un voyage</Link></main>;
  }
  return <Journal key={params.toString()} dest={dest} options={Object.fromEntries(params.entries())} visit={{start,end,style:["classic","minimal","business","streetwear","casual","outdoor","luxury"].includes(style) ? style : "classic"}}/>;
}
