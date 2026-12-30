"use client";
import { SaveCase } from "@/components/edition/saved";


import {
  getVehicle,
  kmUntilNextFromLast,
  nextService,
  ownershipCoverage,
  ownershipScore,
  vehicleUrl,
} from "@penta/autospec";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import { SaveNote } from "@/components/edition/save-note";
import { Workshop } from "./workshop";
import { technicalLabel } from "./technical-fr";
import { Feedback } from "@/components/feedback";
import { VehicleBanner, Schedule, Recalls, services } from "./vehicle";

function sanitizeKm(raw: string | null): number | null {
  if (raw == null || raw === "") return null;
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n) || n < 1) return null;
  return Math.min(2_000_000, n);
}

export function GarageApp() {
  const router = useRouter();
  const params = useSearchParams();
  const vehicle = getVehicle(
    params.get("make") ?? "bmw",
    params.get("model") ?? "3-series",
    params.get("gen") ?? "g20",
    params.get("var") ?? "320d-b47",
  );
  const km = sanitizeKm(params.get("km"));
  const [kmDraft, setKmDraft] = useState(km != null ? String(km) : "");
  const numeric=(key:string,max:number)=>{
    const raw=params.get(key);
    return raw&&/^\d+(?:\.\d+)?$/.test(raw)&&+raw<=max?Number(raw):undefined;
  };
  const [lastOilKm, setLastOilKm] = useState<number | undefined>(numeric("last",km??2000000));
  const [tyreChecked, setTyreChecked] = useState(["ok","check","seen"].includes(params.get("inspection")??""));
  const [tyreOk, setTyreOk] = useState<boolean | undefined>(params.get("inspection")==="ok"?true:params.get("inspection")==="check"?false:undefined);
  const [brakePct, setBrakePct] = useState<number | undefined>(numeric("brakes",100));
  const [battery, setBattery] = useState<"GOOD" | "WEAK" | "UNKNOWN" | undefined>(params.get("battery")==="GOOD"?"GOOD":params.get("battery")==="WEAK"?"WEAK":undefined);
  const [question, setQuestion] = useState(vehicle?.oil.capacity_liters ? "Quelle huile utiliser ?" : "Quelle pression pour mes pneus ?");
  const [answer, setAnswer] = useState("");

  const coverage = useMemo(
    () =>
      ownershipCoverage({
        km: km ?? undefined,
        last_oil_km: lastOilKm,
        tyre_checked: tyreChecked,
        tyre_ok: tyreOk,
        brake_pct: brakePct,
        battery,
      }),
    [km, lastOilKm, tyreChecked, tyreOk, brakePct, battery],
  );

  const score = useMemo(() => {
    if (!coverage.ready || km == null || lastOilKm == null || tyreOk == null || brakePct == null || !battery || battery === "UNKNOWN") {
      return null;
    }
    return ownershipScore({
      km,
      last_oil_km: lastOilKm,
      tyre_ok: tyreOk,
      brake_pct: brakePct,
      battery,
      open_recalls: null,
    });
  }, [coverage.ready, km, lastOilKm, tyreOk, brakePct, battery]);

  if (!vehicle) return <main className="in-section in-stack"><h1>Véhicule inconnu</h1><Link href="/autospec">Choisir une autre version</Link></main>;
  const scheduled = km == null ? [] : nextService(vehicle, km);
  const oilRow = vehicle.services.find(s => s.id === "oil");
  const until = oilRow && km != null && lastOilKm != null ? kmUntilNextFromLast(km,lastOilKm,oilRow.interval_km) : null;
  const valid = brakePct == null || (brakePct >= 0 && brakePct <= 100);
  const checked = [km != null,brakePct != null && valid,!!battery && battery !== "UNKNOWN",tyreChecked && tyreOk != null].filter(Boolean).length;
  const mark=params.get("tyre")??"";
  const tyre = /^\d{3}\/\d{2}R\d{2}$/.test(mark)?mark:"";
  const validOil = lastOilKm == null || (lastOilKm >= 0 && (km == null || lastOilKm <= km));
  const due = scheduled.map(row => row.id === "oil" && validOil && until !== null ? {...row,km_left:until} : row)
    .sort((a,b)=>a.km_left-b.km_left);
  const reminder = due[0] && km ? km+due[0].km_left : null;
  const vehicleQuery=new URLSearchParams({make:vehicle.make_slug,model:vehicle.model_slug,gen:vehicle.generation_slug,var:vehicle.variant_slug});
  if(tyre&&/^\d{3}\/\d{2}R\d{2}$/.test(tyre))vehicleQuery.set("tyre",tyre);
  if(km!=null)vehicleQuery.set("km",String(km));
  if(oilRow&&validOil&&lastOilKm!=null)vehicleQuery.set("last",String(lastOilKm));
  if(brakePct!=null&&valid)vehicleQuery.set("brakes",String(brakePct));
  if(tyreChecked)vehicleQuery.set("inspection",tyreOk===true?"ok":tyreOk===false?"check":"seen");
  if(battery)vehicleQuery.set("battery",battery);
  function saveMileage(event: FormEvent) {
    event.preventDefault();
    const next = sanitizeKm(kmDraft);
    if (!next) return;
    const q = new URLSearchParams(params.toString());
    q.set("km",String(next));
    router.replace(`/autospec/garage?${q.toString()}`, {scroll:false});
  }

  return <main>
    <VehicleBanner v={vehicle}>
      <form className="in-stack" onSubmit={saveMileage}>
        <label>Kilométrage actuel (km)
          <input required type="number" min={1} max={2000000} value={kmDraft} onChange={e => setKmDraft(e.target.value)} placeholder="Ex. 30 000" />
        </label>
        <button className="ed-action">{km ? "Mettre à jour" : "Calculer mes échéances"}</button>
      </form>
    </VehicleBanner>
    <div className="in-nav">
      <Link href={vehicleUrl(vehicle)+(tyre ? "?tyre="+encodeURIComponent(tyre) : "")}>Fiche du véhicule</Link>
      <a href="#revision">Entretien</a><a href="#controles">Contrôles</a><a href="#rappels">Rappels</a>
    </div>
    <section data-nosnippet="" className="in-section in-split" id="revision">
      <div className="in-stack">
        <h2>{due[0] ? due[0].km_left === 0 ? "Échéance atteinte" : `Dans ${due[0].km_left.toLocaleString("fr-FR")} km` : "Carnet d’entretien"}</h2>
        <p>{km ? "Sans historique saisi, le calcul suppose les révisions précédentes faites à temps. Vérifiez aussi l’échéance en mois sur la dernière facture." : "Indiquez le kilométrage du compteur. Vous pourrez ensuite préciser celui de la dernière vidange."}</p>
        {reminder!=null && km!=null && <div className="as-next">
          <div className="as-next-head"><span>Compteur</span><span>Prochain contrôle</span></div>
          <div className="as-next-head"><b>{km.toLocaleString("fr-FR")} km</b><b>{reminder.toLocaleString("fr-FR")} km</b></div>
          <progress value={Math.max(0,due[0].interval_km-due[0].km_left)} max={due[0].interval_km} aria-label="Progression vers la prochaine échéance"/>
          <small>{oilRow && validOil && until!==null ? "Vidange recalculée selon votre dernier relevé." : "Le premier terme atteint, durée ou kilométrage, prévaut."}</small>
        </div>}
        <Schedule v={vehicle} due={km != null ? due : undefined}/>
        {valid&&validOil&&<SaveCase site="autospec" label="Garder mon véhicule"
          name={vehicle.make+" "+vehicle.model+" · "+vehicle.generation+" · "+vehicle.variant}
          detail={km?km.toLocaleString("fr-FR")+" km"+(reminder?" · Échéance indicative à "+reminder.toLocaleString("fr-FR")+" km":""):"Compteur à renseigner"}
          url={"/autospec/garage?"+vehicleQuery}/>}
        {km && <SaveNote label="Télécharger mon carnet" title={`AutoSpec · ${vehicle.make} ${vehicle.model} · ${vehicle.variant}`} lines={[
          `Kilométrage déclaré · ${km} km`,
          ...(tyre ? ["Monte relevée · "+tyre] : []),
          ...(oilRow && validOil && lastOilKm!=null ? ["Dernière vidange · "+lastOilKm+" km"] : []),
          ...due.map(r=>(services[r.id] ?? r.name)+" · "+(km+r.km_left)+" km · intervalle "+r.interval_months+" mois"),
          tyreChecked && tyreOk!==undefined ? "Pneus · "+(tyreOk ? "bon état déclaré" : "à surveiller") : "Pneus à contrôler",
          brakePct!=null && valid ? "Garniture restante · "+brakePct+" %" : "Freins à contrôler",
          "Batterie · "+(battery==="GOOD" ? "bon état déclaré" : battery==="WEAK" ? "faible" : "à contrôler"),
          "Intervalles indicatifs. Confirmez le carnet et les rappels auprès du constructeur."
        ]}/>}
      </div>
      <div className="in-panel in-stack" id="controles">
        <h2>Mes contrôles</h2>
        <p>Les relevés restent dans cette session. Aucun diagnostic à distance.</p>
        {oilRow && <label>Kilométrage à la dernière vidange
          <input type="number" min={0} max={km ?? 2000000} value={lastOilKm ?? ""} onChange={e => setLastOilKm(e.target.value === "" ? undefined : Number(e.target.value))} />
        </label>}
        {!validOil ? <p className="as-due">Vérifiez le kilométrage de la vidange.</p> : until != null && <p data-oil-known>Vidange · {until ? `dans ${until.toLocaleString("fr-FR")} km` : "échéance atteinte"}</p>}
        <label>Garniture restante des plaquettes (%)
          <input type="number" min={0} max={100} value={brakePct ?? ""} onChange={e => setBrakePct(e.target.value === "" ? undefined : Number(e.target.value))}/>
        </label>
        {!valid && <p className="as-due">Entrez une valeur entre 0 et 100.</p>}
        <label>État de la batterie {oilRow ? "12 V" : "auxiliaire"}
          <select value={battery ?? "UNKNOWN"} onChange={e => setBattery(e.target.value as typeof battery)}>
            <option value="UNKNOWN">À contrôler</option><option value="GOOD">Bon</option><option value="WEAK">Faible</option>
          </select>
        </label>
        <label><input type="checkbox" checked={tyreChecked} onChange={e => { setTyreChecked(e.target.checked);if (!e.target.checked) setTyreOk(undefined); }}/>Pneus inspectés</label>
        {tyreChecked && <fieldset className="in-actions"><legend>État des pneus</legend>
          <label><input type="radio" name="tyre" checked={tyreOk === true} onChange={() => setTyreOk(true)}/>Bon</label>
          <label><input type="radio" name="tyre" checked={tyreOk === false} onChange={() => setTyreOk(false)}/>À surveiller</label>
        </fieldset>}
        {oilRow ? <p>{coverage.completed} sur {coverage.total} relevés effectués</p> :
          <div className="in-stack" data-ev-controls aria-live="polite">
            <strong className="as-value">{checked} sur 4 relevés effectués</strong>
            <p>Cette version électrique n’a pas de vidange moteur. Le suivi porte sur le kilométrage, les freins, la batterie auxiliaire et les pneus.</p>
            {checked === 4 && <p>Liste complétée. Ces relevés ne remplacent pas le contrôle en atelier.</p>}
            {battery === "WEAK" && <p>Faites vérifier la batterie auxiliaire.</p>}
            {tyreOk === false && <p>Faites examiner les pneus.</p>}
          </div>}
        {score && valid && validOil && oilRow && <div data-ownership-score aria-live="polite">
          <strong className="as-value">{score.score}/100</strong>
          <p>Indice indicatif, hors rappels. Consultez le carnet de votre modèle pour les intervalles exacts.</p>
          <details><summary>Détail du calcul en anglais</summary>{score.factors.map(f => <p key={f} lang="en">{f}</p>)}</details>
        </div>}
      </div>
    </section>
    <Workshop v={vehicle} topic="maintenance" km={km??undefined} last={validOil?lastOilKm:undefined}/>
    <section className="in-section in-split" id="rappels">
      <Recalls v={vehicle}/>
      <div>
        <form className="in-stack" onSubmit={e => {
          e.preventDefault();
          const q = question.toLowerCase();
          if (/huile|vidange/.test(q)) setAnswer(oilRow ? `${technicalLabel(vehicle.oil.viscosity)} · ${technicalLabel(vehicle.oil.spec)} · ${vehicle.oil.capacity_liters.toLocaleString("fr-FR")} L. Confirmez dans le manuel du constructeur.` : "Ce modèle n’utilise pas d’huile moteur.");
          else if (/pneu|pression/.test(q) && tyre && tyre!==vehicle.tyres.front.replaceAll(" ","")) setAnswer("La monte relevée diffère de la fiche. Vérifiez l’étiquette de porte et faites confirmer les pressions par le constructeur.");
          else if (/pneu|pression/.test(q)) setAnswer(`Avant ${vehicle.tyres.pressure_bar_front.toLocaleString("fr-FR")} bar · arrière ${vehicle.tyres.pressure_bar_rear.toLocaleString("fr-FR")} bar. Vérifiez l’étiquette de porte.`);
          else if (/bruit|voyant/.test(q)) setAnswer("En cas de voyant rouge, arrêtez-vous en sécurité et faites contrôler le véhicule.");
          else setAnswer("Je peux préciser l’huile, la pression des pneus et les précautions en cas de voyant. Pour un diagnostic, consultez un atelier.");
        }}>
          <h2>Une question ?</h2>
          <label>Huile, pression ou entretien<input value={question} onChange={e => setQuestion(e.target.value)} required /></label>
          <button className="ed-action">Consulter la fiche</button>
          {answer && <p aria-live="polite">{answer}</p>}
        </form>
        <Feedback site="autospec" entityId={vehicle.id}/>
      </div>
    </section>
  </main>;
}
