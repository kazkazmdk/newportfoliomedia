import {searchCopy} from "@/app/wearthere/search";
import { Suspense } from "react";
import { pageMeta } from "@/lib/seo";
import { TripApp } from "../trip-app";

export const metadata = pageMeta({
  ...searchCopy("/wearthere/trip"),
  canonical: "/wearthere/trip",
  noindex: true,
});

export default function TripPage() {
  return (
    <Suspense fallback={<p>Préparation des tenues…</p>}>
      <TripApp />
    </Suspense>
  );
}
