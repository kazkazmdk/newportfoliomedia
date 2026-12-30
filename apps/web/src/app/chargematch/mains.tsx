import Link from "next/link";
import type { ChargerProfile } from "@penta/chargematch";
import { hardwareName } from "./labels";

export function MainsOnly({charger}:{charger?:ChargerProfile}) {
  const block = charger && hardwareName(charger.name);
  return <main className="in-section in-stack" data-page-title={"Mac mini (M4)"+(block?" avec "+block:"")+" · Alimentation secteur"}>
    <p className="in-kicker">Ordinateur de bureau · Alimentation secteur</p>
    <h1>Mac mini (M4)</h1>
    <p className="in-big">Le Mac mini se branche sur le secteur. Ses ports USB-C ne servent pas à alimenter l’ordinateur.</p>
    {charger && <p>Le bloc {block} peut fournir jusqu’à {charger.total_watts} W au total. Même avec un câble de plus forte puissance, il ne remplace pas le cordon secteur du Mac mini.</p>}
    <Link href="/chargematch" className="ed-action">Changer d’appareil</Link>
  </main>;
}
