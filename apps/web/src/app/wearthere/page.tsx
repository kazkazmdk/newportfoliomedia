import {searchCopy} from "@/app/wearthere/search";
import { cityFr } from "@/lib/cities-fr";
import { DESTINATIONS } from "@penta/wearthere";
import Link from "next/link";
import { Collection } from "@/components/edition/collection";
import { pageMeta } from "@/lib/seo";
import { Photo } from "@/components/edition/photo";
import { RomeEdit } from "./rome-edit";

export const metadata = pageMeta({
  ...searchCopy("/wearthere"),
  canonical: "/wearthere",
});

export default function WearthereHome() {
  return (
    <main>
      <RomeEdit />
      <details className="ed-directory" id="destinations">
        <summary>Explorer toutes les destinations</summary>
        <nav>{DESTINATIONS.map(d => <Link key={d.id} href={`/wearthere/${d.slug}`}>{cityFr(d.city)}</Link>)}</nav>
      </details>
    <Collection site="wearthere"/>
      <section className="wt-shop">
        <h2>À glisser dans le sac</h2>
        <div>
          <article><figure><Photo id="wear-146" fit="contain"/></figure><h3>Pour les heures au soleil</h3><p>Un bord large à Rome, une jugulaire pour les jours de vent.</p></article>
          <article><figure><Photo id="wear-113"/></figure><h3>Pour marcher jusqu’au soir</h3><p>Une paire en toile déjà assouplie pour les journées sèches.</p></article>
          <article><figure><Photo id="wear-140"/></figure><h3>Pour un week-end léger</h3><p>Un sac souple, à mesurer une fois rempli avant le vol.</p></article>
        </div>
      </section>
    </main>
  );
}
