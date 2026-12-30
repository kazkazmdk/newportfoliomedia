// France, amounts published by ecosystem. Never subtract from a paid invoice.
const aid:Record<string,[string,string]>={
  washer:["lave-linge","50 €"],dishwasher:["lave-vaisselle","50 €"],fridge:["refrigerateur-congelateur","25 €"],
  dryer:["seche-linge","50 €"],oven:["four","25 € pour un four encastrable, 15 € pour un four posable et 20 € pour un micro-ondes"]
};
export function Bonus({appliance}:{appliance:string}){
  const row=aid[appliance];
  if(!row)return null;
  return <aside className="fc-aid">
    <strong>Bonus Réparation en France · {row[1]}</strong>
    <p>Pour une panne éligible hors garantie chez un réparateur QualiRépar. Vérifiez la ligne de remise sur la facture pour ne pas la déduire deux fois.</p>
    <a className="ed-text" href={"https://www.ecosystem.eco/reparer/equipement/"+row[0]} rel="noopener noreferrer" target="_blank">Conditions ecosystem ↗</a>
    <small>Barème consulté le 30 décembre 2026</small>
  </aside>;
}
