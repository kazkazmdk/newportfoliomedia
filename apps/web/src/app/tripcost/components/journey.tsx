import { Tile } from "@/components/edition/tile";
import type { RouteRecord } from "@penta/tripcost";
import { cityFr } from "@/lib/cities-fr";
import { coordOf } from "./geo";

export function Journey({route}:{route:RouteRecord}) {
  const {from,to,km} = route;
  const a = coordOf(from.slug), b = coordOf(to.slug);
  const tilt = a && b ? Math.round(30*Math.tanh((b.lat-a.lat)/5)) : 0;
  const start = 80+tilt, end = 80-tilt;
  const path = `M 24 ${start} Q 260 -22 496 ${end}`;
  const ends = [from.slug,to.slug];
  const posters: Record<string,number> = {london:0,berlin:1,lisbon:2,amsterdam:3};
  const poster=posters[to.slug] ?? posters[from.slug];
  const art = (from.country === "UK") !== (to.country === "UK") ? 1 :
    ends.includes("lille") ? 0 : ends.some(c=>["munich","zurich","geneva","salzburg","innsbruck"].includes(c)) ? 2 :
    ends.some(c=>["nice","marseille","barcelona","valencia","naples","genoa","split"].includes(c)) ? 3 : null;
  return <div className="tc-journey">
    {poster!==undefined ? <Tile sheet="escapades" cell={poster} alt={["Londres depuis la Tamise","Berlin et la Spree","Tramway de Lisbonne","Canal d’Amsterdam"][poster]}/> : art!==null && <Tile sheet="horizons" cell={art} alt="Paysage illustré du voyage"/>}
    <div>
      <span>{cityFr(from.name)}</span><b>{km.toLocaleString("fr-FR")} km aller</b><span>{cityFr(to.name)}</span>
      <svg viewBox="0 0 520 132" aria-hidden="true">
        <path d={path} stroke="white" fill="none" strokeWidth="9" />
        <path d={path} stroke="#fb5c16" fill="none" strokeDasharray="9 5" strokeWidth="6"/>
        <circle cx="24" cy={start} r="12" fill="#003d37" stroke="white" strokeWidth="5"/>
        <circle cx="496" cy={end} r="12" fill="#fb5c16" stroke="white" strokeWidth="5"/>
      </svg>
    </div>
  </div>;
}
