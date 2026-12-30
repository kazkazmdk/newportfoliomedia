// Ordres de grandeur pour la liste de voyage, variables selon la taille et la matière.
export const romePieces = [
  {id:"linen",name:"Chemise en lin",weight_kg:0.20,volume_l:1.3},
  {id:"silk",name:"Foulard en soie",weight_kg:0.05,volume_l:0.2},
  {id:"sandals",name:"Sandales",weight_kg:0.40,volume_l:2.5},
  {id:"skirt",name:"Jupe midi",weight_kg:0.25,volume_l:1.5},
  {id:"basket",name:"Panier tressé",weight_kg:0.45,volume_l:6},
  {id:"dress",name:"Robe noire",weight_kg:0.30,volume_l:1.8},
];

export function romeSelection(city:string, month:number, value:unknown) {
  if (city !== "rome" || month !== 7 || typeof value !== "string") return [];
  const chosen = new Set(value.split(","));
  return romePieces.filter(piece => chosen.has(piece.id));
}

export function romeLooks(ids:string[]) {
  const has = (id:string) => ids.includes(id);
  const pick = (...options:string[]) => options.find(has);
  const day = [
    pick("linen","tee","shirt"),pick("skirt","shorts","trousers","jeans"),
    pick("sneakers","sandals","boots"),pick("basket"),pick("sunhat")
  ];
  const evening = [
    ...(has("dress") ? ["dress"] : [pick("linen","shirt","tee"),pick("trousers","jeans","skirt","shorts")]),
    pick("silk"),pick("sandals","sneakers","boots")
  ];
  const clean = (items:(string|undefined)[]) => items.filter((id):id is string => !!id);
  return {day:clean(day), evening:clean(evening)};
}
