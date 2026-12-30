import { notFound } from "next/navigation";
import { isSiteId } from "@penta/monetization";
import { pageMeta } from "@/lib/seo";
import { EmbedTool } from "@/components/embed-tool";
import "@/app/autospec/home.css";
import "@/app/fixcode/home.css";
import "@/app/chargematch/home.css";
import "@/app/tripcost/home.css";
import "@/app/wearthere/home.css";
import "@/app/autospec/inside.css";
import "@/app/fixcode/inside.css";
import "@/app/chargematch/inside.css";
import "@/app/tripcost/inside.css";
import "@/app/wearthere/inside.css";

export const metadata = pageMeta({
  title: "Les outils Penta",
  description: "Tester les outils de diagnostic, de comparaison et de planification.",
  canonical: "/embed",
  noindex: true,
});

export default async function EmbedPage({ params, searchParams }: {
  params: Promise<{ site: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { site } = await params;
  if (!isSiteId(site)) notFound();
  return <main className={`edition edition-${site} inside in-embed`} lang="fr">
    <EmbedTool site={site} query={await searchParams} />
  </main>;
}
