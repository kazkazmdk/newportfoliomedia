import {searchCopy} from "@/app/autospec/search";
import Link from "next/link";
import { notFound } from "next/navigation";
import { VEHICLES, allAutospecPages, getVehicle, vehicleUrl } from "@penta/autospec";
import { pageMeta } from "@/lib/seo";
import { VehicleFile } from "@/app/autospec/vehicle";

export function generateStaticParams() {
  const topics = ["oil", "tyres", "battery", "maintenance", "problems"];
  return VEHICLES.flatMap((v) =>
    topics
      .filter((t) => !(t === "oil" && v.oil.capacity_liters === 0))
      .map((topic) => ({
        make: v.make_slug,
        model: v.model_slug,
        gen: v.generation_slug,
        variant: v.variant_slug,
        topic,
      })),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ make: string; model: string; gen: string; variant: string; topic: string }>;
}) {
  const { make, model, gen, variant, topic } = await params;
  const v = getVehicle(make, model, gen, variant);
  if (!v) return {};
  const page = allAutospecPages().find((p) => p.url === vehicleUrl(v, topic));
  return pageMeta({
    ...searchCopy(`/autospec/${make}/${model}/${gen}/${variant}/${topic}`),
    canonical: page?.canonical ?? `/autospec/${make}/${model}/${gen}/${variant}/${topic}`,
    noindex: !page || page.noindex,
  });
}

export default async function TopicPage({
  params, searchParams,
}: {
  searchParams: Promise<{tyre?:string}>;
  params: Promise<{ make: string; model: string; gen: string; variant: string; topic: string }>;
}) {
  const { make, model, gen, variant, topic } = await params;
  const v = getVehicle(make, model, gen, variant);
  if (!v) notFound();
  if (!["oil","tyres","battery","maintenance","problems"].includes(topic)) notFound();
  if (topic === "oil" && !v.oil.capacity_liters) return <main className="in-section in-stack">
    <h1>{v.make} {v.model} · {v.variant}</h1>
    <p>Cette version électrique n’utilise pas d’huile moteur. Retrouvez les contrôles des freins, des pneus et de la batterie dans son calendrier.</p>
    <Link className="ed-action" href={vehicleUrl(v,"maintenance")}>Voir l’entretien de ma version</Link>
  </main>;
  return <VehicleFile v={v} tyre={(await searchParams).tyre} topic={topic} />;
}
