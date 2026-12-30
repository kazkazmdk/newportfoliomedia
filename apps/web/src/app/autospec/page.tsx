import {searchCopy} from "@/app/autospec/search";
import { Collection } from "@/components/edition/collection";
import { pageMeta } from "@/lib/seo";
import { Inspection } from "./inspection";

export const metadata = pageMeta({
  ...searchCopy("/autospec"),
  canonical: "/autospec",
});

export default function AutospecHome() {
  return <main>
      <Inspection />
      <Collection site="autospec"/>
    </main>;
}
