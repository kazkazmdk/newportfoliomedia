"use client";

import { cityFr } from "@/lib/cities-fr";
import dynamic from "next/dynamic";
import { ROUTES } from "@penta/tripcost";
import { corridorKind } from "./geo";

const RealWorldMap = dynamic(
  () => import("./real-map").then((mod) => mod.RealWorldMap),
  { ssr: false, loading: () => <div className="tc-realmap-state"><span>Chargement de la carte…</span></div> },
);

function placeName(slug?: string) {
  if (!slug) return "";
  return cityFr(ROUTES.flatMap((route) => [route.from, route.to]).find((place) => place.slug === slug)?.name ?? slug.replaceAll("-", " "));
}

export function RouteMap({
  from,
  to,
  mode = "train",
  compact = false,
  tollsModelled = false,
  evChargeModelled = false,
}: {
  from?: string;
  to?: string;
  mode?: string;
  compact?: boolean;
  tollsModelled?: boolean;
  evChargeModelled?: boolean;
}) {
  const corridor = corridorKind(mode);
  const fromName = placeName(from);
  const toName = placeName(to);
  return (
    <div className={`tc-map${compact ? " is-compact" : ""}`} data-mode={mode} data-best-mode={mode} data-map="world">
      <div className="tc-map-meta">
        <span>Repères géographiques</span>
        <span className="tc-mono">{fromName} – {toName}</span>
      </div>
      <RealWorldMap from={from} to={to} mode={mode} fromName={fromName} toName={toName} />
      <div className="tc-map-caption">
        <p className="tc-map-note">
          {corridor.kind === "great-circle" ? "Arc indicatif entre les villes, sans plan de vol." : "Liaison entre les villes, sans guidage routier."}
        </p>
        <p className="tc-map-legend" aria-hidden="true">
          <span><i /> {fromName} – {toName}</span>
          {mode === "car" && tollsModelled ? <span className="is-schematic">Péages estimés</span> : null}
          {mode === "ev" && evChargeModelled ? <span className="is-schematic">Recharges estimées</span> : null}
        </p>
      </div>
    </div>
  );
}
