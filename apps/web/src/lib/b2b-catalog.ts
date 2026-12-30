import { SITE_LABEL, type SiteId } from "@penta/monetization";
import { ENGINE_ROUTES } from "@penta/platform-api";

export const B2B_SURFACES = ["business", "developers", "api", "docs", "widgets", "data", "contact-sales"] as const;
export type B2BSurface = (typeof B2B_SURFACES)[number];
export type B2BPage = {
  site: SiteId;
  surface: B2BSurface;
  title: string;
  kicker: string;
  lede: string;
  sections: Array<{ title: string; body: string; code?: string }>;
};

const navigation = {
  business: "Professionnels", developers: "Développeurs", api: "API", docs: "Documentation",
  widgets: "Widgets", data: "Données", "contact-sales": "Contact",
};

export const guides = {
  fixcode: {
    title: "Que demander avant d’envoyer un technicien ?",
    image: "fix-tools",
    clients: "Ateliers et services après-vente",
    task: "Guidez la personne qui appelle depuis le code affiché jusqu’à la première vérification sans démontage.",
    sample: "Un lave-linge Samsung affiche 4C. Vérifiez d’abord l’arrivée d’eau. Si la situation est dangereuse, le parcours s’arrête.",
    data: "Les codes, les symptômes et les consignes sont liés à la marque et à la famille d’appareils.",
    limit: "Un code oriente la recherche. Il ne suffit pas pour prescrire le remplacement d’une pièce.",
  },
  autospec: {
    title: "Deux 320d, le même entretien ?",
    image: "atelier",
    clients: "Garages et gestionnaires de flotte",
    task: "Identifiez la génération et le moteur avant de proposer un entretien ou de vérifier une dimension.",
    sample: "Deux clients annoncent une BMW 320d. Demandez à chacun la génération et le code moteur. Le calendrier de la G20 à moteur B47D20 concerne uniquement la version identifiée.",
    data: "Les fiches associent génération, motorisation, intervalles d’entretien et caractéristiques techniques.",
    limit: "Les rappels et certaines pièces exigent une vérification par numéro de série.",
  },
  wearthere: {
    title: "Que glisser dans la valise pour Lisbonne ?",
    image: "rome-cafe",
    clients: "Rédactions et agences de voyage",
    task: "Accompagnez un récit de voyage d’une sélection de vêtements adaptée au mois de départ.",
    sample: "À Lisbonne en octobre, commencez par les chaussures pour les pavés de l’Alfama. Choisissez ensuite la veste en fonction des matinées et des jours de pluie.",
    data: "Les profils climatiques par ville et par mois sont associés à des pièces, des couches et des volumes estimés.",
    limit: "Les normales saisonnières décrivent un mois type. Vérifiez la météo à l’approche du départ.",
  },
  chargematch: {
    title: "Combien de watts au bout du câble ?",
    image: "ports",
    clients: "Fabricants et équipes techniques",
    task: "Vérifiez ce qui limite la puissance entre l’appareil, le port du chargeur et le câble.",
    sample: "Avec un MacBook Air M3 et un chargeur de 100 W, un câble de 60 W peut limiter la charge à 60 W.",
    data: "Le catalogue distingue les appareils, les protocoles, les ports, les câbles et la répartition de puissance.",
    limit: "La puissance calculée est un plafond théorique. Seule une mesure sur banc permet de confirmer la puissance réelle.",
  },
  tripcost: {
    title: "À partir de combien de voyageurs la voiture gagne-t-elle ?",
    image: "corridor",
    clients: "Agences et équipes mobilité",
    task: "Un billet de train se paie par personne. Un péage se paie par voiture. Faites varier la taille du groupe pour comparer les deux budgets.",
    sample: "Entre Paris et Lyon, le prix du train varie avec la taille du groupe. Les automobilistes se partagent les péages.",
    data: "Les itinéraires relient deux villes à des durées et des hypothèses de coût par mode de transport.",
    limit: "Les tarifs sont des estimations. Les disponibilités et les prix doivent être confirmés avant de réserver.",
  },
};

export function b2bPage(site: SiteId, surface: B2BSurface): B2BPage {
  const name = SITE_LABEL[site];
  const info = guides[site];
  const route = ENGINE_ROUTES[site];
  const endpoint = route.path.replace("/v1/","/");
  const [test,reference,docs,scope] = {
    fixcode:["Tester un code panne","API de diagnostic","Lire une consigne de sécurité","Codes et notices"],
    autospec:["Trouver une motorisation","API d’entretien","Lire une fiche véhicule","Entretien et rappels"],
    wearthere:["Préparer une valise","API de voyage","Interpréter une liste de tenues","Climat et bagages"],
    chargematch:["Tester un branchement","API de charge","Comprendre la puissance estimée","Fiches techniques"],
    tripcost:["Comparer deux villes","API de trajet","Lire le coût par personne","Horaires et tarifs"]
  }[site];
  const [first,widget,project] = {
    fixcode:["Essayez le code 4C puis le code E15. Comparez le premier contrôle proposé et la consigne d’arrêt.","Aidez vos clients à lire un code depuis leur espace après-vente. Ils pourront identifier le moment où appeler un technicien.","Quelles marques et familles d’appareils recevez-vous ? Indiquez les pannes les plus fréquentes et le nombre d’appels par mois."],
    autospec:["Changez de véhicule et vérifiez le moteur renvoyé avant de lire les échéances.","Proposez à votre client de retrouver sa génération et son moteur avant de prendre rendez-vous.","Précisez le parc à couvrir, le pays et les opérations que vous préparez en atelier."],
    wearthere:["Passez de Rome en juillet à Sydney en janvier pour voir comment le climat change les vêtements proposés.","Ajoutez une liste de vêtements à un guide de ville. Le mois choisi détermine les températures de référence.","Quelles villes couvrez-vous ? Précisez le type de séjour et les rubriques de votre guide."],
    chargematch:["Comparez le MacBook Air et l’iPhone avec leurs adaptateurs, puis testez le cas particulier de la montre.","Faites tester un appareil et un chargeur depuis une fiche produit avant de conseiller un câble.","Indiquez les appareils, les références de blocs et les combinaisons de ports à vérifier."],
    tripcost:["Changez le nombre de passagers. Les frais de voiture se partagent, chaque billet de train s’ajoute au total.","Aidez un groupe à comparer le prix total de plusieurs modes de transport sur le même trajet.","Quels trajets vos clients comparent-ils ? Précisez les villes, la taille des groupes et les tarifs dont vous disposez."]
  }[site];
  const practice = {
    fixcode:{
      ask:"Qu’avez-vous vu avant l’arrêt ?",
      reply:"Demandez le code tel qu’il apparaît, la marque et le type d’appareil. Si de l’eau se trouve au sol, arrêtez le questionnaire et orientez la personne vers le service après-vente.",
      check:"Sur Bosch E15, contrôlez la consigne d’arrêt avant d’afficher une question. Sur Samsung 4C, la première question doit porter sur l’arrivée d’eau.",
      brief:"Préparer les appels du service après-vente pour les lave-linge Samsung. Relever le code, l’étape du cycle et les éventuelles fuites sans demander de démontage.",
      data:"Commencez par la notice du pays de vente. Un même code peut changer de sens entre un lave-linge et un réfrigérateur, y compris au sein d’une marque."
    },
    autospec:{
      ask:"Quels documents demander à la réception ?",
      reply:"Prenez la dernière facture pour le kilométrage et le carnet pour l’intervalle. La carte grise française porte le numéro de série en case E. Le constructeur peut s’en servir pour confirmer la version.",
      check:"Comparez le calendrier de la Peugeot 208 à celui de la Tesla Model 3. La Tesla électrique ne doit pas recevoir de rappel de vidange moteur.",
      brief:"Préparer les révisions d’une flotte de 208 et de Model 3 en France. Montrer les opérations prévues et signaler les références à confirmer au garage.",
      data:"Les intervalles concernent une motorisation. Une campagne de rappel concerne des numéros de série. Conservez ces deux vérifications séparées."
    },
    wearthere:{
      ask:"Que garder dans un guide publié toute l’année ?",
      reply:"Décrivez le terrain dans le récit, par exemple les pentes et les pavés de Lisbonne. Laissez le lecteur choisir son mois pour adapter les couches et la protection contre la pluie.",
      check:"Comparez juillet à Rome et janvier à Sydney. Les deux dates tombent en été. La sélection doit suivre le climat de chaque ville.",
      brief:"Ajouter une liste à notre guide de Lisbonne. Laisser le lecteur choisir le mois de départ et consulter le poids estimé des vêtements avant son vol.",
      data:"Les jours de pluie décrivent le mois entier. Ils ne donnent pas le nombre de jours mouillés pendant un séjour de quatre nuits."
    },
    chargematch:{
      ask:"Faut-il vendre un deuxième chargeur ?",
      reply:"Demandez quel port le client utilise et ce qu’il branche à côté. Avec un MacBook Air M3, essayez le câble de 100 W avant de proposer un autre bloc.",
      check:"Sur l’iPhone 16, les 20 W sont le repère Apple pour la charge rapide par câble. Pour la montre, gardez la consigne sur le galet au lieu d’afficher une puissance USB-C directe.",
      brief:"Comparer un MacBook Air M3 et un iPhone 16 sur un chargeur à deux ports. Montrer la puissance de chaque port lorsqu’ils sont utilisés ensemble.",
      data:"Relevez la ligne de sortie du port sur le chargeur. Pour deux appareils, cherchez aussi les puissances indiquées à côté de « C1 + C2 »."
    },
    tripcost:{
      ask:"Quel prix demander pour les billets ?",
      reply:"Recueillez le prix par personne et par aller. Si un groupe bénéficie d’une réduction, divisez le total payé par le nombre de voyageurs avant de comparer au coût de la voiture.",
      check:"Passez de deux à trois voyageurs sur Paris–Lyon. Le prix du train doit augmenter d’un billet tandis que le péage total reste identique pour une seule voiture.",
      brief:"Comparer Paris–Lyon pour deux à cinq voyageurs. Donner le budget du groupe, la part de chacun et le temps de porte à porte selon le mode de transport.",
      data:"Distinguez le temps dans le train des accès aux gares. Pour Londres, ajoutez le délai conseillé avant le départ et vérifiez-le aussi au retour."
    }
  }[site];
  const base = { site, surface, kicker: info.clients };
  const intake={title:practice.ask,body:practice.reply};
  const acceptance={title:"Comment contrôler le résultat ?",body:practice.check};
  const example = { title: "En pratique", body: info.sample };
  const limit = { title: "À vérifier", body: info.limit };

  switch (surface) {
    case "business":
      return { ...base, title: info.title, lede: info.task, sections: [intake, example, limit] };
    case "developers":
      return { ...base, title: test, lede: first, sections: [
        acceptance,
        { title: "Reproduire le calcul", body: "Choisissez un exemple puis ouvrez les données techniques. Pour reproduire la réponse, envoyez les mêmes identifiants au point d’accès suivant.", code: `POST ${endpoint}` }, example] };
    case "api":
      return { ...base, kicker: `${name} · Démonstration`, title: reference, lede: info.data, sections: [acceptance,
        { title: "Calcul public", body: "Le widget envoie une requête JSON à cette adresse. Aucune clé requise pour la démonstration.", code: `POST ${endpoint}` },
        { title: "Erreurs", body: "En cas de réponse 404, vérifiez les identifiants saisis. Une réponse 429 indique que la limite de requêtes a été atteinte." },
        { title: "Accès professionnel", body: "La création de clés et les appels métier à l’API privée sont désactivés sur cette démonstration." }] };
    case "docs":
      return { ...base, title: docs, lede: practice.data, sections: [intake,
        { title: "Résultat inconnu", body: "Une réponse 404 peut signaler une entrée absente du catalogue. Invitez la personne à vérifier sa sélection." },
        acceptance, limit] };
    case "widgets":
      return { ...base, title: `Intégrer ${name}`, lede: widget, sections: [acceptance,
        { title: "Essayer le widget", body: "Ouvrez le calculateur, modifiez les champs préremplis et affichez le résultat.",code:`/embed/${site}` },
        { title: "Sur votre domaine", body: "Le widget fonctionne ici en démonstration. L’intégration sur un domaine tiers est désactivée." }, limit] };
    case "data":
      return { ...base, title: scope, lede: practice.data, sections: [example,
        { title: "Données couvertes", body: info.data },
        limit] };
    case "contact-sales":
      return { ...base, title: `Votre projet avec ${name}`, lede: project, sections: [
        { title: "Exemple de demande", body: practice.brief }, intake,
        { title: "Brouillon local", body: "La demande est enregistrée localement, sans envoi par e-mail ni attribution à un partenaire. Aucun devis ou rappel n’est programmé." }] };
  }
}

export function b2bNav(site: SiteId) {
  return B2B_SURFACES.map(surface => ({ href: `/${site}/${surface}`, label: navigation[surface] }));
}
