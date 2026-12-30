import {searchCopy} from "@/app/autospec/search";
import { notFound } from "next/navigation";
import { VEHICLES, allAutospecPages, getVehicle, vehicleUrl } from "@penta/autospec";
import { pageMeta } from "@/lib/seo";
import { VehicleFile } from "@/app/autospec/vehicle";

export function generateStaticParams() {
  return VEHICLES.map((v) => ({
    make: v.make_slug,
    model: v.model_slug,
    gen: v.generation_slug,
    variant: v.variant_slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ make: string; model: string; gen: string; variant: string }>;
}) {
  const { make, model, gen, variant } = await params;
  const v = getVehicle(make, model, gen, variant);
  if (!v) return {};
  const page = allAutospecPages().find((p) => p.url === vehicleUrl(v));
  return pageMeta({
    ...searchCopy(`/autospec/${make}/${model}/${gen}/${variant}`),
    canonical: page?.canonical ?? `/autospec/${make}/${model}/${gen}/${variant}`,
    noindex: !page || page.noindex,
  });
}

export default async function VehicleHub({
  params, searchParams,
}: {
  searchParams: Promise<{tyre?:string}>;
  params: Promise<{ make: string; model: string; gen: string; variant: string }>;
}) {
  const { make, model, gen, variant } = await params;
  const v = getVehicle(make, model, gen, variant);
  if (!v) notFound();
  return <VehicleFile v={v} tyre={(await searchParams).tyre} />;
}
