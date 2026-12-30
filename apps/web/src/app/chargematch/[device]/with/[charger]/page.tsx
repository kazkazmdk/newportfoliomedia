import {searchCopy} from "@/app/chargematch/search";
import { MainsOnly } from "../../../mains";
import { notFound } from "next/navigation";
import { allChargematchPages, getCharger, getDevice } from "@penta/chargematch";
import { pageMeta } from "@/lib/seo";
import { deviceOemSource } from "@penta/chargematch";
import { PairStudio } from "../../../components/pair-studio";

export function generateStaticParams() {
  return allChargematchPages()
    .filter((p) => p.family === "can-charger-charge")
    .map((p) => {
      const parts = p.url.split("/").filter(Boolean);
      return { device: parts[1], charger: parts[3] };
    });
}

export async function generateMetadata({ params }: { params: Promise<{ device: string; charger: string }> }) {
  const { device, charger } = await params;
  const page = allChargematchPages().find((p) => p.url === `/chargematch/${device}/with/${charger}`);
  return pageMeta({
    ...searchCopy(`/chargematch/${device}/with/${charger}`),
    canonical: page?.canonical ?? `/chargematch/${device}/with/${charger}`,
    noindex: !page || page.noindex,
  });
}

export default async function PairPage({ params, searchParams }: { searchParams: Promise<Record<string,string|string[]|undefined>>; params: Promise<{ device: string; charger: string }> }) {
  const { device: dSlug, charger: cSlug } = await params;
  const device = getDevice(dSlug);
  const charger = getCharger(cSlug);
  if (dSlug === "mac-mini-m4" && charger) return <MainsOnly charger={charger}/>;
  if (!device || !charger) notFound();
  const oem = deviceOemSource(device.id);
  return (
    <PairStudio
      key={device.id+"+"+charger.id}
      initial={await searchParams}
      device={device}
      charger={charger}
      official={
        oem?.source_url
          ? {
              href: oem.source_url,
              label: "Consulter la fiche du fabricant",
              sourceName: oem.source_name ?? "Document du fabricant",
            }
          : undefined
      }
    />
  );
}
