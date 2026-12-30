"use client";

import {Bonus} from "@/app/fixcode/bonus";
import {Reports} from "@/components/edition/field-reports";
import { QuoteView } from "./quote-view";
import { applyAnswer, diagnose, getError, getSymptom, initialState, isBlocked, reportOutcome, type DiagnosisState, type OutcomeId } from "@penta/fixcode";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ServiceNote } from "./service-note";
import { Feedback } from "@/components/feedback";
import Image from "next/image";
import Link from "next/link";

import { explainCause, observation } from "./observations";
import { GuidePhoto, GuideInfo, washerCircuit, isBoschLeak, LeakPrecautions, ShutoffDiagram } from "./guide";
import { fr, reasonFor } from "./french";

export function DiagnoseTool() {
  const params = useSearchParams();
  const brand = params.get("brand") ?? "samsung";
  const appliance = params.get("appliance") ?? "washer";
  const code = params.get("code") ?? "4C";
  const mode = params.get("mode");
  const profile = useMemo(
    () => getError(brand, appliance, code) ?? getSymptom(brand, appliance, code),
    [brand, appliance, code],
  );
  const [scanNote, setScanNote] = useState("");
  const [state, setState] = useState<DiagnosisState | null>(null);
  const [outcome, setOutcome] = useState<OutcomeId | null>(null);

  const [preview,setPreview] = useState("");
  if (mode === "scan") return <main className="in-section in-stack fc-scan">
    <h1>Relire l’afficheur</h1>
    <p>{brand} · {fr(appliance)}. Choisissez une photo, puis recopiez le code affiché. La photo reste sur l’appareil, sans analyse automatique.</p>
    <div className="in-split">
      <label>Photo de l’appareil<input type="file" accept="image/*" capture="environment" onChange={event=>{
        const file = event.target.files?.[0];
        setPreview("");
        if (!file || !file.type.startsWith("image/")) return;
        const reader = new FileReader();
        reader.onload = () => setPreview(String(reader.result));
        reader.readAsDataURL(file);
      }}/>
        {preview && <Image width={640} height={420} unoptimized src={preview} alt="Votre photo de l’afficheur"/>}
      </label>
      <form className="in-stack" action="/fixcode/diagnose">
        <input type="hidden" name="brand" value={brand} /><input type="hidden" name="appliance" value={appliance} />
        <label>Code affiché<input name="code" required value={scanNote} onChange={e => setScanNote(e.target.value)} placeholder="Ex. 4C" /></label>
        <button className="ed-action">Vérifier le code</button>
        <Link className="ed-text" href="/fixcode">Changer d’appareil</Link>
      </form>
    </div>
  </main>;

  if (!profile) return <main className="in-section in-stack"><h1>Code introuvable</h1>
    <p>{brand} · {fr(appliance)} · {code}. Vérifiez la référence sur l’appareil avant de poursuivre.</p>
    <Link href="/fixcode" className="ed-action">Changer d’appareil</Link>
  </main>;

  const current = state?.profile_id === profile.id ? state : initialState(profile);
  const result = diagnose(profile, current);
  const leak = isBoschLeak(profile);
  const stop = leak || result.self_service_blocked || result.safety_ceiling === "STOP_USE";
  const question = !stop && result.next_question;
  const circuit = stop ? undefined : washerCircuit(profile);
  const water = circuit === "inlet" || (appliance === "washer" && /inlet|tap|water supply|fill/i.test(profile.meaning));
  const history = current.answers.map(a=>{
    const q=profile.questions.find(item=>item.id===a.question_id);
    const answer=q?.answers.find(item=>item.id===a.answer_id);
    return q && answer ? fr(q.text)+" "+fr(answer.label) : "Réponse enregistrée";
  });
  const outcomes = appliance==="washer" || appliance==="dishwasher"
    ? {cleaned_filter:"Filtre nettoyé",replaced_valve:"Vanne remplacée",hose_issue:"Tuyau dégagé",technician_repair:"Intervention technique",other:"Autre"}
    : {technician_repair:"Intervention technique",other:"Autre"};
  return <main data-page-title={profile.brand+" · "+fr(appliance)+" · "+("code" in profile ? profile.code : fr(profile.symptom))+" · Diagnostic"}>
    <div className="fc-lead">
      <div className="in-stack" aria-live="polite">
        <p className="in-kicker">{profile.brand} · {fr(appliance)} · {"code" in profile ? profile.code : fr(profile.symptom)}</p>
        {question ? <>
          <p>Vérification {current.answers.length + 1}</p>
          <h1 style={{fontSize:"clamp(36px,4.2vw,72px)"}}>{fr(question.text)}</h1>
          <p className="fc-reminder">Répondez de mémoire, sans ouvrir l’appareil ni relancer de cycle. En cas de fuite ou d’odeur de brûlé, arrêtez-vous et appelez un technicien.</p>
          <div className="in-actions">{question.answers.map(a => <button key={a.id} className="ed-action" onClick={() => setState(applyAnswer(profile,current,question.id,a.id))}>{fr(a.label)}</button>)}</div>
          <details><summary>Je ne peux pas le vérifier</summary><p>{observation(appliance,code+" "+profile.meaning)}</p><p>Vous pouvez vous arrêter ici. Donnez le code et vos observations à un technicien.</p></details>
          <details><summary>Pourquoi cette question ?</summary><p>{reasonFor(question.why)}</p></details>
        </> : <>
          <h1>{stop ? "Arrêtez les vérifications." : "Votre bilan"}</h1>
          {leak ? <LeakPrecautions/> : stop ? <div className="fc-stop">N’utilisez plus l’appareil. Faites appel à un technicien.</div>
            : <p className="in-big">{result.headline_cause ? fr(result.headline_cause.name) : "Les réponses ne permettent pas de conclure."}</p>}
        </>}
        {!question&&<a className="ed-text" href="#devis">Comparer mon devis au prix du neuf</a>}
        <a className="ed-text" href="#facture">Voir les montants réellement payés</a>
        {!!history.length && <div className="in-actions">
          {!stop && <button className="ed-text" onClick={()=>{
            const previous=current.answers.slice(0,-1).reduce((step,a)=>applyAnswer(profile,step,a.question_id,a.answer_id),initialState(profile));
            setState(previous);setOutcome(null);
          }}>Corriger ma réponse</button>}
          <button className="ed-text" onClick={() => {setState(null);setOutcome(null);}}>Recommencer</button>
        </div>}
      </div>
      {leak ? <ShutoffDiagram/> : <GuidePhoto brand={brand} appliance={appliance} subject={circuit === "drain" ? "drain hose" : code+" "+profile.meaning+("symptom" in profile ? " "+profile.symptom : "")} water={water}/>}
    </div>
    <section className="in-section in-split">
      <div className="in-stack">
        <ServiceNote key={profile.id}
          title={profile.brand+" · "+fr(appliance)+" · "+("code" in profile ? profile.code : fr(profile.symptom))}
          appliance={appliance} history={outcome?[...history,"Intervention déclarée · "+outcomes[outcome]]:history} stop={stop}/>
        <h2>{stop ? "À faire contrôler en atelier" : "Les pistes à explorer"}</h2>
        {!stop && <p>Vos réponses changent l’ordre des pistes. Ouvrez une ligne pour voir ce qui pourrait expliquer le défaut.</p>}
        {result.causes.map(c => <details className="in-panel" key={c.id}>
          <summary>{fr(c.name)} · {fr(c.likelihood_label)}{result.display_probabilities && ` · ${Math.round(c.probability * 100)} %`}</summary>
          {!stop && <p>{fr(c.safety)}{c.time_minutes>0 && " · "+c.time_minutes+" min"}{c.cost_eur_max > 0 && ` · ${c.cost_eur_min} à ${c.cost_eur_max} €`}</p>}
          {!stop && explainCause(fr(c.name)) && <p>{explainCause(fr(c.name))}</p>}
          {stop || isBlocked(c) ? <p className="fc-stop">Confiez cette vérification à un professionnel.</p> :
          <p>Consultez la notice de votre modèle avant toute intervention. Arrêtez les vérifications si un démontage est nécessaire.</p>}
        </details>)}
      </div>
      <div className="in-stack">
        <GuideInfo profile={profile} />
        {!question && !stop && <>
          <h2>Qu’est-ce qui a résolu le problème ?</h2>
          <div className="in-actions">{(Object.keys(outcomes) as OutcomeId[]).map(id => <button key={id} className="ed-action fc-pick" aria-pressed={outcome === id} onClick={() => {
            setOutcome(id);
            reportOutcome({profile_id:profile.id,appliance:profile.appliance,model:"models" in profile ? profile.models[0] : undefined,
              error:"code" in profile ? profile.code : profile.symptom,symptoms:"related_symptoms" in profile ? profile.related_symptoms : [profile.symptom],
              chosen_fix:id,successful:null,outcome:id});
          }}>{outcomes[id]}</button>)}</div>
        </>}
        <Feedback site="fixcode" entityId={profile.id}/>
      </div>
    </section>
    <Reports key={"invoice-"+profile.id} site="fixcode" entity={profile.id} title={profile.brand+" · "+fr(appliance)+" · "+("code" in profile ? profile.code : fr(profile.symptom))}><Bonus appliance={appliance}/></Reports>
    <QuoteView key={profile.id} subject={profile.brand+" · "+fr(appliance)+" · "+("code" in profile ? profile.code : fr(profile.symptom))} stop={stop}/>
  </main>;
}
