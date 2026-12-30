import {searchCopy} from "@/app/chargematch/search";
import { Collection } from "@/components/edition/collection";
import { pageMeta } from "@/lib/seo";
import { Photo } from "@/components/edition/photo";
import { CableTest } from "./cable-test";

export const metadata = pageMeta({
  ...searchCopy("/chargematch"),
  canonical: "/chargematch",
});

export default function ChargematchHome() {
  return <main><CableTest />
    <section className="cm-detail-strip">
      <figure><Photo id="charge-10"/></figure>
      <div><h2>Que signifie « 100 W » sur le câble ?</h2>
      <p>C’est la puissance que le câble peut transporter. Avec un chargeur de 30 W, elle restera au plus à 30 W. Si deux appareils partagent le bloc, lisez aussi la ligne « C1 + C2 » sur son étiquette.</p>
      <a className="ed-text" href="/chargematch/kit">Répartir mes appareils sur les ports</a></div>
    </section>
    <Collection site="chargematch"/></main>;
}
