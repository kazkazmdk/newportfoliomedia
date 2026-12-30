import {searchCopy} from "@/app/tripcost/search";
import { notFound } from "next/navigation";
import { ROUTES, getRoute } from "@penta/tripcost";
import { pageMeta } from "@/lib/seo";
import { Suspense } from "react";
import { RouteCompare } from "../../../../route-compare";

export function generateStaticParams() {
  return ROUTES.map((r) => ({ from: r.from.slug, to: r.to.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ from: string; to: string }> }) {
  const { from, to } = await params;
  const route = getRoute(from, to);
  if (!route) return {};
  return pageMeta({
    ...searchCopy(`/tripcost/${from}/to/${to}/driving-cost`),
    canonical: `/tripcost/${from}/to/${to}/driving-cost`,
  });
}

export default async function DrivingPage({ params }: { params: Promise<{ from: string; to: string }> }) {
  const { from, to } = await params;
  const route = getRoute(from, to);
  if (!route) notFound();
  return <Suspense fallback={<p>Calcul des frais…</p>}>
    <RouteCompare route={route} driving />
  </Suspense>;
}
