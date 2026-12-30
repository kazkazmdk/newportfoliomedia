"use client";

import {useState} from "react";
import Link from "next/link";
import {Icon} from "@/components/edition";

import { findGuides, type Entry } from "./find-code";

export function CodeList({entries}:{entries:Entry[]}) {
  const [query,filter] = useState("");
  const matches = findGuides(entries,query);
  return <>
    <label>Rechercher un code ou un problème<input type="search" value={query} onChange={e=>filter(e.target.value)} placeholder="Un code ou quelques mots…"/></label>
    {query.trim() && <p role="status">{!matches.length ? "Aucune fiche trouvée. Essayez un seul mot ou vérifiez les lettres du code sur une photo de l’écran." : matches.length===1 ? "Une fiche correspond à votre recherche." : matches.length+" pistes. Choisissez celle qui décrit le mieux la panne."} <button type="button" className="ed-text" onClick={()=>filter("")}>Revoir tous les codes</button></p>}
    <div className="in-list fc-results">{matches.map(e=><Link key={e.href} className="in-row" href={e.href}>
      <strong className="fc-count">{e.code || "Signe"}</strong><span>{e.text}</span><Icon name="right"/>
    </Link>)}</div>
  </>;
}
