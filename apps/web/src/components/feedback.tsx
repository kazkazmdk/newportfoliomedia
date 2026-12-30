"use client";

import { useState } from "react";
import type { SiteId } from "@penta/monetization";

export function Feedback({ site, entityId }: { site: SiteId | string; entityId?: string }) {
  const [state, setState] = useState<"idle" | "yes" | "no" | "error">("idle");
  const prompts:Record<string,string>={
    fixcode:"Ce guide correspond-il à ce que vous voyez sur l’appareil ?",
    autospec:"Les indications correspondent-elles au carnet de votre véhicule ?",
    wearthere:"Cette sélection convient-elle à votre séjour ?",
    chargematch:"Retrouvez-vous ce résultat avec votre matériel ?",
    tripcost:"Ce budget est-il proche de vos devis ou de vos billets ?"
  };
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");

  async function persist(kind: "feedback_correct" | "feedback_incorrect", value: string) {
    const response = await fetch("/api/v1/observations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ site, kind, entityId, value }),
    }).catch(() => null);
    if (!response?.ok) {
      setState("error");
      setNote("Impossible d’enregistrer votre remarque.");
      return false;
    }
    setNote("Merci. Votre remarque a été enregistrée comme signalement utilisateur.");
    return true;
  }

  if (state === "yes") {
    return <p className="text-sm opacity-70">{note || "Merci pour votre retour."}</p>;
  }
  if (state === "no") {
    return (
      <form
        className="in-ask in-stack"
        onSubmit={async (event) => {
          event.preventDefault();
          const ok = await persist("feedback_incorrect", reason || "incorrect");
          if (ok) setState("yes");
        }}
      >
        <label className="text-sm" htmlFor={`${site}-reason`}>
          Que faut-il corriger ?
        </label>
        <input
          id={`${site}-reason`}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          className="border bg-transparent px-3 py-2"
        />
        <button type="submit" className="justify-self-start border px-3 py-2 text-sm">
          Enregistrer ma remarque
        </button>
        {note ? <p className="text-sm">{note}</p> : null}
      </form>
    );
  }
  return (
    <div className="in-ask in-actions">
      <p>{prompts[site] ?? "Ces informations sont-elles justes ?"}</p>
      <button
        type="button"
        className="border px-3 py-1"
        onClick={async () => {
          const ok = await persist("feedback_correct", "correct");
          if (ok) setState("yes");
        }}
      >
        Oui
      </button>
      <button type="button" className="border px-3 py-1" onClick={() => setState("no")}>
        Non
      </button>
      {state === "error" ? <p>{note}</p> : null}
    </div>
  );
}
