import Image from "next/image";

// The four editorial photographs share a 3:2 sheet. Centre one cell without stretching it.
export function Tile({sheet,cell,alt}:{sheet:"interventions"|"models"|"weekends"|"bench"|"escapades"|"waterdetail"|"atelierparts"|"escales"|"horizons"|"city"|"cloth"|"appliance"|"charge";cell:number;alt:string}) {
  const x = cell % 2 ? 75 : 25;
  const y = cell >= 2 ? 75 : 25;
  return <span className="ed-tile" data-cell={cell}>
    <Image unoptimized loading="eager" width={1536} height={1024} alt={alt} src={`/signatures/${sheet}.webp`}
      style={{transform:`translate(-${x}%, -${y}%)`}}/>
  </span>;
}
