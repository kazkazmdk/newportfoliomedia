import {searchCopy} from "@/app/fixcode/search";
import { Suspense } from "react";
import { pageMeta } from "@/lib/seo";
import { DiagnoseTool } from "../diagnose-tool";

export const metadata = pageMeta({
  ...searchCopy("/fixcode/diagnose"),
  canonical: "/fixcode/diagnose",
  noindex: true,
});

export default function DiagnosePage() {
  return (
    <Suspense fallback={<p>Préparation des vérifications…</p>}>
      <DiagnoseTool />
    </Suspense>
  );
}
