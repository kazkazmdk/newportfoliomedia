import {searchCopy} from "@/app/fixcode/search";
import { MotionGuide } from "@/components/edition/motion-guide";
import { fr } from "./french";
import Link from "next/link";
import { ALL_ERRORS, BRANDS } from "@penta/fixcode";
import { Collection } from "@/components/edition/collection";
import { pageMeta } from "@/lib/seo";
import { Photo } from "@/components/edition/photo";
import { HomeScanner } from "./components/home-scanner";

export const metadata = pageMeta({
  ...searchCopy("/fixcode"),
  canonical: "/fixcode",
});

export default function FixcodeHome() {
  const popular = [...ALL_ERRORS].sort((a, b) => b.search_demand - a.search_demand).slice(0, 10);
  return (
    <main>
      <HomeScanner />
      <MotionGuide site="fixcode" circuit="inlet" next={{href:"#verification",label:"Revenir à ma vérification"}}/>
      <div className="ed-directory">
        <details id="code-index">
          <summary>Chercher un code affiché</summary>
          <nav>{popular.map(e => <Link key={e.id} href={`/fixcode/${e.brand_slug}/${e.appliance_slug}/${e.code_slug}`}>{e.brand} · {fr(e.appliance_slug)} · {e.code}</Link>)}</nav>
        </details>
        <details id="appliance-index">
          <summary>Guides par marque</summary>
          <nav>{BRANDS.map(b => <Link key={b.slug} href={`/fixcode/${b.slug}`}>{b.name}</Link>)}</nav>
        </details>
      </div>
    <Collection site="fixcode"/>
    <section className="fc-reperes">
      <div><h2>4C est le code. Et le modèle ?</h2>
      <p>Sur un lave-linge à hublot, cherchez l’étiquette sur le pourtour de la porte. Sur un modèle à chargement par le haut, regardez sous le couvercle.</p>
      <p>Le code apparaît sur l’écran. La référence du modèle est imprimée sur l’étiquette, souvent après « Model ». Si elle est hors de portée, regardez sur la facture.</p></div>
      <figure><Photo id="fix-11" caption="Ouverture frontale · Tambour Bosch"/></figure>
      <figure><Photo id="fixfr-30" caption="Ouverture par le haut"/></figure>
    </section></main>
  );
}
