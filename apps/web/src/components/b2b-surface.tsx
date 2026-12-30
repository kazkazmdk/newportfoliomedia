import Link from "next/link";
import { References } from "./edition/reference";
import { b2bNav, type B2BPage } from "@/lib/b2b-catalog";
import { playgroundCurl, productStory } from "@/lib/b2b-product";
import { Photo, PhotoCredits } from "./edition/photo";
import type { PhotoId } from "./edition/photos";
import { EmbedTool } from "./embed-tool";
import { LeadForm } from "@/components/lead-form";

export function B2BSurface({ page }: { page: B2BPage }) {
  const { site, surface } = page;
  const story = productStory(site);
  const example = {
    fixcode:"Samsung 4C ou Bosch E15 ? Comparez la première consigne.",
    autospec:"Changez de moteur et comparez les opérations prévues.",
    wearthere:"Trois villes, trois départs. Comparez le poids de la valise.",
    chargematch:"Du MacBook à la montre, quel câble convient ?",
    tripcost:"Faites varier le nombre de billets et regardez le total."
  }[site];
  const curl = playgroundCurl(site, surface);
  const tab = b2bNav(site).findIndex(item=>item.href.endsWith("/"+surface));
  const photos:Record<typeof site,PhotoId[]>={
    fixcode:["fix-11","fixfr-30","fix-36","fix-4","fixfr-22","fix-57","fix-37"],
    autospec:["auto-79","auto-143","auto-102","auto-155","auto-55","auto-99","auto-114"],
    wearthere:["wear-140","wear-113","wear-101","wear-108","wear-99","wear-146","wear-125"],
    chargematch:["charge-10","charge-2","charge-11","charge-54","charge-25","charge-68","charge-59"],
    tripcost:["trip-35","trip-30","trip-10","trip-19","trip-17","trip-34","trip-16"]
  };
  const id=photos[site][tab];
  const fit=["fix-36","fixfr-22","fix-57","fix-37","wear-108","wear-101","wear-146","charge-59","charge-68","charge-25"].includes(id)?"contain":"cover";
  const query = Object.fromEntries(Object.entries(story.sample).map(([k,v])=>[k,String(v)]));
  return (
    <main>
      <section className="in-pro-hero">
        <div className="in-stack">
          <span className="in-kicker">{page.kicker}</span>
          <h1>{page.title}</h1>
          <p className="in-big">{page.lede}</p>
          {surface === "data" ? <a href="#sources" className="ed-action">Consulter les sources</a> :
            surface==="widgets" ? <Link className="ed-action" href={`/embed/${site}`}>Ouvrir le widget</Link> :
            surface==="contact-sales" ? <a href="#projet" className="ed-action">Préparer le brouillon</a> :
            <a href="#essai" className="ed-action">Tester l’exemple</a>}
        </div>
        <figure className="pro-image"><Photo id={id} fit={fit}/></figure>
      </section>
      <nav className="in-nav" aria-label="Espace professionnel">
        {b2bNav(site).map(item => (
          <Link key={item.href} href={item.href} aria-current={item.href.endsWith("/" + surface) ? "page" : undefined}>{item.label}</Link>
        ))}
      </nav>
      {surface==="data" && <References site={site}/>}
      <div className="in-pro-body in-section in-split">
        <div>
          <article className="in-stack" id="essai"><p className="in-kicker">{example}</p>
            <EmbedTool inline site={site} query={query}/>
          </article>
          {page.sections.map(part => <article key={part.title} className="in-stack">
            <h2>{part.title}</h2><p>{part.body}</p>
            {part.code && <pre><code>{part.code}</code></pre>}
          </article>)}
        </div>
        {curl ? <section className="in-panel in-stack">
          <h2>Exemple JavaScript</h2>
          <pre><code>{curl}</code></pre>
          <details><summary>Corps de la requête</summary><pre><code>{JSON.stringify(story.sample, null, 2)}</code></pre></details>
          <p>Exécutez cet exemple sur la même origine que le widget. La version publique ne délivre pas de clés privées.</p>
        </section> : <section className="in-panel in-stack" id="projet">
          <h2>{surface === "data" ? "Préparer une demande de licence" : surface === "widgets" ? "Décrire l’intégration" : "Décrire mon besoin"}</h2>
          <p>Utilisez des données fictives. Vous pourrez télécharger votre brouillon. Aucune demande ne sera envoyée.</p>
          <LeadForm site={site} kind={surface === "data" ? "data_license" : surface === "widgets" ? "widget_embed" : "sales_inquiry"} />
        </section>}
      </div>
      {surface==="data" && <PhotoCredits site={site}/>}
    </main>
  );
}
