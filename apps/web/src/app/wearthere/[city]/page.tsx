import {searchCopy} from "@/app/wearthere/search";
import { notFound } from "next/navigation";
import { DESTINATIONS } from "@penta/wearthere";
import { pageMeta } from "@/lib/seo";
import { Journal } from "@/app/wearthere/journal";

export function generateStaticParams() {
  return DESTINATIONS.map((d) => ({ city: d.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ city: string }> }) {
  const { city } = await params;
  const dest = DESTINATIONS.find((d) => d.slug === city);
  if (!dest) return {};
  return pageMeta({
    ...searchCopy(`/wearthere/${city}`),
    canonical: `/wearthere/${city}`,
  });
}

export default async function CityHub({ params }: { params: Promise<{ city: string }> }) {
  const { city } = await params;
  const dest = DESTINATIONS.find((d) => d.slug === city);
  if (!dest) notFound();
  return <Journal dest={dest} />;
}
