import {searchCopy} from "@/app/wearthere/search";
import Link from "next/link";
import { cityFr } from "@/lib/cities-fr";
import { notFound } from "next/navigation";
import { DESTINATIONS, allWeartherePages, destinationSurfaces, resolveWearPeriod } from "@penta/wearthere";
import { pageMeta } from "@/lib/seo";
import { Journal } from "@/app/wearthere/journal";

export function generateStaticParams() {
  return DESTINATIONS.flatMap((d) =>
    destinationSurfaces(d).map((s) => ({ city: d.slug, month: s.slug })),
  );
}

export async function generateMetadata({ params }: { params: Promise<{ city: string; month: string }> }) {
  const { city, month } = await params;
  const page = allWeartherePages().find((p) => p.url === `/wearthere/${city}/${month}/what-to-wear`);
  return pageMeta({
    ...searchCopy(`/wearthere/${city}/${month}/what-to-wear`),
    canonical: page?.canonical ?? `/wearthere/${city}/${month}/what-to-wear`,
    noindex: !page || page.noindex,
  });
}

export default async function WearPeriodPage({ params, searchParams }: { params: Promise<{ city: string; month: string }>; searchParams: Promise<Record<string,string | string[] | undefined>> }) {
  const { city, month } = await params;
  const dest = DESTINATIONS.find((d) => d.slug === city);
  if (!dest) notFound();
  const resolved = resolveWearPeriod(dest, month);
  if (!resolved) return <main className="in-section in-stack"><h1>{cityFr(dest.city)}</h1>
    <p>Cette période n’est pas disponible pour cette destination. Choisissez un mois ou indiquez vos dates de voyage.</p>
    <Link className="ed-action" href={`/wearthere/${city}`}>Consulter les douze mois</Link>
    <Link className="ed-text" href={`/wearthere/trip?city=${city}`}>Choisir mes dates</Link>
  </main>;
  return <Journal key={city+month} dest={dest} period={month} options={await searchParams} />;
}
