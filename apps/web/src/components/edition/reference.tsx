import { Icon } from "@/components/edition";
export const sources = {
  lg: "https://www.lg.com/us/support/help-library/lg-washer-what-is-a-front-load-washing-machine-oe-error-code-CT00000305-1337714738535",
  refrigeration: "https://www.foodsafety.gov/food-safety-charts/food-safety-during-power-outage",
  nh: "https://www.nhtsa.gov/vehicle-safety/tires",
  rome: "https://www.museivaticani.va/content/museivaticani/fr/organizza-visita/consigli-utili.html",
  watch: "https://support.apple.com/fr-fr/102454",
  apple: "https://support.apple.com/fr-fr/111829",
  marseille: "https://www.sncf-connect.com/train/trajet/paris/marseille",

  "samsung": "https://www.samsung.com/uk/support/home-appliances/what-do-the-codes-on-my-washing-machine-mean/",
  "samsung4": "https://www.samsung.com/uk/support/home-appliances/the-4e-error-is-displayed-on-the-panel-of-my-washing-machine-what-can-i-do/",
  "bosch2": "https://www.bosch-home.com/us/owner-support/get-support/support-selfhelp-dishwasher-error-e15",
  "peugeot2": "https://www.peugeot.fr/tools/campagnes-de-rappel.html",
  "nhtsa": "https://www.nhtsa.gov/recalls",
  "rybag": "https://help.ryanair.com/hc/en-gb/categories/12489112419089-Bag-Rules",
  "easybag": "https://www.easyjet.com/en/help/baggage/cabin-bag-and-hold-luggage",
  "macAir": "https://support.apple.com/fr-fr/118551",
  "mac": "https://support.apple.com/fr-fr/102378",
  "iphone": "https://support.apple.com/fr-fr/121029",
  "lyon": "https://www.sncf-connect.com/train/trajet/paris/lyon",
  "sncf": "https://www.sncf-connect.com/train/trajet/paris/lille",
  "sncflondon": "https://www.sncf-connect.com/train/trajet/paris/londres",
  "londonback": "https://www.sncf-connect.com/train/trajet/londres/paris",
  "lyonback": "https://www.sncf-connect.com/train/trajet/lyon/paris",
  "michelin2": "https://www.michelin.fr/auto/conseils/pression-pneus",
  "eurostarEN": "https://www.eurostar.com/uk-en/travel-info/your-trip/check-in",
  "lille2": "https://www.sncf-connect.com/train/horaires/lille/paris",
  "pressure": "https://www.michelin.fr/auto/conseils/pression-pneus/gonfler-pneus",
  "bmw2": "https://www.bmwgroup.com/en/general/regulations/recall/recall-french.html",
  "renault2": "https://www.renault.fr/rappel-renault.html"
} as const;
export type ReferenceKey=keyof typeof sources;
const checked=(key:ReferenceKey)=>["samsung","lg","refrigeration","nh","rome","watch","apple","marseille"].includes(key) ? "27 décembre 2026" : "26 décembre 2026";
export function Reference({source,title,body,link}: {source:ReferenceKey;title:string;body:string;link:string}) {
  return <aside className="ed-reference" data-source={source}>
    <h3>{title}</h3>
    <p>{body}</p>
    <a target="_blank" rel="noopener noreferrer" href={sources[source]}>{link} <Icon name="upRight"/></a>
    <small>Consulté le {checked(source)}</small>
  </aside>;
}
export function PowerSource({device}:{device:string}){
  if (device==="apple-watch" || device==="apple-watch-ultra-2") return <Reference source="watch" title="Reconnaître le câble de charge rapide"
    body="Apple indique un galet à bord en aluminium et une fiche USB-C. La charge rapide concerne les Series 7 et suivantes, les Ultra et la SE 3. Le bloc Apple de 20 W figure parmi les adaptateurs compatibles." link="Vérifier ma montre chez Apple"/>;
  if (device==="iphone-15-pro") return <Reference source="apple" title="Que promet Apple pour ce modèle ?"
    body="Lors de ses essais, Apple indique jusqu’à 50 % en environ 30 minutes avec un adaptateur de 20 W ou plus. La température et le niveau de départ modifient ce temps." link="Essai de charge de l’iPhone 15 Pro"/>;
  if (device==="iphone-16") return <Reference source="iphone" title="Charge rapide de l’iPhone 16"
    body="Apple indique un adaptateur de 20 W ou plus avec un câble USB-C. Les 25 W de la fiche concernent MagSafe. Le calcul utilise 20 W comme repère filaire." link="Lire la fiche Apple"/>;
  if (device==="macbook-air-13-m3") return <Reference source="macAir" title="MacBook Air 13 pouces M3"
    body="Apple cite un adaptateur USB-C de 70 W pour la charge rapide. Un port partagé ou un câble limité à 60 W peut réduire la puissance disponible." link="Voir les adaptateurs Apple"/>;
  if (/^macbook-(pro|air)/.test(device)) return <Reference source="mac" title="Charge rapide du Mac"
    body="Apple précise les combinaisons de câbles et d’adaptateurs par taille et par année. Vérifiez la génération et le type de prise avant de choisir." link="Comparer les configurations Apple"/>;
  return null;
}

const documents = {
 "fixcode": [
  ["refrigeration", "FoodSafety.gov · Coupure de courant", "Durée de conservation des aliments réfrigérés, porte fermée. Tableau par aliment."],
  ["lg", "LG · Vidange du lave-linge à hublot", "Le code OE signale un défaut de vidange. Un tuyau plié ou un filtre obstrué font partie des explications possibles."],
  [
   "samsung",
   "Samsung UK · Codes du lave-linge",
   "UC et Ub, 8E et 8C, AE, E2, E7, 11E, 12E, 4C2 et niveau d’eau selon le modèle."
  ],
  [
   "samsung4",
   "Samsung UK · Arrivée d’eau",
   "Premiers contrôles pour les codes 4E et 4C."
  ],
  [
   "bosch2",
   "Bosch USA · Lave-vaisselle E15",
   "Protection antifuite activée. Fermez l’arrivée d’eau et contactez le service après-vente."
  ]
 ],
 "autospec": [
  ["nh", "NHTSA · Marquage et pression des pneus", "Sur les pneus marqués DOT, les quatre derniers chiffres indiquent la semaine et l’année de fabrication."],
  [
   "peugeot2",
   "Peugeot France",
   "Campagnes de rappel par numéro de série."
  ],
  [
   "renault2",
   "Renault France",
   "Vérification des rappels avec le VIN du véhicule."
  ],
  [
   "bmw2",
   "BMW Group",
   "Actions de rappel et mises à jour techniques par VIN."
  ],
  [
   "pressure",
   "Michelin · Gonflage",
   "Mesure à froid et lecture des valeurs avant et arrière."
  ],
  [
   "michelin2",
   "Michelin · Pression",
   "Où trouver la pression prescrite pour votre voiture et sa charge."
  ],
  [
   "nhtsa",
   "NHTSA · États-Unis",
   "Recherche de rappels sur les véhicules du marché américain."
  ]
 ],
 "wearthere": [
  ["rome", "Musées du Vatican · Tenue des visiteurs", "Shorts, décolletés, minijupes et port du chapeau dans les lieux de visite."],
  [
   "rybag",
   "Ryanair · Bagages cabine",
   "Petit sac de 40 × 30 × 20 cm. Avec Priority, le second bagage peut atteindre 55 × 40 × 20 cm et 10 kg."
  ],
  [
   "easybag",
   "easyJet · Bagages cabine",
   "Petit sac de 45 × 36 × 20 cm. Grand bagage de 56 × 45 × 25 cm selon réservation. Limite de 15 kg par bagage."
  ]
 ],
 "chargematch": [
  ["apple", "Apple · iPhone 15 Pro", "Conditions du test Apple de charge rapide avec un adaptateur de 20 W."],
  ["watch", "Apple · Charge rapide de l’Apple Watch", "Modèles compatibles, câble de charge rapide magnétique et adaptateurs USB-C."],
  [
   "iphone",
   "Apple · iPhone 16",
   "Adaptateur de 20 W ou plus pour la charge rapide par câble. Le chiffre de 25 W concerne MagSafe."
  ],
  [
   "macAir",
   "Apple · MacBook Air 13″ M3",
   "Apple cite un adaptateur USB-C de 70 W pour la charge rapide."
  ],
  [
   "mac",
   "Apple · Charge rapide du Mac",
   "Combinaisons compatibles selon la taille de l’écran, l’année et le câble."
  ]
 ],
 "tripcost": [
  ["marseille", "SNCF Connect · Paris → Marseille", "Durée moyenne à bord de 3 h 38, trajet le plus court de 3 h 04 lors du relevé."],
  [
   "eurostarEN",
   "Eurostar · Arrivée en gare",
   "En Standard et Plus, Eurostar conseille 75 à 90 minutes à Paris et 75 minutes à Londres. Vérifiez votre billet."
  ],
  [
   "sncf",
   "SNCF Connect · Paris → Lille",
   "Durée moyenne à bord de 1 h 13 lors du relevé."
  ],
  [
   "lille2",
   "SNCF Connect · Lille → Paris",
   "Durée moyenne à bord de 1 h 21 lors du relevé."
  ],
  [
   "lyon",
   "SNCF Connect · Paris → Lyon",
   "Durée moyenne à bord de 2 h 34 lors du relevé."
  ],
  [
   "lyonback",
   "SNCF Connect · Lyon → Paris",
   "Durée moyenne à bord de 2 h 35 lors du relevé."
  ],
  [
   "sncflondon",
   "SNCF Connect · Paris → Londres",
   "Durée moyenne à bord de 2 h 20 lors du relevé."
  ],
  [
   "londonback",
   "SNCF Connect · Londres → Paris",
   "Durée moyenne à bord de 2 h 21 lors du relevé."
  ]
 ]
} as const;
const notes = {
  fixcode:"Consultez la notice de votre référence et de votre pays. Un même code peut avoir plusieurs sens.",
  autospec:"Saisissez le VIN sur le portail du constructeur. Les valeurs d’entretien dépendent de la motorisation et du carnet du véhicule.",
  wearthere:"Comparez les mesures du sac rempli à votre réservation. La liste de vêtements fournit un poids et un volume estimés.",
  chargematch:"Les fiches Apple précisent le matériel requis. La puissance réelle dépend aussi du câble, de la batterie et des autres appareils branchés.",
  tripcost:"Les moyennes par sens de trajet excluent l’accès à la gare. Remplacez-les par les horaires et le prix de votre billet."
};
export function References({site}:{site:keyof typeof documents}) {
  return <section className="in-section ed-biblio" id="sources" aria-labelledby="origin">
    <div className="in-stack">
      <span className="in-kicker">Consultations des 26 et 27 décembre 2026</span>
      <h2 id="origin">Sources et limites</h2>
      <p>{notes[site]}</p>
    </div>
    <ul>{documents[site].map(([key,title,scope])=><li key={key} data-source={key}>
      <a target="_blank" rel="noopener noreferrer" href={sources[key]}>{title} <Icon name="upRight"/></a>
      <p>{scope}</p><small>Consulté le {checked(key)}</small>
    </li>)}</ul>
  </section>;
}
