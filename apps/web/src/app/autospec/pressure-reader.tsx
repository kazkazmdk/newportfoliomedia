"use client";
import {useState} from "react";
import {Photo} from "@/components/edition/photo";
import {units,convertPressure,type PressureUnit} from "./pressure";

export function PressureReader() {
  const [reading,setReading]=useState("");
  const [unit,setUnit]=useState<PressureUnit>("bar");
  const values=convertPressure(reading,unit);
  return <section className="as-reader in-stack">
    <p className="in-kicker">Bar · psi · kPa</p>
    <h3>La pompe affiche une autre unité ?</h3>
    <figure><Photo id="auto-410" caption="Manomètre à cadran" fit="contain"/></figure>
    <p>Recopiez la pression indiquée sur l’étiquette de la voiture pour la charge prévue. Vérifiez séparément l’avant et l’arrière. La pression maximale gravée sur le pneu ne donne pas la consigne du véhicule.</p>
    <div className="as-reading">
      <label>Valeur sur l’étiquette<input inputMode="decimal" value={reading} maxLength={9} onChange={e=>setReading(e.target.value)}/></label>
      <label>Unité<select value={unit} onChange={e=>{setReading("");setUnit(e.target.value as PressureUnit)}}>
        {Object.keys(units).map(u=><option key={u}>{u}</option>)}
      </select></label>
    </div>
    <div aria-live="polite">
      {values ? <div className="as-equivalents">{(Object.keys(units) as PressureUnit[]).filter(u=>u!==unit).map(u=>
        <span key={u}><b>{values[u].toLocaleString("fr-FR",{maximumFractionDigits:u==="bar"?3:2})}</b> {u}</span>)}</div>
        : <p>{reading?"Vérifiez l’unité et la valeur saisie. Ce convertisseur accepte les pressions positives jusqu’à 10 bar.":"Choisissez l’unité de l’étiquette, puis saisissez le nombre pour obtenir les deux équivalences."}</p>}
    </div>
    <small>Conversion arrondie. La valeur de référence reste celle de l’étiquette.</small>
  </section>;
}
