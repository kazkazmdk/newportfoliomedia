# Cinq parcours à essayer sur Cloudflare

Version de prépublication du 30 décembre 2026. Les captures montrent les outils en situation, sur les versions locales des Workers à 1 340 et 390 px de largeur. Les noms, seuils et factures de démonstration sont fictifs. Les prix de station et les relevés de laboratoire proviennent des publications indiquées.

## [FixCode](https://fixcode.aetheriapro.workers.dev/fixcode/bosch/dishwasher/e15-error#facture) · Bosch E15 · Lave-vaisselle

Saisissez le montant TTC réellement payé après les aides. Le bonus de 50 € publié par ecosystem pour un lave-vaisselle éligible s’affiche séparément. La saisie reste privée par défaut. Une contribution peut être retirée depuis le navigateur qui l’a envoyée.

[Conditions du bonus](https://www.ecosystem.eco/reparer/equipement/lave-vaisselle)

![FixCode sur ordinateur](fixcode.jpg)

[Voir la capture mobile](fixcode-mobile.jpg)

## [AutoSpec](https://autospec.aetheriapro.workers.dev/autospec/peugeot/208/p21/1-2-puretech/maintenance#carnet) · Peugeot 208 · 1.2 PureTech

Le carnet conserve les dates, les kilomètres, les interventions et les dépenses de cette version du véhicule dans le navigateur. Les deux lignes de la capture sont des exemples de test. L’export CSV, la correction du compteur et la suppression ont été testés.

![AutoSpec sur ordinateur](autospec.jpg)

[Voir la capture mobile](autospec-mobile.jpg)

## [WearThere](https://wearthere.aetheriapro.workers.dev/wearthere/lisbon/october/what-to-wear#essayage) · De Lisbonne à Rome · Dressing

Une paire de baskets ajoutée pour Lisbonne réapparaît à Rome. Le nom, la catégorie et la photo du vêtement sont conservés dans le navigateur. Le dressing exclut les photos de la personne et ses mensurations. L’essayage photo distant reste soumis à un accord distinct.

[Brooke Fishwick · Black Converse sneakers · CC BY-SA 3.0 · miniature WebP](https://commons.wikimedia.org/wiki/File:Black_Converse_sneakers.JPG) · [Licence de la photo](https://creativecommons.org/licenses/by-sa/3.0/)

![WearThere sur ordinateur](wearthere.jpg)

[Voir la capture mobile](wearthere-mobile.jpg)

## [ChargeMatch](https://chargematch.aetheriapro.workers.dev/chargematch/iphone-16/with/apple-140w#mesure) · iPhone 16 · Apple 140 W

Huit relevés issus de trois essais ChargerLAB couvrent trois modèles d’iPhone. Le calcul à partir des volts et ampères saisis est distinct de la mesure de laboratoire. L’arrondi des valeurs affichées peut expliquer un écart. Les autres configurations utilisent les données de compatibilité disponibles.

[Essai ChargerLAB sur l’iPhone 16](https://www.chargerlab.com/apple-iphone-16-charging-test-chargerlab-compatibility-100/)

![ChargeMatch sur ordinateur](chargematch.jpg)

[Voir la capture mobile](chargematch-mobile.jpg)

## [TripCost](https://tripcost.aetheriapro.workers.dev/tripcost/paris/to/lyon?travellers=3&return=1#prix-releves) · Paris–Lyon · Trois voyageurs

Le SP95-E10 et le gazole proviennent des déclarations de stations dans un rayon de 10 km autour de 15 villes françaises. Le relevé porte sur 100 stations au maximum et exclut les prix de plus de sept jours. Le seuil est vérifié à l’ouverture de la page et toutes les 30 minutes tant qu’elle reste ouverte. La SNCF publie une fourchette de tarifs de seconde classe. La disponibilité d’un billet à une date choisie reste à vérifier.

[Prix à la pompe · Ministère de l’Économie](https://data.economie.gouv.fr/explore/dataset/prix-des-carburants-en-france-flux-instantane-v2/) · [Barème SNCF Voyageurs, ODbL](https://data.sncf.com/explore/dataset/tarifs-tgv-inoui-ouigo/). La grille de la capture prend effet le 2 janvier 2027.

![TripCost sur ordinateur](tripcost.jpg)

[Voir la capture mobile](tripcost-mobile.jpg)

## Comment lire les résultats

Sur FixCode et ChargeMatch, la médiane nécessite au moins trois déclarations comparables datant des douze derniers mois. Une déclaration n’est pas une facture authentifiée ou une validation constructeur. Le test de la médiane utilise une base SQLite temporaire. Aucune contribution de démonstration n’est chargée dans la base publique.

Le contrôle automatique vérifie les titres et les descriptions de 8 334 chemins. Les essais interactifs portent sur un échantillon de parcours. Les cinq sous-domaines Cloudflare restent en prépublication avec la directive `noindex`.

[Reconstruction et contrôles techniques](../../ops/cloudflare/README.md)
