export const brands = {fixcode:"FixCode",autospec:"AutoSpec",wearthere:"WearThere",chargematch:"ChargeMatch",tripcost:"TripCost"} as const;
export type Site = keyof typeof brands;
export type Copy = {title:string;description:string};
const subjects:Record<Site,string>={
  fixcode:"diagnostic électroménager",autospec:"entretien automobile",chargematch:"compatibilité des chargeurs",
  tripcost:"comparaison de trajets",wearthere:"préparation de valise",
};
const resources:Record<string,[string,string]>={
  business:["Solutions pour les professionnels","Testez le parcours sur un exemple, puis définissez le besoin de votre équipe."],
  developers:["Intégration pour développeurs","Explorez un exemple de requête et vérifiez les données attendues avant de préparer votre intégration."],
  docs:["Documentation et exemples","Modifiez les paramètres de l’exemple et examinez le calcul obtenu pour votre projet."],
  api:["API et paramètres","Testez une requête avec vos propres paramètres et consultez les limites du calcul."],
  widgets:["Widget à intégrer","Essayez le module interactif et préparez son intégration sur votre site."],
  data:["Données, sources et photos","Retrouvez les références, les crédits des photographies et les limites des données du catalogue."],
  "contact-sales":["Préparer une demande professionnelle","Précisez le contexte, le volume attendu et les objectifs de votre projet."],
};
export function resourceCopy(site:Site,section:string):Copy{
  const [action,detail]=Object.hasOwn(resources,section)?resources[section]:["Outil interactif","Modifiez les paramètres pour obtenir un résultat adapté à votre situation."];
  return {title:action+" · "+subjects[site]+" | "+brands[site],description:brands[site]+" propose un outil de "+subjects[site]+". "+detail};
}
export function otherCopy(site:Site,path:string):Copy{
  const brand=brands[site];
  if(path==="/privacy")return {title:"Confidentialité et données personnelles | "+brand,description:"Comprenez les données traitées et comment effacer vos enregistrements sur cet appareil."};
  if(path==="/cookies")return {title:"Cookies et préférences | "+brand,description:"Retrouvez les choix de confidentialité et les usages du stockage local."};
  if(path==="/terms")return {title:"Conditions d’utilisation | "+brand,description:"Consultez les conditions et les limites du service "+brand+"."};
  if(path==="/embed/"+site)return {title:"Simulateur de "+subjects[site]+" | "+brand,description:"Personnalisez le calcul dans le module interactif "+brand+"."};
  return {title:"Page introuvable | "+brand,description:"Retrouvez les outils disponibles sur "+brand+"."};
}
