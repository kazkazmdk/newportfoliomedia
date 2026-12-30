import {searchCopy} from "@/app/tripcost/search";
import { Suspense } from "react";
import { pageMeta } from "@/lib/seo";
import { HomeMap } from "./components/home-map";

export const metadata = pageMeta({
  ...searchCopy("/tripcost"),
  canonical: "/tripcost",
});

export default function TripcostHome() {
  return (
    <main>
      <Suspense fallback={<div className="voyage-scenery" aria-label="Chargement du trajet" />}>
        <HomeMap />
      </Suspense>
    </main>
  );
}
