export function readDot(code:string,now:Date) {
  if(!/^\d{4}$/.test(code))return "Entrez quatre chiffres en conservant le zéro initial.";
  const week=Number(code.slice(0,2)),year=2000+Number(code.slice(2));
  if(week<1 || week>53)return "Les deux premiers chiffres indiquent une semaine de 01 à 53. Vérifiez le marquage.";
  if(year>now.getUTCFullYear() || (year===now.getUTCFullYear() && Date.UTC(year,0,1+(week-2)*7)>now.getTime()))
    return "Cette date semble future. Vérifiez les quatre derniers chiffres.";
  return `Semaine ${week} de ${year}. Cette date indique la fabrication du pneu.`;
}
