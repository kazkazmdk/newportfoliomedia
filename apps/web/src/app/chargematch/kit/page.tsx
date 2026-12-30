import {searchCopy} from "@/app/chargematch/search";
import { pageMeta } from "@/lib/seo";
import { KitApp } from "../kit-app";

export const metadata = pageMeta({
  ...searchCopy("/chargematch/kit"),
  canonical: "/chargematch/kit",
  noindex: true,
});

export default async function KitPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  const values=await searchParams;
  return <KitApp initial={values}/>;
}
