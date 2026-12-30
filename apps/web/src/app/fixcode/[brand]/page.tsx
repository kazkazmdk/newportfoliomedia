import {searchCopy} from "@/app/fixcode/search";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ALL_ERRORS, BRANDS } from "@penta/fixcode";
import { pageMeta } from "@/lib/seo";
import { Icon } from "@/components/edition";
import { CodeList } from "../code-list";
import { fr,meaning } from "../french";
import { GuidePhoto } from "../guide";

export function generateStaticParams() {
  return BRANDS.map((brand) => ({ brand: brand.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ brand: string }> }) {
  const { brand } = await params;
  const row = BRANDS.find((item) => item.slug === brand);
  if (!row) return {};
  return pageMeta({
    ...searchCopy(`/fixcode/${brand}`),
    canonical: `/fixcode/${brand}`,
  });
}

export default async function BrandHub({ params }: { params: Promise<{ brand: string }> }) {
  const { brand } = await params;
  const row = BRANDS.find((item) => item.slug === brand);
  if (!row) notFound();
  const errors = ALL_ERRORS.filter((item) => item.brand_slug === brand);
  const appliances = [...new Set(errors.map((item) => item.appliance_slug))];
  return <main>
    <div className="fc-lead">
      <div className="in-stack">
        <p className="in-kicker">Guides par marque · {errors.length} codes</p>
        <h1>{row.name}</h1>
        <p className="in-big">Quel appareil affiche le message ? Choisissez-le pour retrouver le code et savoir quand arrêter les vérifications.</p>
        <a className="ed-action" href="#appareils">Choisir mon appareil <Icon name="down" /></a>
      </div>
      <GuidePhoto brand={brand}/>
    </div>
    <div id="appareils" className="in-section in-split">
      <h2>Vos appareils</h2>
      <div>{appliances.map(item => <Link className="in-row" key={item} href={`/fixcode/${brand}/${item}`}>
        <strong className="fc-count">{fr(item)}</strong>
        <span>{errors.filter(e => e.appliance_slug === item).length} codes <Icon name="right" /></span>
      </Link>)}
      {!errors.length && <p>Aucun code référencé pour cette marque.</p>}</div>
    </div>
    <section className="in-section in-stack" id="codes">
      <h2>Chercher un code {row.name}</h2>
      <p>Un même code peut avoir plusieurs sens. Choisissez la ligne qui correspond à votre appareil.</p>
      <CodeList entries={errors.map(e=>({code:e.code,text:fr(e.appliance_slug)+" · "+meaning(e.meaning),href:`/fixcode/${brand}/${e.appliance_slug}/${e.code_slug}`}))}/>
    </section>
  </main>;
}
