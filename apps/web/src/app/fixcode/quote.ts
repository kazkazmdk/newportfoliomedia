export function fee(input:string){
  const value=input.trim().replace(",",".");
  return /^\d{1,6}(?:\.\d{1,2})?$/.test(value)?Math.round(Number(value)*100):null;
}
export function compareQuote(repair:string,visit:string,purchase:string,credited:string){
  const work=fee(repair),call=fee(visit),replacement=fee(purchase);
  if(work===null||call===null||replacement===null||!["yes","no"].includes(credited))return null;
  const accept=work+(credited==="yes"?0:call);
  const refuse=replacement+call;
  return {accept,refuse,call,gap:refuse-accept,threshold:refuse-(credited==="yes"?0:call)};
}
