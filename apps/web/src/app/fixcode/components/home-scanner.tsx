"use client";

import { GuideLink } from "@/components/edition/motion-guide";
import { ALL_ERRORS, ALL_SYMPTOMS, APPLIANCES, BRANDS } from "@penta/fixcode";
import Link from "next/link";
import { useState } from "react";
import { fr } from "../french";
import { Icon, Sheet, Wordmark } from "@/components/edition";

const appliances = {
  washer: "Lave-linge", dishwasher: "Lave-vaisselle", dryer: "Sèche-linge",
  fridge: "Réfrigérateur", oven: "Four", coffee: "Cafetière", vacuum: "Aspirateur", ac: "Climatisation",
};
const checks = [
  { part: "Robinet", title: "Robinet ouvert ?", question: "Suivez le tuyau d’arrivée jusqu’au robinet mural, sans déplacer le lave-linge.",
    yes: "Oui, il est ouvert", no: "Non, il est fermé", hint: "Repérez le tuyau qui relie la machine à un robinet mural. Celui qui descend vers l’évacuation sert à vider la cuve. Si vous ne voyez pas le robinet, laissez la machine en place." },
  { part: "Tuyau", title: "Un pli dans le tuyau ?", question: "Une courbe est normale. Cherchez une partie aplatie entre le robinet et le lave-linge.",
    yes: "Oui, il est plié", no: "Non, il est libre", hint: "Le bleu sert de repère sur l’image. Cherchez une partie écrasée entre le robinet et la machine. Une courbe douce est normale." },
  { part: "Bruit", title: "Au démarrage", question: "Lors du dernier cycle, avez-vous entendu un clic ou un bourdonnement ?",
    yes: "Oui, un bruit", no: "Non, rien", hint: "Si vous ne vous souvenez plus du bruit, signalez simplement vos observations sur le robinet et le tuyau. Ne relancez pas la machine." },
];

function AppliancePicker() {
  const [brand, setBrand] = useState("samsung");
  const [appliance, setAppliance] = useState("washer");
  const [code, setCode] = useState("4C");
  const [byCode, setByCode] = useState(true);
  const symptoms = ALL_SYMPTOMS.filter(s => s.brand_slug === brand && s.appliance_slug === appliance);
  const errors = ALL_ERRORS.filter(e => e.brand_slug === brand && e.appliance_slug === appliance);
  const match = errors.find(e => e.code.toUpperCase() === code.trim().toUpperCase());
  return (
    <form action="/fixcode/diagnose">
      <label>Marque<select name="brand" value={brand} onChange={e => { setBrand(e.target.value); setCode(""); }}>
        {BRANDS.map(b => <option key={b.slug} value={b.slug}>{b.name}</option>)}
      </select></label>
      <label>Appareil<select name="appliance" value={appliance} onChange={e => { setAppliance(e.target.value); setCode(""); }}>
        {APPLIANCES.map(a => <option key={a.slug} value={a.slug}>{appliances[a.slug]}</option>)}
      </select></label>
      <div className="ed-row">
        <button type="button" aria-pressed={byCode} className={byCode ? "ed-text" : ""} onClick={() => setByCode(true)}>Code d’erreur</button>
        <button type="button" aria-pressed={!byCode} className={!byCode ? "ed-text" : ""} onClick={() => setByCode(false)}>Symptôme</button>
      </div>
      {byCode ? <>
        <label>Code affiché<input required list="fc-codes" value={code} name="code" onChange={e => setCode(e.target.value)} /></label>
        <datalist id="fc-codes">{errors.map(e => <option key={e.id} value={e.code} />)}</datalist>
        {match ? <Link className="ed-action" href={`/fixcode/${brand}/${appliance}/${match.code_slug}`}>Comprendre le code {match.code}</Link>
          : <button className="ed-action" disabled={!code.trim()}>Rechercher ce code</button>}
      </> : symptoms.length ? symptoms.map(s =>
        <Link key={s.id} href={`/fixcode/${brand}/${appliance}/${s.symptom_slug}`}>{fr(s.symptom)}</Link>
      ) : <p>Aucun symptôme répertorié pour cet appareil.</p>}
    </form>
  );
}

export function HomeScanner() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<number, boolean>>({});
  const [sheet, setSheet] = useState<"edit" | "help" | "result" | null>(null);
  const current = checks[step];
  function answer(yes: boolean) {
    const next = { ...answers, [step]: yes };
    for(let i=step+1;i<checks.length;i++)delete next[i];
    setAnswers(next);
    if (step === 2 || (step === 0 && !yes) || (step === 1 && yes)) setSheet("result");
    else setStep(step + 1);
  }
  const problem = answers[0] === false ? "Vous avez repéré un robinet fermé. L’eau ne peut pas atteindre le lave-linge. Vérifiez pourquoi il a été fermé avant de remettre la machine en service."
    : answers[1] ? "Vous avez repéré un pli. Il peut suffire à ralentir le remplissage. Indiquez au réparateur où le tuyau est coincé."
    : !(0 in answers && 1 in answers) ? "Le code 4C concerne le remplissage. Il reste à vérifier le robinet et le trajet du tuyau."
    : answers[2] ? "Le robinet est ouvert et le tuyau semble libre. Signalez le bruit au démarrage et le moment où 4C apparaît. Un clic seul ne permet pas de conclure que la vanne fonctionne."
    : "Robinet ouvert, tuyau libre, aucun bruit au démarrage. Donnez ces trois observations au réparateur avant de commander une pièce.";

  return (
    <section className="repair">
      <header className="ed-head">
        <Wordmark site="fixcode" />
        <button className="ed-inline repair-edit" onClick={() => setSheet("edit")}>Samsung · Lave-linge · 4C <span>Changer</span> <Icon name="edit" /></button>
        <GuideLink>Repérer un pli</GuideLink>
        <button className="ed-inline" onClick={() => setSheet("help")}><Icon name="help" /> Aide</button>
      </header>
      <div className="repair-art">
        <button className="repair-point" data-step={step} onClick={() => setSheet("help")} aria-label="Voir le repère">
          <span>ici <Icon name="point" /></span><Icon name="target" />
        </button>
      </div>
      <div className="repair-copy" id="verification" tabIndex={-1}>
        <button className="ed-inline" onClick={() => step ? setStep(step - 1) : setSheet("edit")}><Icon name="left" /> Étape {step + 1} sur 3</button>
        <div aria-live="polite">
          <h1>{current.title}</h1>
          <p>{current.question}</p>
          <small>Ne relancez pas la machine. En cas de fuite ou d’odeur de brûlé, restez à distance et appelez un technicien.</small>
        </div>
        <div className="repair-choices">
          <button className="ed-action" onClick={() => answer(true)}>{current.yes}</button>
          <button className="ed-action" onClick={() => answer(false)}>{current.no}</button>
        </div>
        <button className="ed-text" onClick={() => setSheet("help")}>{step === 2 ? "Je ne sais pas" : "Je ne le vois pas"}</button>
        {step === 1 && <GuideLink>Comparer en vidéo</GuideLink>}
      </div>
      <nav className="repair-nav" aria-label="Vérifications">
        {checks.map((check, i) => <button key={check.part} onClick={() => setStep(i)} aria-current={i === step ? "step" : undefined}>
          <span style={{ backgroundPositionX: i * 50 + "%" }} />
          {check.part} {i in answers && <Icon name="check" />}
        </button>)}
      </nav>
      {sheet && <Sheet title={sheet === "edit" ? "Identifier mon appareil" : sheet === "result" ? "Arrivée d’eau" : current.part} close={() => setSheet(null)}>
        {sheet === "edit" ? <AppliancePicker /> : <div className="ed-list">
          <p>{sheet === "result" ? problem : current.hint}</p>
          <p>Ne déplacez pas la machine et ne dévissez aucun raccord. Si l’eau coule au sol, restez à distance et appelez un professionnel.</p>
          <Link className="ed-action" href="/fixcode/samsung/washer/4c-error">Voir le guide Samsung 4C</Link>
          <button onClick={() => { setSheet(null); setStep(0); setAnswers({}); }}>Reprendre depuis le robinet</button>
        </div>}
      </Sheet>}
    </section>
  );
}
