"use client";
import { useState } from "react";
import { Reference } from "@/components/edition/reference";
import { readDot } from "./tyre-week";

export function TyreDate(){
  const [stamp,setStamp]=useState("");
  return <section className="in-stack as-dot">
    <h3>De quand date ce pneu ?</h3>
    <p>Sur le flanc, cherchez la suite de caractères qui commence par DOT. Sa fin peut être visible sur un seul côté. Si elle est inaccessible, demandez au garage de la relever.</p>
    <label>Quatre derniers chiffres du DOT
      <input inputMode="numeric" autoComplete="off" maxLength={4} value={stamp} placeholder="Ex. 2324" onChange={e=>setStamp(e.target.value)}/>
    </label>
    <p aria-live="polite">{stamp ? readDot(stamp,new Date()) : "Exemple · 2324 indique la semaine 23 de 2024."}</p>
    <Reference source="nh" title="Ce que la date ne dit pas" body="L’âge ne suffit pas à juger l’état du pneu. Après un choc, ou si vous voyez une coupure ou une hernie, faites contrôler le pneu avant de reprendre la route." link="Lire le marquage DOT avec la NHTSA (anglais)"/>
  </section>;
}
