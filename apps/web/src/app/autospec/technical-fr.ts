// Display copy only. Catalogue values, identifiers and original notes stay unchanged.
export function technicalLabel(value:string) {
  return value
    .replace("Low voltage","Basse tension")
    .replace("12V","12 V")
    .replace(" (vehicle-specific)"," · selon la version")
    .replace("flooded","au plomb à électrolyte liquide")
    .replace("depending on market","selon le marché")
    .replace("as on the cap","selon le bouchon")
    .replace("where specified","si le constructeur le précise")
    .replace(" meeting "," conforme à ")
    .replace(" or "," ou ")
    .replace("BMW blue / G48-equivalent","Bleu BMW ou équivalent G48")
    .replace(/confirm owner's manual/gi,"à confirmer dans le manuel")
    .replace("confirm on cap","vérifier le bouchon")
    .replace("as specified","selon les préconisations")
    .replace("DQ-coded DSG fluid only","Fluide DSG de référence DQ uniquement")
    .replace(/(Ford|PSA) spec/g,"norme $1");
}

export const dimensions:Record<string,string> = {
  make:"marque",model:"modèle",generation:"génération",engineCode:"code moteur",yearFrom:"première année",
  yearTo:"dernière année",market:"marché",trim:"finition",wheelConfig:"monte de pneus",
  drivetrain:"transmission",bodyStyle:"carrosserie"
};
export const precision:Record<string,string> = {
  UNKNOWN:"périmètre inconnu",EXACT:"tous les critères du catalogue sont renseignés",
  SCOPED:"motorisation identifiée, critères à compléter",GENERATION:"génération uniquement",MODEL_GENERIC:"modèle uniquement"
};

// Short reading notes, grouped only for variants that share the same precaution.
const cautions: [string,string,string][] = [
  ["egr-soot","Encrassement de l’admission","Sur la 320d, les petits trajets peuvent favoriser les dépôts. Un bruit seul ne suffit pas à en identifier la cause. En cas de perte de puissance, de mode dégradé ou d’alerte persistante de transmission, arrêtez-vous et faites contrôler le véhicule."],
  ["12v-hybrid 2zr-fxe-chr-note leb-h4-note g4le-note m15a-fxe-note m20a-fxs-note a25a-fxs-c-note hr12-note","Voyant READY éteint","Si READY ne reste pas allumé, faites vérifier la batterie auxiliaire de 12 V. Suivez la procédure du constructeur avant toute tentative de démarrage assisté."],
  ["e-gmp-58-note e-gmp-77-note i20-40-note eqb-300-note app310-58-note mach-e-75-note ex30-sm-note app310-60-note em57-40-note 500e-42-note","Démarrage et batterie auxiliaire","Une batterie 12 V faible peut empêcher la mise en route. Si READY reste éteint avec une alerte haute tension, immobilisez le véhicule. Évitez les câbles de démarrage et contactez l’assistance."],
  ["b48b20phev-note bg-phev-note","Circuit de refroidissement haute tension","Vérifiez les circuits de refroidissement propres à la version hybride. Si READY s’éteint avec une alerte haute tension, arrêtez-vous et contactez l’assistance."],
  ["dsg-service ea288b8-note ea288nx-note","Entretien de la boîte DSG","Vérifiez la référence de boîte et l’intervalle de vidange prescrit. En cas de surchauffe ou de mode dégradé, arrêtez-vous en sécurité."],
  ["belt-in-oil wet-belt-ford wet-belt-psa m282gla-note b7da-note eb2dts-note eb2dt-c3-note b7da-f-note","Courroie de distribution","Vérifiez auprès du constructeur le type de courroie et son échéance pour ce moteur. En cas de claquement ou d’alerte de pression d’huile, arrêtez-vous en sécurité et coupez le moteur."],
  ["timing-chain-note","Bruit au démarrage","Le kilométrage seul ne suffit pas pour décider d’une intervention. Si le moteur claque à froid et qu’un voyant s’allume, arrêtez-vous et faites contrôler le véhicule."],
  ["ac-clutch-note","Bruit inhabituel","L’année du véhicule compte pour identifier l’origine d’un bruit. En cas d’alerte de pression d’huile ou de température, arrêtez-vous en sécurité."],
  ["om654-dpf b47d20o1-note sh-vpts-note d420t-note 55268542-note","Filtre à particules","Un voyant isolé ne suffit pas pour décider de remplacer le filtre. En cas de mode dégradé ou de surchauffe, arrêtez-vous et faites contrôler le véhicule."],
  ["b47d20u11-note dv5rc-note","Alerte antipollution","Faites contrôler le système antipollution. Si le réservoir d’AdBlue est vide et qu’un blocage du démarrage ou un mode dégradé est signalé, arrêtez-vous en sécurité et appelez l’assistance."],
  ["b47d20x3-note ea288q5-note ea288tig-note ea288sb-note ea288ate-note a25a-fxs-note k9k-note 55260384-note k14c-note","Entretien de la transmission intégrale","Vérifiez le plan d’entretien de la version à quatre roues motrices. Si un voyant de transmission s’allume ou si la voiture force en virage, évitez d’insister. Arrêtez-vous en sécurité et faites contrôler la transmission."],
  ["b57d30-note om654glc-note b420t2-note aj200d-e-note ea897-note","Suspension et freinage","Faites confirmer le type de suspension avec le numéro de série. En cas de voyant rouge de freinage ou de suspension, arrêtez-vous en sécurité."],
  ["ea288kod-note my-rwd-j-note m3-lr-h-note","Pression et charge","Vérifiez à froid la pression sur l’étiquette de porte pour votre monte et votre charge. Si des vibrations accompagnent le voyant de pression, arrêtez-vous et faites contrôler les pneus."],
  ["ea211evo-note ea211leon-note pe-vps-note ea211evog-note pe-vps-30-note","Ratés moteur","Vérifiez le code moteur avant de choisir la norme d’huile. En cas de ratés, évitez de solliciter le moteur. Si le voyant du catalyseur s’allume, arrêtez-vous et demandez un contrôle."],
  ["b7da-mhev-note firefly-note","Arrêt automatique et batterie","En cas de défaut de l’arrêt automatique associé à un voyant rouge de batterie, arrêtez-vous en sécurité et faites contrôler le système électrique."],
  ["l15c-note","Niveau d’huile","Surveillez le niveau après des trajets courts. Si le niveau dépasse le maximum et que le moteur présente des ratés, arrêtez-vous en sécurité."],
  ["b38b15-note","Huile et transmission","Confirmez l’homologation de l’huile pour ce moteur. En cas d’alerte de pression d’huile ou de transmission, arrêtez-vous et demandez un diagnostic."],
  ["169a4-note om654e-note aj200d-note","Température moteur","Respectez le carnet de cette motorisation. En cas de surchauffe, de voyant de liquide de refroidissement, d’alerte d’huile ou de mode dégradé, arrêtez-vous en sécurité."],
  ["ea288evo-note","Préchauffage et antipollution","Vérifiez les consignes de cette génération de moteur. En cas de voyant de préchauffage anormal ou de mode dégradé, arrêtez-vous en sécurité et faites contrôler le véhicule."],
  ["timing-chain-3cyl m282-note ea288c8-note dkla-note g3lc-note g3le-note b420t-note h5h-note h4d-note eb2dts-c4-note h4d-s-note eb2adtd-note eb2dts-a-note b38a15a-note hr10ddt-note ea288b9-note g4fp-note g4fp-s-note eb2dts-308-note h4d-c-note eb2adtd-m-note b48a20a-note g3lc-k-note","Huile et génération du moteur","Vérifiez la norme et la périodicité dans le carnet de cette motorisation. Elles peuvent changer d’une génération à l’autre. En cas d’alerte de pression d’huile, arrêtez-vous en sécurité et coupez le moteur."]
];
export const readingNotes=new Map(cautions.flatMap(([ids,title,body])=>
  ids.split(" ").map(id=>[id,{title,body}] as const)
));
