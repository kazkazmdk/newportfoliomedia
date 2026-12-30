import { SaveCase } from "@/components/edition/saved";
import {searchCopy} from "@/app/fixcode/search";
import { MotionGuide } from "@/components/edition/motion-guide";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ALL_ERRORS, ALL_SYMPTOMS, APPLIANCES, BRANDS } from "@penta/fixcode";
import { pageMeta } from "@/lib/seo";
import { Icon } from "@/components/edition";
import { CodeList } from "../../code-list";
import { fr, meaning } from "../../french";
import { GuidePhoto } from "../../guide";

const firstLook:Record<string,string> = {
  washer:"À quel moment le cycle s’arrête-t-il ? Une cuve sèche au départ et du linge qui baigne dans l’eau à la fin indiquent deux pannes différentes.",
  dishwasher:"De l’eau dans la cuve ou sur le sol ? En cas de fuite, ne relancez aucun programme. Si le sol est mouillé, restez à distance.",
  fridge:"Le congélateur est-il encore froid ? Notez l’heure de la première alerte et gardez les portes fermées pour préserver les aliments.",
  dryer:"Le linge ressort humide ? Notez si le tambour tournait et si le cycle s’est arrêté avant la fin. En cas d’odeur de brûlé, cessez toute utilisation.",
  oven:"Quel mode était sélectionné avant l’arrêt ? Relevez le code et la température demandée sans rallumer le four.",
};
export function generateStaticParams() {
  return ALL_ERRORS.map((item) => ({ brand: item.brand_slug, appliance: item.appliance_slug })).filter(
    (row, index, all) => all.findIndex((item) => item.brand === row.brand && item.appliance === row.appliance) === index,
  );
}

export async function generateMetadata({ params }: { params: Promise<{ brand: string; appliance: string }> }) {
  const { brand, appliance } = await params;
  const name = BRANDS.find((item) => item.slug === brand)?.name;
  const applianceName = APPLIANCES.find((item) => item.slug === appliance)?.name;
  if (!name || !applianceName) return {};
  return pageMeta({
    ...searchCopy(`/fixcode/${brand}/${appliance}`),
    canonical: `/fixcode/${brand}/${appliance}`,
  });
}

export default async function ApplianceHub({
  params,
}: {
  params: Promise<{ brand: string; appliance: string }>;
}) {
  const { brand, appliance } = await params;
  const name = BRANDS.find((item) => item.slug === brand)?.name;
  const errors = ALL_ERRORS.filter((item) => item.brand_slug === brand && item.appliance_slug === appliance);
  const symptoms = ALL_SYMPTOMS.filter((item) => item.brand_slug === brand && item.appliance_slug === appliance);
  if (!name || !errors.length) notFound();
  return <main>
    <div className="fc-lead">
      <div className="in-stack">
        <Link className="in-kicker ed-text" href={`/fixcode/${brand}`}>{name} · Tous les appareils</Link>
        <h1>{fr(appliance)} <br/>{name}</h1>
        <p className="in-big">{firstLook[appliance]}</p>
        <SaveCase site="fixcode" name={fr(appliance)+" "+name} detail="Mes codes et symptômes" url={`/fixcode/${brand}/${appliance}#codes`} label="Garder cet appareil"/>
        <div className="in-actions"><a className="ed-action" href="#codes">{errors.length} codes</a>
        {!!symptoms.length && <a className="ed-action" href="#symptomes">Symptômes</a>}</div>
      </div>
      <GuidePhoto brand={brand} appliance={appliance} water={appliance === "washer"} />
    </div>
    <section className="in-section in-stack" id="codes">
      <h2>Qu’indique l’écran ?</h2>
      <p>Recopiez le code entier, lettres comprises.{!!symptoms.length && " Si l’écran reste vide, décrivez la panne en quelques mots."}</p>
      <CodeList entries={[
        ...errors.map(e=>({code:e.code,text:meaning(e.meaning),href:`/fixcode/${brand}/${appliance}/${e.code_slug}`})),
        ...symptoms.map(s=>({code:"",text:fr(s.symptom),observation:s.symptom_slug,href:`/fixcode/${brand}/${appliance}/${s.symptom_slug}`})),
      ]}/>
    </section>
    {!!symptoms.length && <section id="symptomes" className="in-section in-stack"><h2>Que se passe-t-il ?</h2>
      <div className="in-list">{symptoms.map(s => <Link key={s.id} className="in-row" href={`/fixcode/${brand}/${appliance}/${s.symptom_slug}`}>
        {fr(s.symptom)}<Icon name="right" /></Link>)}</div>
    </section>}
    {brand==="lg" && appliance==="washer" && <MotionGuide site="fixcode" circuit="drain"/>}
  </main>;
}
