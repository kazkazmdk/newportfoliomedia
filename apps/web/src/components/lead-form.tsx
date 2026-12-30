"use client";

import { SaveNote } from "./edition/save-note";
import { useState } from "react";
import { type LeadKind, type SiteId } from "@penta/monetization";

export function LeadForm({ site, kind }: { site: SiteId; kind: LeadKind }) {
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [message, setMessage] = useState("");
  const [draft,setDraft]=useState("");

  return (
    <form
      className="in-stack"
      onSubmit={async (event) => {
        event.preventDefault();
        setState("saving");
        const data = new FormData(event.currentTarget);
        const response = await fetch("/api/v1/leads", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            site,
            kind,
            contact: String(data.get("contact") ?? ""),
            message: String(data.get("message") ?? ""),
            company: String(data.get("company") ?? ""),
            consent: data.get("consent") === "on",
            sourcePage: window.location.pathname,
            entityId: String(data.get("entity") ?? "") || undefined,
          }),
        }).catch(() => null);
        if (!response?.ok) {
          setState("error");
          setMessage("Enregistrement impossible. Vérifiez vos informations et réessayez.");
          return;
        }
        setDraft(String(data.get("message")??""));
        setState("saved");
        setMessage("Votre demande est enregistrée localement.");
      }}
    >
      <label>
        Adresse e-mail
        <input name="contact" type="email" required placeholder="vous@exemple.fr" />
      </label>
      <label className="sr-only">
        Société
        <input name="company" tabIndex={-1} autoComplete="off" />
      </label>
      <label>
        Votre demande
        <textarea name="message" required rows={4} maxLength={2000} placeholder={({
          fixcode:"Marque, appareil, code affiché et moment de l’arrêt…",
          autospec:"Modèles, motorisations, pays et opérations à vérifier…",
          wearthere:"Destination, dates, activité prévue et bagage autorisé…",
          chargematch:"Appareil, modèle du chargeur, câble et ports occupés…",
          tripcost:"Villes, voyageurs, dates et tarifs déjà connus…"
        })[site]} />
      </label>
      <label>
        <input name="consent" type="checkbox" required /> J’accepte l’enregistrement local de ma demande. Aucun partenaire ne la recevra.
      </label>
      <button className="ed-action" type="submit" disabled={state === "saving"}>
        {state === "saving" ? "Enregistrement…" : "Enregistrer la demande"}
      </button>
      {state === "saved" ? <><p className="px-lead-ok" role="status">{message}</p>
        <SaveNote title={site+" · mon projet"} lines={[draft]} label="Télécharger le brouillon"/></> : null}
      {state === "error" ? <p className="px-lead-err">{message}</p> : null}

    </form>
  );
}
