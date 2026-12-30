import {Bonus} from "@/app/fixcode/bonus";
import {Reports} from "@/components/edition/field-reports";
import { QuoteView } from "../../../quote-view";
import { SaveCase } from "@/components/edition/saved";
import {searchCopy} from "@/app/fixcode/search";
import { MotionGuide } from "@/components/edition/motion-guide";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ALL_ERRORS, ALL_SYMPTOMS, getError, getSymptom, diagnose, initialState } from "@penta/fixcode";
import { allFixcodePages } from "@penta/fixcode";
import { pageMeta } from "@/lib/seo";
import { Feedback } from "@/components/feedback";
import { NextAction } from "@/components/next-action";
import { observation, explainCause } from "../../../observations";
import { GuidePhoto, GuideInfo, washerCircuit, isBoschLeak, LeakPrecautions, ShutoffDiagram } from "../../../guide";
import { fr, meaning, reasonFor } from "../../../french";
import { Icon } from "@/components/edition";

export function generateStaticParams() {
  const errors = ALL_ERRORS.map((item) => ({
    brand: item.brand_slug,
    appliance: item.appliance_slug,
    code: item.code_slug,
  }));
  const symptoms = ALL_SYMPTOMS.filter((item) => item.brand_slug).map((item) => ({
    brand: item.brand_slug!,
    appliance: item.appliance_slug,
    code: item.symptom_slug,
  }));
  return [...errors, ...symptoms];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ brand: string; appliance: string; code: string }>;
}) {
  const { brand, appliance, code } = await params;
  const page = allFixcodePages().find((item) => item.url === `/fixcode/${brand}/${appliance}/${code}`);
  return pageMeta({
    ...searchCopy(`/fixcode/${brand}/${appliance}/${code}`),
    canonical: page?.canonical ?? `/fixcode/${brand}/${appliance}/${code}`,
    noindex: !page || page.noindex,
  });
}

export default async function ErrorPage({
  params,
}: {
  params: Promise<{ brand: string; appliance: string; code: string }>;
}) {
  const { brand, appliance, code } = await params;
  const error = getError(brand, appliance, code);
  const symptom = getSymptom(brand, appliance, code);
  const profile = error ?? symptom;
  if (!profile) notFound();
  const isError = "code" in profile;
  const schema = isError
    ? {
        "@context": "https://schema.org",
        "@type": "TechArticle",
        headline: searchCopy(`/fixcode/${brand}/${appliance}/${code}`).title,
        description: meaning(profile.meaning),
        about: `${profile.brand} · ${fr(appliance)} · ${error!.code}`,
      }
    : null;
  const guide = "/fixcode/diagnose?" + new URLSearchParams({ brand, appliance, code: "code" in profile ? profile.code : profile.symptom_slug });
  const result = diagnose(profile, initialState(profile));
  const first = result.next_question;
  const leak = isBoschLeak(profile);
  const danger = leak || result.self_service_blocked || result.safety_ceiling === "STOP_USE";
  const circuit = danger ? undefined : washerCircuit(profile);
  const source = profile.provenance.find(row => row.source_url);
  const title = "code" in profile ? profile.code : fr(profile.symptom);
  const water = appliance === "washer" && /inlet|tap|water supply|fill/i.test(profile.meaning);
  return <main data-page-title={profile.brand+" · "+fr(appliance)+" · "+title}>
    {schema && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />}
    <div className="fc-lead">
      <div className="in-stack">
        <Link className="in-kicker ed-text" href={`/fixcode/${brand}/${appliance}`}>{profile.brand} · {fr(appliance)}</Link>
        <h1 className="fc-code-giant">{title}</h1>
        {isError && <h2>{meaning(profile.meaning)}</h2>}
        {!danger && <p className="fc-reminder">{appliance==="oven"?"Laissez le four refroidir. Ne rallumez pas le gril pour répondre. En cas d’odeur de brûlé, faites contrôler le four.":appliance==="dryer"?"Arrêtez le sèche-linge. Ne relancez pas de cycle pour vérifier le débit d’air. En cas d’odeur de brûlé, contactez un technicien.":"En cas de fuite ou d’odeur de brûlé, cessez d’utiliser l’appareil et contactez un technicien. Observez à distance, sans démontage."}</p>}
        {leak ? <LeakPrecautions/> : danger ? <p className="fc-stop">Arrêtez l’appareil et contactez un technicien. Ne tentez aucune réparation.</p> :
          first && <div className="fc-do-first"><p className="in-kicker">Première vérification</p><p className="in-big">{fr(first.text)}</p></div>}
        <Link className="ed-action" href={leak ? guide+"#releve" : guide}>{leak ? "Préparer mon appel" : danger ? "Consulter les précautions" : "Commencer le diagnostic"} <Icon name="right" /></Link>
        <a className="ed-text" href="#devis">Comparer mon devis au prix du neuf</a>
        <a className="ed-text" href="#facture">Voir les montants réellement payés</a>
      </div>
      {leak ? <ShutoffDiagram/> : circuit ? <a href="#en-images" className="fc-video-link">
        <GuidePhoto brand={brand} appliance={appliance} subject={circuit === "drain" ? "drain hose" : "inlet"} water={circuit === "inlet"}/>
        <span>Voir le tuyau en vidéo <Icon name="right" /></span>
      </a> : <GuidePhoto brand={brand} appliance={appliance} subject={code+" "+profile.meaning+("symptom" in profile ? " "+profile.symptom : "")} water={water}/>}
    </div>
    {circuit && <MotionGuide site="fixcode" circuit={circuit} next={{href:guide, label:"Passer aux questions"}}/>}
    <section className="in-section in-split">
      <div className="in-stack">
        <h2>{danger?"À préparer pour le technicien":"Ce qui s’est passé avant l’arrêt"}</h2>
        <p>{observation(appliance,code+" "+profile.meaning)}</p>
        {!danger && first && <details><summary>Pourquoi cette première question ?</summary><p>{reasonFor(first.why)}</p></details>}
        {!danger && profile.questions.filter(q=>q.id!==first?.id).map(q => <details key={q.id}>
          <summary>{fr(q.text)}</summary>
          <p>{reasonFor(q.why)}</p>
        </details>)}
        {isError && !danger && <Link className="ed-text" href={guide + "&mode=scan"}>Relire le code sur une photo</Link>}
        <SaveCase site="fixcode" label="Garder cette fiche" name={fr(appliance)+" "+profile.brand+" · "+title}
          detail={danger?"Consignes de sécurité et appel au réparateur":"Reprendre les vérifications guidées"} url={guide}/>
        <Link className="ed-text" href={guide+"#releve"}>Préparer le relevé pour le réparateur</Link>
      </div>
      <div className="in-stack in-panel">
        <h2>{danger?"À faire contrôler en atelier":"Causes possibles"}</h2><p>{danger?"Ces pistes sont destinées au technicien. Gardez l’appareil à l’arrêt.":"Plusieurs pannes donnent le même signe. Les durées et les prix sont des estimations, à confirmer sur devis."}</p>
        {profile.causes.map(c => <div key={c.id}><h3>{fr(c.name)}</h3>
          {!danger && <p>{fr(c.safety)}{c.time_minutes>0 && " · "+c.time_minutes+" min"}{c.cost_eur_max > 0 && ` · ${c.cost_eur_min} à ${c.cost_eur_max} €`}</p>}
          {explainCause(fr(c.name)) && <p>{explainCause(fr(c.name))}</p>}
        </div>)}
      </div>
    </section>
    <section className="in-section in-split">
      <div className="in-stack">
        <GuideInfo profile={profile} />
        {"related_symptoms" in profile && profile.related_symptoms.map(slug => {
          const s = getSymptom(brand, appliance, slug);
          return s ? <Link key={slug} href={`/fixcode/${brand}/${appliance}/${s.symptom_slug}`}>{fr(s.symptom)}</Link> : null;
        })}
      </div>
      <div>
        <NextAction site="fixcode" entityId={profile.id} official={source?.source_url ? {
          href:source.source_url, label:"Consulter la source", sourceName:source.source_name ?? "Fabricant"
        } : undefined} />
        <Feedback site="fixcode" entityId={profile.id} />
      </div>
    </section>
    <Reports key={"invoice-"+profile.id} site="fixcode" entity={profile.id} title={profile.brand+" · "+fr(appliance)+" · "+title}><Bonus appliance={appliance}/></Reports>
    <QuoteView key={profile.id} subject={profile.brand+" · "+fr(appliance)+" · "+title} stop={danger||leak}/>
  </main>;
}
