import {searchCopy} from "@/app/autospec/search";
import { Suspense } from "react";
import { pageMeta } from "@/lib/seo";
import { GarageApp } from "../garage-app";

export const metadata = pageMeta({
  ...searchCopy("/autospec/garage"),
  canonical: "/autospec/garage",
  noindex: true,
});

export default function GaragePage() {
  return (
    <Suspense fallback={<p>Ouverture du garage…</p>}>
      <GarageApp />
    </Suspense>
  );
}
