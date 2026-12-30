"use client";

import { Icon } from "@/components/edition";
import { useState } from "react";
import { COMMERCE_SURFACE, type SiteId } from "@penta/monetization";
import { LeadForm } from "@/components/lead-form";

export function NextAction({
  site,
  entityId,
  official,
}: {
  site: SiteId;
  entityId?: string;
  official?: { href: string; label: string; sourceName: string };
}) {
  const prompts:Partial<Record<SiteId,string>>={
    fixcode:"Notez le code, la référence et ce qui se passait juste avant l’arrêt. Gardez cette fiche pour l’appel au réparateur.",
    autospec:"Préparez vos questions pour le garage. Indiquez la motorisation et la date de la dernière intervention.",
    wearthere:"Gardez les questions à poser à la compagnie sur votre bagage et votre billet.",
    chargematch:"Notez les références du bloc, du port utilisé et du câble pour demander conseil au vendeur.",
    tripcost:"Rassemblez les prix et les horaires à confirmer pour votre groupe."
  };
  const surface = COMMERCE_SURFACE[site];
  const [open, setOpen] = useState(false);

  async function trackOutbound() {
    if (!official) return;
    await fetch("/api/v1/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "outbound_click",
        site,
        entityId,
        properties: { href: official.href, affiliate: false, sourceName: official.sourceName },
      }),
    });
  }

  return (
    <aside className="in-request in-stack" data-shop="false" data-affiliate="false">
      <h3>{official ? "Consulter la référence" : "Préparer une demande"}</h3>
      {official ? (
        <a className="ed-text" href={official.href} rel="noopener noreferrer" target="_blank" onClick={() => void trackOutbound()}>
          {official.label} · {official.sourceName} <Icon name="upRight"/>
        </a>
      ) : <p>{prompts[site]} Vous pourrez télécharger le brouillon.</p>}
      <button type="button" className="ed-text" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? "Fermer le formulaire" : "Préparer mon brouillon"}
      </button>
      {open && <LeadForm site={site} kind={surface.leadKind} />}
    </aside>
  );
}
