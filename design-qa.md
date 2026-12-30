# Penta · Revue du 27 décembre 2026 · Édition 10

[Rapport et captures](../Dixieme/Rapport.html) · [Inventaire](../Dixieme/Inventaire.csv) · [Rubriques](../Dixieme/Rubriques.csv) · [Contrôles en ligne](../Dixieme/Cloudflare.csv) · [Archive](../Dixieme/QA-Penta.zip)

Les 255 cas précédents représentent 135 adresses de l’inventaire actuel, après regroupement des étapes et retrait des erreurs. Cette passe vérifie 8 334 adresses en local et ouvre 15 adresses séparément sur Cloudflare. La relecture humaine détaillée des textes et le choix d’un visuel propre à chacune des 8 334 adresses restent à faire. Les notes éditoriales de l’édition 9 sont conservées.

| Produit | Adresses vues en V9 | Tests locaux V10 | Exemple en ligne |
| --- | ---: | ---: | --- |
| FixCode | 27 | 665 | [LG Er IF et relevé pour le réparateur](https://fixcode.aetheriapro.workers.dev/fixcode/lg/fridge/er%20if-error) |
| AutoSpec | 23 | 643 | [Clio V et comparaison des entrées H4D-C et H5D](https://autospec.aetheriapro.workers.dev/autospec/renault/clio/5/1-0-tce-h4d-c/tyres) |
| WearThere | 34 | 2 043 | [Tokyo, douze mois à comparer](https://wearthere.aetheriapro.workers.dev/wearthere/tokyo#mois) |
| ChargeMatch | 27 | 1 957 | [Galaxy Watch7 et bloc USB-C](https://chargematch.aetheriapro.workers.dev/chargematch/galaxy-watch7/with/apple-20w) |
| TripCost | 24 | 3 026 | [Paris–Lyon à trois, frais de route répartis au centime](https://tripcost.aetheriapro.workers.dev/tripcost/paris/to/lyon/driving-cost?travellers=3&return=1&parking=15.01) |

Le script `scripts/public-inventory.ts` regroupe le catalogue et les adresses accessibles en navigation directe. Il distingue les hôtes pour les pages communes. Les redirections, les liens d’erreur, les paramètres de formulaire, les variantes orthographiques, les espaces privés et les services de calcul sont exclus. Les 27 liens Mac mini sont maintenus pour préciser qu’un cordon secteur est nécessaire. Le périmètre couvre les 105 véhicules après séparation de trois paires d’adresses, les 74 villes, les 1 846 couples appareil et bloc et les 1 507 trajets dans les deux vues.

Chaque adresse a rendu un statut HTTP 200 avec non-indexation. Le navigateur a remonté les composants React de chaque route locale à 320 et 1 440 px. Les contrôles portent sur le titre, la présence de texte, les images HTML, la largeur du document et la correspondance des liens avec les chemins connus. Les 165 551 destinations internes, dédoublées par écran après retrait des paramètres, incluent 32 606 ancres. Les 15 exemples illustrés ont aussi été chargés directement à 390 et 1 440 px. Les cadrages CSS et la qualité éditoriale ne peuvent être déduits de ces tests.

Les 269 tests hors ligne, 36 scénarios Playwright et 10 essais de navigation ciblés ont réussi. L’accès à npm reste bloqué. La compilation Next.js et les commandes habituelles du dépôt restent à vérifier. Les 61 photographies créditées comprennent la Galaxy Watch7 et un exemple de réfrigérateur à double porte. Les 28 références documentaires ne constituent pas une approbation des constructeurs. Les tarifs et la puissance restent des estimations.

---

# Penta · Revue éditoriale du 27 décembre 2026 · Édition 9

[15 cas avec comparaisons avant/après](../Neuvieme/Essentiel.html) · [Rapport complet](../Neuvieme/Rapport.html) · [510 captures et rapport](../Neuvieme/QA-Penta.zip) · [Textes](../Neuvieme/Editorial.csv) · [255 cas](../Neuvieme/Revue.csv)

Les notes ci-dessous sont une évaluation éditoriale interne. La clarté, l’utilité, la précision, la voix et les preuves comptent chacune pour quatre points. Les vérifications techniques et la direction artistique sont traitées à part.

| Site | Édito sur 20 | Exemple public | Limite |
| --- | ---: | --- | --- |
| FixCode | 17,5 | [Préparer le relevé Samsung UC](https://fixcode.aetheriapro.workers.dev/fixcode/diagnose?brand=samsung&appliance=washer&code=UC). On peut télécharger le code, la référence et ses observations sans relancer la machine. | Les références de modèles et les devis locaux restent à vérifier. |
| AutoSpec | 17,5 | [Convertir la pression de l’étiquette](https://autospec.aetheriapro.workers.dev/autospec/peugeot/208/p21/1-2-puretech/tyres). 2,3 bar donnent environ 33,36 psi et 230 kPa. | Le convertisseur change l’unité. Seul le constructeur peut confirmer la pression prescrite. |
| WearThere | 17,5 | [Rome, baskets aux pieds](https://wearthere.aetheriapro.workers.dev/wearthere/rome/july/packing?worn=sneakers). Le poids estimé des vêtements dans le sac passe de 2,45 à 1,75 kg. | Les poids, volumes et normales saisonnières restent des estimations. |
| ChargeMatch | 18 | [MacBook Air 15 pouces et bloc Apple de 70 W](https://chargematch.aetheriapro.workers.dev/chargematch/macbook-air-15-m3/with/apple-70w). Les trois câbles de 60, 100 et 240 W donnent respectivement 60, 70 et 70 W. | Comparaison simulée sur le même port. Une courbe de charge exige une mesure sur banc. |
| TripCost | 18 | [Paris–Lyon à trois, billets différents](https://tripcost.aetheriapro.workers.dev/tripcost/paris/to/lyon?travellers=3&return=1&train=29.99&backFare=42.70&parking=15.01). Train à 218,07 € et voiture à 207,01 € hors usure. Le stationnement couvre tout le séjour. | Simulation avec des prix d’exemple. Les frais locaux et les prix du jour restent à vérifier. |

Les [15 pages publiques](../Neuvieme/Cloudflare.csv) ont été contrôlées à 390 px, avec un accueil et deux pages internes par site. Les captures sont prises sur les Workers locaux sous Chromium. Chaque entrée a été vérifiée à 320, 390, 768, 1 024 et 1 440 px. La revue comprend 135 entrées et 120 étapes de parcours, dont 15 cas ciblés également rejoués à 320 px. Cinq pages d’erreur prévues et quinze autres chemins introuvables renvoient le statut 404.

La galerie passe de 48 à [59 photographies créditées](../Neuvieme/Photos.csv). Chaque nouvelle photographie a une légende, une attribution, une source et un statut de réutilisation. Les [28 références officielles](../Neuvieme/Sources.csv) incluent des documents techniques et des pages d’aide. La validation formelle par les constructeurs et les professionnels reste à obtenir.

Les [888 listes de voyage](../Neuvieme/Villes.csv) couvrent les 74 villes sur douze mois. Le retrait du poids et du volume d’une paire a été contrôlé sur les sept styles, soit 6 216 cas. Les [1 575 associations d’appareil et de chargeur](../Neuvieme/Ports.csv) ont été testées avec un câble de 60 W. Sur les [2 205 combinaisons par prise USB-C utilisée seule](../Neuvieme/Cables.csv), les trois câbles donnent le même plafond dans 1 927 cas. Dans 275 cas, un câble de 100 W suffit à atteindre le plafond le plus élevé de la simulation. Dans les trois derniers, le câble de 240 W permet de le dépasser.

Les 264 tests exécutés hors ligne et les [36 scénarios Playwright](../Neuvieme/Playwright.csv) ont réussi. Dix tests du budget, dont un nouveau, ont été rejoués après la correction des arrondis. Les essais ont révélé un débordement des cadres photo sur deux pages mobiles. Les nouvelles captures après correction couvrent le manomètre et la montre. L’accès à npm reste bloqué. La validation porte sur le client React pour Workers. La compilation Next.js et les commandes habituelles du dépôt restent à vérifier. Les cinq démos sont en accès public avec consigne de non-indexation.

---

# Penta · Revue éditoriale du 27 décembre 2026 · Édition 8

[15 parcours à ouvrir](../Huitieme/Essentiel.html) · [Rapport complet](../Huitieme/Rapport.html) · [480 captures et rapport](../Huitieme/QA-Penta.zip) · [Comparaison des textes](../Huitieme/Editorial.csv) · [240 cas détaillés](../Huitieme/Revue.csv)

Les notes évaluent uniquement les textes. La clarté, l’utilité, la précision, la voix et les preuves comptent chacune pour quatre points. Il s’agit d’une appréciation interne. La technique et la direction artistique font l’objet de vérifications distinctes.

| Site | Édito sur 20 | Vérification en ligne | Limite |
| --- | ---: | --- | --- |
| FixCode | 17 | [UC sur un lave-linge Samsung](https://fixcode.aetheriapro.workers.dev/fixcode/samsung/washer/uc-error) indique une variation de tension. Ub et UE concernent le déséquilibre du linge. | Tableau britannique à confronter à la notice du modèle. Coûts et durées à confirmer sur devis. |
| AutoSpec | 17 | [Pneus d’une 208](https://autospec.aetheriapro.workers.dev/autospec/peugeot/208/p21/1-2-puretech/tyres). Le code 0324 correspond à la troisième semaine de 2024. Une dimension différente masque les pressions. | La tension de la batterie auxiliaire de la Model 3 reste à confirmer par numéro de série. Les pages Tesla étaient inaccessibles. |
| WearThere | 17 | [Rome en juillet](https://wearthere.aetheriapro.workers.dev/wearthere/rome/july/packing). Chapeau pour la promenade et consignes des musées du Vatican avant de partir. | Températures habituelles, poids et volumes estimés. La sélection depuis l’accueil concerne Rome en juillet. |
| ChargeMatch | 17,5 | [iPhone 16](https://chargematch.aetheriapro.workers.dev/chargematch/iphone-16). Le comparateur indique les blocs à égalité et la prise à privilégier avec le câble choisi. | Les puissances sont simulées, leur évolution pendant la charge reste à mesurer sur banc. |
| TripCost | 18 | [Paris–Lyon à deux](https://tripcost.aetheriapro.workers.dev/tripcost/paris/to/lyon?travellers=2&access=5&exit=10). Avec 5 et 10 minutes d’accès, la durée totale passe à 2 h 49 à l’aller et 5 h 39 sur les deux trajets. | Billets, frais locaux et traversées à vérifier aux dates du voyage. |

Les [15 contrôles publics](../Huitieme/Cloudflare.csv) portent sur un accueil et deux pages internes par site. Les cinq Workers sont accessibles avec consigne de non-indexation. Les captures viennent des Workers locaux sous Chromium. Elles couvrent 135 pages ou états de départ testés de 320 à 1 440 px et 105 étapes de parcours à 390 et 1 440 px. Les contrôles portent sur ce périmètre. Les interfaces de secours ont été testées en l’absence de carte et de météo externes.

Les [888 listes de voyage](../Huitieme/Villes.csv) couvrent les 74 villes sur douze mois. La règle des soirées à 18 °C ou plus conserve une protection imperméable dans 73 cas pluvieux. Le chapeau remplace le pull dans 66 cas avec une maximale d’au moins 26 °C et moins de huit jours de pluie. Les [1 575 calculs de charge](../Huitieme/Ports.csv) comparent 63 appareils avec 25 blocs équipés de prises USB-C et un câble de 60 W.

Les 255 tests hors ligne et les [36 scénarios Playwright](../Huitieme/Playwright.csv) ont réussi. Après l’ajustement pour les climats secs, les cinq tests ciblés sur le vestiaire, dont un nouveau, ont réussi. Les cinq scénarios WearThere ont été rejoués. L’accès au registre npm reste bloqué. La validation porte sur le client React pour Workers. La compilation Next.js et les commandes habituelles du dépôt restent à vérifier.

Les [28 références officielles](../Huitieme/Sources.csv) documentent la rédaction. Aucune approbation formelle des constructeurs ni des professionnels n’a été obtenue. Les [48 photographies créditées](../Huitieme/Photos.csv) de la livraison précédente sont conservées et les illustrations sont identifiées séparément.

---

# Penta · Revue éditoriale du 27 décembre 2026 · Édition 7

[Rapport illustré](../Septieme/Rapport.html) · [Comparaison des textes](../Septieme/Editorial.csv) · [225 cas détaillés](../Septieme/Revue.csv) · [Rapport et captures](../Septieme/QA-Penta.zip)

Le point de départ est l’appréciation de 12/20 donnée aux textes de l’édition 6. Les notes ci-dessous sont des estimations internes. Elles évaluent la clarté, l’utilité, la précision, la voix et les preuves, à raison de quatre points par critère. La direction artistique et les résultats des contrôles techniques sont évalués séparément.

| Site | Édito sur 20 | Exemple en ligne | Limite |
| --- | ---: | --- | --- |
| FixCode | 16,5 | [Vidange bloquée et filtre fermé](https://fixcode.aetheriapro.workers.dev/fixcode/lg/washer/not-draining) | Coûts et durées à confronter à des devis réels. |
| AutoSpec | 16,5 | [Lire le flanc d’un 195/55 R16](https://autospec.aetheriapro.workers.dev/autospec/peugeot/208/p21/1-2-puretech/tyres) | Entretien à confirmer pour le véhicule précis. |
| WearThere | 16,5 | [Alléger la valise pour Rome](https://wearthere.aetheriapro.workers.dev/wearthere/rome/july/packing) | Poids et volumes estimés. Le transfert des tenues de l’accueil concerne Rome en juillet. |
| ChargeMatch | 17 | [Tester le câble puis le partage entre deux ports](https://chargematch.aetheriapro.workers.dev/chargematch/macbook-air-13-m3/with/anker-100w-2c) | Puissances simulées, mesures sur banc encore nécessaires. |
| TripCost | 17,5 | [Paris–Lyon à trois](https://tripcost.aetheriapro.workers.dev/tripcost/paris/to/lyon?travellers=3) | Prix indicatifs à remplacer par les billets du jour. |

Les [16 contrôles publics](../Septieme/Cloudflare.csv) portent sur un accueil et deux pages internes par site, plus la valise datée de Rome. Les 450 captures prises dans Chromium sur les Workers locaux couvrent 135 pages ou états et 90 étapes de parcours. Les 36 scénarios [Playwright](../Septieme/Playwright.csv) ont réussi, de même que 238 tests hors ligne et sept tests supplémentaires sur la traversée de la Manche et les tenues de Rome. Le classement et le calcul ont été vérifiés avec le prix seul, le délai seul, les deux valeurs et aucune valeur. Le fichier téléchargé signale la traversée manquante. Les cinq scénarios TripCost ont ensuite été rejoués.

Les cinq démos publiques restent en noindex. Le registre npm était inaccessible. Les essais locaux portent sur les versions React adaptées aux Workers. La compilation Next.js et les commandes habituelles du dépôt restent à vérifier. Les [21 références](../Septieme/Sources.csv) documentent les conseils. Une validation formelle des constructeurs et des professionnels reste à obtenir. Les [48 photographies](../Septieme/Photos.csv) et les illustrations ont des crédits distincts.

---

# Penta · Revue du 27 décembre 2026 · Édition 6

[Revue illustrée](../Sixieme/Rapport.html) · [223 cas détaillés](../Sixieme/Revue.csv) · [Crédits des 48 photos](../Sixieme/Photos.csv) · [21 références métier](../Sixieme/Sources.csv) · [Rapport et captures](../Sixieme/QA-Penta.zip)

| Site | Note sur 20 | Cas | Photos ajoutées | Exemple public |
| --- | ---: | ---: | ---: | --- |
| FixCode | 19 | 36 | 8 | [Lave-linge LG](https://fixcode.aetheriapro.workers.dev/fixcode/lg/washer) |
| AutoSpec | 19 | 41 | 12 | [Huile de la 208](https://autospec.aetheriapro.workers.dev/autospec/peugeot/208/p21/1-2-puretech/oil) |
| WearThere | 19,5 | 56 | 7 | [Bagage pour Rome](https://wearthere.aetheriapro.workers.dev/wearthere/rome/july/packing) |
| ChargeMatch | 19 | 41 | 11 | [Fiche Lightning de l’iPhone 14](https://chargematch.aetheriapro.workers.dev/chargematch/iphone-14/with/apple-5w) |
| TripCost | 19 | 46 | 10 | [Départ de St Pancras](https://tripcost.aetheriapro.workers.dev/tripcost/london/to/paris) |

Trois pages communes complètent les 220 cas propres aux produits. La note éditoriale porte sur la direction artistique, les médias, les textes, le parcours et la fiabilité des données. Chaque critère vaut quatre points. Les 21 documents consultés le 26 décembre ne constituent pas une approbation des constructeurs. Les valeurs d’entretien et de charge nécessitent des vérifications sur les références exactes. Les tarifs, la météo et les conditions du billet sont à confirmer pour le séjour.

## Contrôles de l’édition 6

Les [18 contrôles publics](../Sixieme/Cloudflare.csv) couvrent les registres de photos et les cinq accueils, ainsi que huit autres parcours. Les [36 scénarios Playwright](../Sixieme/Playwright.csv) de `product-first.spec.ts` ont tous réussi lors de la dernière exécution dans Chromium avec le lanceur disponible et l’adresse locale de chaque Worker. Les tests de la valise contrôlent le poids avant retrait, après retrait et après restauration. Les contrôles des crédits couvrent les cinq produits.

- Tests locaux du client React des Workers dans Chromium sur 135 entrées aux largeurs 320, 390, 768, 1 024 et 1 440 px. Aucun débordement horizontal du document ou échec de chargement des éléments image sur la dernière passe. Contrôle du centre du titre à 390 et 1 440 px après correction de la position de la photo du kit.
- 88 étapes complémentaires à 390 et 1 440 px. Les 446 captures de la matrice sont consultables dans le rapport. Les fichiers sources sont dans l’archive. Chaque produit a un test d’ouverture du zoom, de fermeture au clavier et de retour du focus.
- 130 entrées HTTP 200 et cinq erreurs 404 attendues. Quinze URL invalides supplémentaires ont aussi renvoyé 404. Après republication, les cinq accueils et les cinq registres de crédits ont été chargés dans un navigateur Cloudflare. Les images du registre ont une largeur naturelle positive.
- Les 238 tests du dépôt exécutés par le lanceur hors ligne passent. Le registre npm était inaccessible, ce qui empêche de valider la chaîne Next.js, le typage, le lint et les tests Playwright standards. Les appels aux services de carte et météo ne sont pas validés en ligne. Safari et Firefox restent à contrôler. Les sites publics utilisent le [client React pour Cloudflare Workers](ops/cloudflare/README.md) et les directives de non-indexation.

---

# Penta · Revue du 26 décembre 2026

[Rapport illustré](../Cinquieme/Rapport.html) · [213 cas](../Cinquieme/Revue.csv) · [21 références officielles](../Cinquieme/Sources.csv) · [Captures et rapport hors ligne](../Cinquieme/QA-Penta.zip)

Les cinq démos publiques sur Cloudflare Workers utilisent un client React et les moteurs du dépôt. Les 135 points d’entrée comprennent trois pages communes et cinq pages introuvables contrôlées. Les 78 étapes supplémentaires couvrent les interactions, le changement de ville et les cas limites. Les captures intégrées au rapport proviennent de Chromium sur les versions locales. Les cinq pages de références et des parcours de chaque site ont également été vérifiés à distance après publication.

| Site | Parcours public | Références | Validation encore ouverte |
| --- | --- | --- | --- |
| FixCode | [Bosch E15](https://fixcode.aetheriapro.workers.dev/fixcode/bosch/dishwasher/e15-error) | [Bosch et Samsung](https://fixcode.aetheriapro.workers.dev/fixcode/data#sources) | Référence exacte et marché, relecture en atelier |
| AutoSpec | [BMW G20](https://autospec.aetheriapro.workers.dev/autospec/bmw/3-series/g20/320d-b47/tyres) | [Constructeurs et Michelin](https://autospec.aetheriapro.workers.dev/autospec/data#sources) | Carnet d’entretien et configuration par VIN |
| WearThere | [Lisbonne](https://wearthere.aetheriapro.workers.dev/wearthere/trip?city=lisbon&start=2027-07-12&end=2027-07-16) | [Ryanair et easyJet](https://wearthere.aetheriapro.workers.dev/wearthere/data#sources) | Réservation, gabarit et pesée, météo du séjour |
| ChargeMatch | [iPhone 16 et Apple 20 W](https://chargematch.aetheriapro.workers.dev/chargematch/iphone-16/with/apple-20w) | [Fiches Apple](https://chargematch.aetheriapro.workers.dev/chargematch/data#sources) | Protocole, câbles et charge multiprise à mesurer sur banc |
| TripCost | [Paris–Londres](https://tripcost.aetheriapro.workers.dev/tripcost/paris/to/london?travellers=3&return=1) | [SNCF Connect et Eurostar](https://tripcost.aetheriapro.workers.dev/tripcost/data#sources) | Prix par date et par sens, traversée et temps d’accès |

Les sources ont été consultées à titre documentaire. Les illustrations sont générées et les prix sont indicatifs. Les 238 tests du dépôt exécutés par le lanceur hors ligne sont passés. La chaîne standard pnpm reste à exécuter avec accès au registre. L’assemblage Cloudflare est documenté dans [le guide de livraison](ops/cloudflare/README.md).

---

## Archives de la revue locale des pages internes

[Parcourir les 150 captures](../QA/Penta-Pages-internes.html) · [Comparer les cinq accueils aux maquettes V2](../QA/Comparaison-V2.png)

Les cinq identités visuelles sont déclinées sur 51 modèles de pages internes, avec leurs textes, leurs médias et leurs formulaires. Parmi ces modèles, 16 couvrent les parcours grand public et 35 les rubriques professionnelles. Les widgets intégrés et les écrans 404 ont également été adaptés pour chaque marque.

![Un parcours mobile par site](../QA/Interieurs-mobile.png)

## Continuité avec les accueils

Les accueils V2 validés servent de référence pour la couleur, le cadrage, la typographie et les commandes. Les vues internes ont été composées pour les tâches propres à chaque site. Aucune maquette distincte ne fixait leur géométrie au pixel près.

| Site et référence V2 | Déclinaison observée sur la fenêtre entière | Ordinateur | Mobile |
| --- | --- | --- | --- |
| [FixCode · 1 586 × 992](../QA/Integration/fixcode.png) | Le fond jaune et le bleu du diagnostic encadrent la fiche Samsung 4C. Le tuyau illustré accompagne la première vérification. Les consignes de sécurité précèdent les détails. | [Code 4C](../QA/Interieurs/fixcode-2.png) | [Code 4C](../QA/Interieurs/fixcode-2-m.png) |
| [AutoSpec · 1 586 × 992](../QA/Integration/autospec.png) | La Peugeot 208 et son moteur restent identifiables dans le garage. Le rouge et les titres inclinés laissent place à un carnet d’entretien sur fond clair. | [Garage à 30 000 km](../QA/Interieurs/autospec-2.png) | [Garage](../QA/Interieurs/autospec-2-m.png) |
| [WearThere · 1 568 × 1 003](../QA/Integration/wearthere.png) | Photo de saison, titres en italique et palette bordeaux et pêche relient le carnet de Rome à la liste illustrée des vêtements. | [Rome en juillet](../QA/Interieurs/wearthere-2.png) | [Valise](../QA/Interieurs/wearthere-2-m.png) |
| [ChargeMatch · 1 586 × 992](../QA/Integration/chargematch.png) | Le résultat en vert sur violet domine le branchement du MacBook Air. Le câble et la répartition des ports expliquent la puissance estimée. | [MacBook et chargeur](../QA/Interieurs/chargematch-1.png) | [Branchement](../QA/Interieurs/chargematch-1-m.png) |
| [TripCost · 1 568 × 1 003](../QA/Integration/tripcost.png) | Le paysage, la flèche orange et la typographie vert foncé conduisent de Paris à Lyon. Les résultats distinguent le coût du groupe et celui d’un voyageur. | [Paris–Lyon](../QA/Interieurs/tripcost-0.png) | [Comparatif](../QA/Interieurs/tripcost-0-m.png) |

Les sept rubriques professionnelles de chaque site couvrent l’offre, les développeurs, l’API, la documentation, les données, les widgets et le contact commercial. La galerie inclut notamment [la documentation FixCode](../QA/Interieurs/fixcode-docs.png), [les données AutoSpec](../QA/Interieurs/autospec-data.png), [l’offre WearThere](../QA/Interieurs/wearthere-business.png), [le widget ChargeMatch](../QA/Interieurs/chargematch-embed.png) et [l’erreur 404 TripCost](../QA/Interieurs/tripcost-404-m.png).

## Commandes et résultats après interaction

![Zones contrôlées après interaction sur mobile](../QA/Interieurs-actions.png)

| Vérification sur ordinateur et mobile | État observé |
| --- | --- |
| [FixCode](../QA/Interieurs/fixcode-action-m.png) | Une pression d’eau normale mène à la deuxième vérification. Recommencer revient à la première. Un code inconnu est signalé. |
| [AutoSpec](../QA/Interieurs/autospec-action-m.png) | Les cinq contrôles renseignés font apparaître l’indice. Après passage à 40 000 km, le véhicule reste la Peugeot 208. |
| [WearThere](../QA/Interieurs/wearthere-action-m.png) | Retirer un vêtement ramène le total à six sur sept. La remise à zéro rétablit les sept pièces. Le changement de ville affiche Lisbonne. |
| [ChargeMatch](../QA/Interieurs/chargematch-action-m.png) | Le remplacement du câble fait passer l’estimation de 60 à 70 W. Un deuxième port occupé la ramène à 65 W. |
| [TripCost](../QA/Interieurs/tripcost-action-m.png) | Retirer les péages ramène le montant à 72 €. L’usure modifie le total. La fiche de détail conserve le groupe et les réglages. |

## Corrections vérifiées

| Priorité et constat | Correction et contrôle de reprise |
| --- | --- |
| P2 · Le bouton de diagnostic FixCode héritait du style secondaire. | Le style secondaire cible les actions consécutives. Le premier bouton est redevenu bleu sur les deux formats. Les points d’interrogation restent attachés au texte. |
| P2 · Deux commandes ChargeMatch portaient le nom « Câble ». | L’indicateur annonce « Câble en watts ». Le sélecteur conserve son nom et le changement de câble déclenche le calcul attendu. |
| P2 · Le lien vers les frais TripCost perdait des réglages. | Le lien transporte les valeurs saisies. Avec deux voyageurs, l’usure incluse et aucun péage, le détail reprend le montant de 109 €. |
| Contrôle 404 · Une URL de test visait l’accueil FixCode. | La capture a été reprise sur une adresse interne inconnue. Le bandeau et le lien de retour de la marque sont visibles. |

Aucun défaut visuel P0, P1 ou P2 encore ouvert dans l’échantillon local. En P3, certains compléments techniques et extraits de notices restent dans leur langue d’origine. Des illustrations générées sont utilisées quand une photographie exacte manque. Elles ne suffisent pas à identifier une version de véhicule ou un lieu.

## Méthode et limites

- Chromium a rendu les 51 modèles et neuf variantes à 320 × 844, 390 × 844, 768 × 900, 1 024 × 900 et 1 440 × 920 pixels CSS. Aucun débordement horizontal, média manquant ou erreur de console relevé sur les cas contrôlés. Les données dynamiques ont été échantillonnées.
- Les cinq états après interaction, les cinq widgets et les cinq pages introuvables ont été contrôlés à 390 × 844 et 1 440 × 920. La galerie rassemble ainsi 75 vues dans chacun des deux formats. Les captures montrent la fenêtre visible. À l’échelle 1×, les dimensions en pixels des PNG correspondent aux dimensions CSS, y compris pour les références d’accueil. Les planches de synthèse sont réduites.
- Les essais utilisent les composants React, les styles, les médias et les moteurs du dépôt. Le banc local simule les services Next.js de navigation, d’image et de police ainsi que les styles de base de Tailwind. Les réponses aux formulaires ont été simulées localement. Aucune demande commerciale n’a été envoyée. La météo en direct, les cartes distantes et les API externes restent à vérifier.
- Le registre npm était inaccessible lors de l’installation verrouillée. Les commandes habituelles de lint, de typage, de tests, de compilation, de démarrage et de QA Playwright n’ont pas pu aboutir. Le contrôle hors ligne sous Node réussit 215 tests sur 223, dont les deux nouveaux tests de couverture du français FixCode. Les huit échecs sur les critères SEO, la demande et les coûts de trajet existaient déjà lors du contrôle de référence.
- Le verdict ci-dessous porte uniquement sur le contrôle visuel local. La compilation et le rendu Next.js de production restent à valider. Aucun déploiement effectué.

final result: passed
