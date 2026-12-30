// Ces repères portent sur des signes déjà observés, sans essai ni démontage.
export function observation(appliance:string, subject:string) {
  if (/will-not-start/i.test(subject) && appliance==="dishwasher")
    return "Notez où vous avez aperçu de l’eau ou de la mousse. Gardez vos distances et laissez l’appareil à l’arrêt. Ne le basculez pas pour chercher la fuite.";
  if (/wont-start/i.test(subject))
    return "Le bandeau était-il complètement éteint ou un voyant restait-il allumé ? Signalez une coupure de courant déjà constatée. Ne testez pas la prise et ne réarmez pas le disjoncteur pour faire un essai.";
  if (/supply voltage|current error|power error/i.test(subject))
    return "Notez l’heure de l’alerte et toute coupure déjà constatée dans le logement. Ne testez pas la prise et ne réarmez pas le disjoncteur pour reproduire le défaut.";
  if (/signal communication/i.test(subject))
    return "L’afficheur s’est-il éteint avant l’alerte ? Indiquez à quel moment le programme s’est interrompu. Laissez les panneaux en place.";
  if (/overflow|check for oe/i.test(subject))
    return "Si le niveau d’eau monte encore, fermez l’arrivée d’eau uniquement si vous pouvez le faire sans risque. Gardez le hublot et le filtre fermés.";
  if (/leak|flood|antifuite|water in.*base|e15/i.test(subject))
    return "Restez à distance et ne relancez pas de cycle. Si vous connaissez déjà l’origine de la fuite, indiquez au technicien la zone concernée sans vous approcher.";
  if (appliance==="dryer" && /air|vent|d80|dry/i.test(subject))
    return "Le linge était-il encore humide à la fin du cycle ? Notez aussi si le séchage durait déjà plus longtemps les jours précédents. Ne relancez pas le sèche-linge pour le vérifier.";
  if (appliance==="fridge" && /fan|er if|er fs|defrost|icing|frost/i.test(subject))
    return "Notez si le bruit venait du congélateur ou de la partie réfrigérateur et si vous aviez remarqué du givre. Gardez les portes fermées. Ne grattez pas la glace et ne démontez aucun cache.";
  if (appliance==="fridge" && /door|seal/i.test(subject))
    return "L’alerte est-elle apparue après avoir rangé les courses ? Signalez un éventuel obstacle ou un joint déformé déjà remarqué. Limitez les ouvertures pour conserver le froid.";
  if (appliance==="fridge")
    return "Relevez la température affichée et précisez quel compartiment semble se réchauffer. Gardez les portes fermées. Si le froid n’est plus assuré, protégez les aliments périssables.";
  if (appliance==="oven" && /door|lock|latch/i.test(subject))
    return "La porte est-elle restée verrouillée après un nettoyage ou en fin de cuisson ? Laissez le four refroidir, sans tirer sur la poignée ni essayer de débloquer le verrou.";
  if (appliance==="oven")
    return "Le défaut est-il apparu à froid, en préchauffage ou en cours de cuisson ? Notez le programme et la température demandée. Laissez le four refroidir sans relancer la chauffe.";
  if (/drain|vidange|empty|pump|5c|not-draining/i.test(subject))
    return "Signalez un éventuel bourdonnement pendant la dernière vidange. Si l’évier refoulait au même moment, la canalisation commune peut être en cause. Gardez le filtre fermé.";
  if (/unbalanc|balourd|vibrat|spin/i.test(subject))
    return "Notez le contenu du tambour et le moment où les vibrations ont commencé. Une seule serviette gorgée d’eau peut peser plus lourd que le reste du linge.";
  if (appliance==="dishwasher" && /door|lock|latch/i.test(subject))
    return "Le programme s’est-il interrompu dès la fermeture ou pendant le lavage ? Signalez un panier qui dépassait ou un verrou qui accrochait. Ne forcez pas la porte.";
  if (appliance==="dishwasher" && /heat|dry|temperature/i.test(subject))
    return "La vaisselle était-elle froide ou encore mouillée à la fin du dernier cycle ? Notez le programme utilisé. En cas de vapeur, gardez la porte fermée et attendez le refroidissement.";
  if (/door|lock|hublot/i.test(subject))
    return "Le verrou a-t-il cliqué avant l’affichage du code ? Si vous voyez du linge dans le joint, signalez-le. Ne forcez pas la porte.";
  if (/inlet|fill|4c|supply|water level/i.test(subject))
    return "Signalez une coupure d’eau ou des travaux de plomberie récents. Si le défaut est apparu juste après l’installation, précisez-le au réparateur.";
  return "Notez le programme en cours, le moment de l’arrêt et le code exact. Une photo de l’afficheur permet de distinguer les caractères proches, comme le 5 et le S.";
}

const causes: [RegExp,string][] = [
  [/fuite|flotteur|aquastop|socle|joint de porte|bouchon|collier/i,"Une trace d’eau peut venir de plus haut que la flaque. Laissez l’appareil à l’arrêt et signalez l’endroit où l’eau est apparue."],
  [/verre/i,"Un éclat peut bloquer la pompe et blesser la main. Laissez le contrôle à un professionnel."],
  [/pompe/i,"Un bourdonnement indique que la pompe tente peut-être de démarrer. Seul un contrôle permet de distinguer un blocage d’une panne."],
  [/canalisation|évacuation|tuyau de vidange/i,"Si l’eau remonte aussi dans l’évier, précisez-le. Le problème peut se situer après le raccord de l’appareil."],
  [/électrovanne|vanne d’arrivée|vanne bloquée/i,"Cette vanne commande l’entrée d’eau. Le technicien vérifiera si elle reçoit la commande et si elle s’ouvre ou se ferme correctement."],
  [/robinet|pression faible/i,"Un débit faible dans les autres pièces du logement oriente vers l’alimentation en eau du bâtiment."],
  [/conduit/i,"Si le débit avait diminué à la sortie extérieure, précisez-le. Ne grimpez pas pour l’inspecter et ne débranchez pas la gaine."],
  [/peluches/i,"L’air chaud évacue l’humidité. Quand son passage se rétrécit, le linge peut rester humide malgré un cycle plus long."],
  [/tuyau d’arrivée/i,"Une courbe douce laisse passer l’eau. Signalez tout pli marqué que vous voyez depuis le côté, sans déplacer la machine."],
  [/tamis|filtre.*arrivée/i,"Une restriction à l’entrée ralentit le remplissage, même si le robinet est ouvert. Laissez le raccord en place."],
  [/filtre.*vidange|piège à objets|broyeur/i,"Des fibres peuvent freiner l’écoulement. Si la cuve est pleine, dévisser le bouchon risque de libérer l’eau d’un coup."],
  [/résistance/i,"La résistance produit la chaleur. Certaines sont cachées sous une paroi. Le technicien peut les tester sans vous demander de rallumer le four."],
  [/thermistance|thermostat|sonde|chauff/i,"La température mesurée peut différer de la consigne. Le technicien comparera la mesure et la commande avant de remplacer une pièce."],
  [/pressostat|capteur de niveau|durite de pression/i,"L’appareil utilise cette mesure pour décider quand arrêter le remplissage. Le niveau réel et le niveau détecté peuvent différer."],
  [/porte|verrou/i,"Si la fermeture n’est pas détectée, le cycle peut rester bloqué au départ. Ne forcez pas le verrou."],
  [/mousse|lessive/i,"Précisez le produit et la dose utilisés lors du dernier cycle. Un excès de mousse peut perturber la mesure du niveau d’eau."],
  [/amortisseur|pieds|calée|lourd|réparti|déséquilibr/i,"Précisez si le problème revient avec plusieurs charges différentes ou uniquement avec des pièces lourdes."],
  [/commande|carte|connecteur|faisceau|câblage|variateur/i,"Plusieurs composants partagent la même commande. Un contrôle électrique en atelier permet de les départager."]
];
export const explainCause = (label:string) => causes.find(([pattern])=>pattern.test(label))?.[1];
