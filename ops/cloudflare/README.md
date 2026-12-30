# Penta sur Cloudflare Workers

Cinq Workers indépendants servent les vues publiques en mode prépublication sous `aetheriapro.workers.dev`. Chaque nom correspond au premier segment de son URL, parmi `fixcode`, `autospec`, `wearthere`, `chargematch` et `tripcost`. Le Worker redirige sa racine vers ce segment. Aucun domaine personnalisé n’a été modifié. Les pages utilisent les directives `noindex, nofollow`. Ces sites sont accessibles publiquement.

## Contenu de la livraison

- Le fichier `<site>.mjs` est le point d’entrée serveur. Le dossier homonyme contient uniquement les ressources publiques associées au binding Workers Static Assets `ASSETS`. Ne pas exposer le dossier parent comme racine de fichiers statiques.
- Le serveur exécute la route de calcul publique de chaque widget avec les fonctions du dépôt. Le contrat est consultable sur `/api/v1/contract`. Les autres chemins privés sous `/api/v1/` restent désactivés. Les événements reçoivent une réponse vide sans collecte.
- Le navigateur exécute les composants React avec un adaptateur de navigation, des liens et images HTML et les styles de base fournis. Il n’y a pas de rendu Next.js côté serveur. Le Worker contrôle les routes publiques dans le catalogue et renvoie un statut HTTP 404 pour les chemins inconnus. Les erreurs dans les paramètres des formulaires restent dans la page du produit. Les tableaux de bord privés et les secrets restent exclus.
- Les formulaires de prépublication conservent les vingt derniers brouillons et avis par catégorie dans le stockage local du navigateur. Les vider depuis les données du site sur un appareil partagé. Il n’y a ni système de gestion commerciale ni base de données distante pour ces messages.
- La météo et les tuiles géographiques dépendent de services tiers. Si les tuiles échouent, TripCost situe les extrémités du trajet sur un schéma à partir des coordonnées locales. La politique de prépublication limite l’intégration des widgets dans une page externe.

## Photographies

Les 61 photos de l’édition 10 sont rangées dans `apps/web/public/photos/<site>`. Leur registre figure dans `apps/web/src/components/edition/photos.ts`. Chaque nouvelle photo doit conserver son auteur, son texte alternatif, sa licence et le lien vers le fichier d’origine. Un agrandissement et les pages `/<site>/data#photos` donnent accès aux crédits. Les 61 fichiers sont des adaptations WebP avec mise à l’échelle et recadrage en CSS. Les illustrations générées restent distinctes des photographies.

Le script de construction ne copie que les photos du site choisi dans les ressources statiques. Après reconstruction, vérifier que les miniatures du registre se chargent avec une largeur naturelle positive et que la touche Échap ferme la vue agrandie et rend le focus au bouton.

## Reconstruire les fichiers localement

Depuis la racine du dépôt, copier les fichiers de préparation versionnés dans `ops/cloudflare/runtime/` vers un dossier de sortie distinct. Il contient `react.js`, `react-license.txt` et `routes.json`. Le premier fichier contient les bibliothèques React et React DOM 19.2.7 et leur ordonnanceur, sous licence MIT, disponibles dans les dépendances locales. Le fichier de routes est issu de `ENGINE_ROUTES` et `contractManifest()` du dépôt. La transformation locale a été testée avec Node 24, le module Babel de Playwright 1.62.1 et Sharp 0.35.5 accessibles par `require`. Après une modification de contrat, régénérer `routes.json` avec les exports de `@penta/platform-api` avant de reconstruire.

```sh
mkdir -p ../edge
cp ops/cloudflare/runtime/* ../edge/
node ops/cloudflare/build.cjs ../edge
node ops/cloudflare/check-fitting.mjs ../edge
node ops/cloudflare/check-reports.mjs ../edge
node ops/cloudflare/check-prices.mjs ../edge
```

Le chemin est explicite et doit désigner un dossier de préparation inscriptible. Les noms de produits à reconstruire peuvent être passés après le chemin. Le script ne publie rien. Les deux fichiers MJS de ce répertoire sont des modèles complétés par la construction. Le client et le serveur sont groupés séparément. Après une évolution du dépôt, vérifier les imports, les transformations des formulaires et les routes avant de publier de nouvelles versions.

Le déploiement a été effectué par le connecteur Cloudflare avec une session d’envoi des fichiers statiques, le module serveur, le binding `ASSETS` et l’activation du sous-domaine Workers. La construction locale et les trois contrôles ci-dessus fonctionnent sans clés de publication.

## Contrôles de reprise

1. Vérifier la redirection de chaque racine et les pages internes en accès direct, avec JavaScript activé.
2. Tester les calculs des cinq widgets sur `/embed/<site>`. Les soumissions doivent produire un résultat, sans passer par le tableau de bord privé.
3. Vérifier la conservation des relevés AutoSpec après changement du kilométrage et les contrôles des ports de ChargeMatch.
4. Reprendre les défauts de contenu et de parcours du rapport avant un lancement commercial. La compilation Next.js standard requiert toujours une installation réussie des dépendances verrouillées.

## WearThere · essayage facultatif

Le lien `/wearthere#essayage` et les pages de séjour, de climat et de valise partagent la cabine. La préparation d’une tenue, les changements par date, les calculs de bagage et l’export texte fonctionnent sans inférence. Les portraits, les mesures et les résultats de l’essayage restent en mémoire dans la page. L’enregistrement facultatif des photos de vêtements à plat dans le dressing est décrit plus bas. Ils ne sont inscrits ni dans les paramètres URL, ni dans le stockage local, ni dans le programme téléchargé.

Sur la version Cloudflare, le Worker ajoute `POST /api/wearthere/try-on` uniquement pour ce produit. L’adaptateur d’essayage utilise Workers AI directement. Le navigateur réduit et réencode le portrait habillé et les pièces de référence avant de transmettre le formulaire après consentement. Le serveur fixe le modèle et construit la consigne à partir des identifiants des pièces et des quatre nombres validés. Il refuse les consignes libres. La réponse est privée et sans cache. Ne pas activer de journalisation des corps HTTP.

Pour republier cette version, conserver les quatre bindings de WearThere et le module exportant la classe de quota.

| Nom | Type | Configuration |
| --- | --- | --- |
| ASSETS | assets | Ressources du site |
| AI | ai | Workers AI, modèle `@cf/black-forest-labs/flux-2-klein-4b` |
| FIT_RATE | ratelimit | namespace_id `14317980`, simple.limit 4, simple.period 60 |
| FIT_QUOTA | durable_object_namespace | classe `FittingQuota` dans le même Worker |

Le premier déploiement de la classe utilise le tag `fitting-quota-v1` avec `new_sqlite_classes: ["FittingQuota"]`. Les déploiements suivants conservent le binding sans rejouer la migration. Ce compteur transactionnel stocke le jour UTC et le nombre de demandes validées avant inférence, avec remise à zéro au changement de jour. Le plafond de la prépublication est de 16 appels par jour pour tout le site, y compris les inférences refusées ou interrompues après réservation. Il complète la limite locale par adresse. La consommation Workers AI est partagée avec les autres usages du compte.

Le contrôle local après construction utilise `node ops/cloudflare/check-fitting.mjs ../edge14` en remplaçant le dernier argument par le répertoire de sortie. Il vérifie la requête multipart, les limites et la confidentialité avec une réponse de test, sans image personnelle ni appel facturé. Le contrôle visuel est dans `tests/visual-qa/wardrobe.spec.ts`. Un essai réel du modèle demande un Worker doté des bindings. Sans eux, le site doit signaler l’indisponibilité et laisser l’utilisateur préparer son bagage.

### Essayage sur la photo de la personne

La cabine demande la stature et deux vues en pied. Le cadrage est indépendant pour chaque vue. Sur un fond uni, le navigateur repère le haut de la tête, les pieds et trois sections du buste. Il normalise les deux diamètres avec la stature, puis approche chaque tour par le périmètre d’une ellipse. Les trois résultats sont indicatifs. La posture, les bras, les vêtements et la perspective peuvent les fausser. Aucun étalonnage anthropométrique ni barème de marque n’est fourni.

Les repères sont déplaçables ou réglables au clavier. Une saisie manuelle prévaut jusqu’au rétablissement des estimations. Une seule vue ne fournit aucun tour automatique. Une personne peut saisir ses mesures prises au ruban et conserver uniquement sa vue de face. Remplacer la personne efface le profil, la stature, les mesures et les résultats antérieurs.

Le retardateur demande la caméra après un clic et ouvre un flux vidéo sans son. La prise, l’annulation ou la mise en arrière-plan ferment le flux. Le fichier importé et la capture sont réduits et réencodés sans EXIF. La photo de profil et les coordonnées des repères ne sont jamais transmises.

Chaque nouveau rendu demande la validation des mesures et l’accord explicite de la personne majeure. Le formulaire utilise l’en-tête `X-WearThere-Consent: adult-fit-v2` et les champs `person` (photo de face), `fit` (stature, poitrine, taille, hanches en centimètres entiers), `pieces` et jusqu’à trois JPEG de vêtements. Workers AI reçoit la photo et des indications de proportions pour adapter les vêtements. Il peut modifier les traits et le tombé. Le résultat ne prédit pas une taille commerciale. Les tests de réponse contrôlent le parcours avec une réponse de test, sans garantir la fidélité visuelle du modèle distant.

### Vue 3D locale après validation des mesures

Sur les pages WearThere, la cabine propose « Voir en 3D » une fois les deux contours disponibles et les mesures validées. Les diamètres de chaque section du buste sont redimensionnés à rapport constant pour respecter le tour saisi. Le maillage utilise aussi la hauteur des trois repères, la largeur des épaules et, quand les contours sont séparés, celle des bras et des mollets. Les deux photos servent à reconstruire les contours de la tête et à projeter le visage. Sans contours exploitables, le site propose de reprendre les photos et ne présente aucune silhouette de démonstration.

Le calcul et la rotation utilisent le navigateur, avec WebGL 2 ou un rendu logiciel simplifié. Les textures personnelles restent en mémoire sur cet appareil. Les photos de pièces à plat fournissent une teinte ou un échantillon de matière sur les patrons disponibles. Les zones hors champ, le dos, la posture, les coupes et le mouvement des tissus sont approximatifs. Le mode 3D ne fait aucun appel au service d’essayage photo et ne consomme aucun essai IA. Revenir à la photo impose un nouvel accord avant tout envoi.

### Titres, descriptions et parcours enregistrés

Le Worker produit un titre et une description dès la réponse HTML, avant le démarrage de React. Le site et le chemin déterminent ces textes. Les paramètres du formulaire et les données de l’appareil en sont exclus. Les pages de prépublication conservent les directives `noindex, nofollow` et le blocage de l’exploration dans `robots.txt`. Les blocs de résultats personnalisés balisés `data-nosnippet` limitent les extraits lors d’une éventuelle ouverture à l’indexation. Ce balisage ne protège pas de données confidentielles.

Après la construction des cinq Workers, lancer `ops/cloudflare/check-search.mjs` avec le chargeur TypeScript du dépôt, en passant le dossier des Workers puis, facultativement, le nom du CSV de sortie. Le contrôle parcourt les routes du catalogue, les pages professionnelles, les widgets et les pages légales. Il vérifie les statuts, les titres uniques par site, la présence de la description, la correspondance avec le titre Open Graph, l’absence du paramètre de test dans les métadonnées et le statut 404 d’une route inconnue par produit.

Sur demande, chaque site conserve dans le navigateur jusqu’à douze sélections sous la clé `penta.<site>.saved.v1`. Une sélection peut inclure un relevé de panne et ses notes, un véhicule, un branchement, une tenue, un bagage ou un trajet. Les photos et mensurations sont exclues de ces sélections. Sur un appareil partagé, supprimer les sélections après usage. Le parcours de sauvegarde et de reprise est couvert par `tests/visual-qa/personal.spec.ts`.

### Décisions et contrôles sur les pages internes

Les chemins concernés proposent une action secondaire accessible depuis la fiche. Les résultats restent des estimations. Les champs privés du devis et de l’agenda restent dans les composants, en dehors des URL.

- FixCode conserve les consignes de sécurité au premier plan. La section `#devis` compare le coût TTC en tenant compte des frais de visite acceptés ou refusés. Elle permet de télécharger une demande de précisions sans l’envoyer.
- AutoSpec utilise `#agenda` pour comparer la date limite du carnet à la projection kilométrique issue de deux relevés espacés d’au moins sept jours. Le fichier calendrier est un événement local à importer, jusqu’à quatorze jours avant l’échéance. Le site ne programme aucun envoi.
- WearThere propose dans `#alleger` de changer de paire portée ou de retirer des doublons en conservant un exemplaire de chaque pièce. Le poids estimé et les dimensions sont des contrôles distincts.
- ChargeMatch évalue dans `#duo` deux appareils USB-C avec leurs câbles respectifs et les paires de ports documentées. À défaut de partage adapté, chaque appareil est évalué seul.
- TripCost calcule dans `#mon-budget` le départ au plus tard sur le seul aller et le coût de l’ensemble du séjour pour le transport choisi. Les écarts d’heure entre les villes européennes du catalogue sont évalués hors changement d’heure. Le calcul ne consulte pas de grille horaire en temps réel.

Les cas de calcul figurent dans `apps/web/src/lib/decisions.test.ts`. Les parcours sont rejouables dans `tests/visual-qa/decisions.spec.ts`. Le script de vérification des titres contrôle aussi l’unicité des descriptions par site.

## Relevés et carnet personnel

Les [captures de cinq parcours](../../docs/suivi-reel/README.md) indiquent les données de démonstration et donnent accès aux sources.

1. Appliquer le schéma idempotent `ops/cloudflare/observations.sql` à une base D1 commune. Les requêtes utilisent les tables `field_reports` et `prices`. Attacher cette base sous le nom `DATA` à FixCode, ChargeMatch et TripCost. Ne jamais intégrer les données d’une base dans les fichiers statiques.
2. Sur FixCode et ChargeMatch, ajouter un binding de limitation de débit `FIELD_RATE` par Worker, avec deux identifiants de namespace distincts et une limite de 12 écritures par minute. La clé de limitation est l’adresse technique de la connexion. Le serveur ne copie pas cette adresse dans D1. Les envois sont bloqués en l’absence du binding.
3. Sur TripCost, configurer `17 */6 * * *` en UTC. Ce Worker actualise les prix de carburant des quinze villes et exécute la purge partagée des observations de plus de 365 jours ainsi que celle des instantanés de prix de plus de huit jours. Conserver cette tâche si les deux autres sites continuent à recevoir des contributions.
4. Préserver les bindings d’essayage de WearThere et `ASSETS` sur les cinq services. Contrôler les versions et les routes après déploiement. Ne jamais publier les données des tests locaux dans les relevés des utilisateurs.

### Données publiques et privées

- `/api/observations` répond en lecture par configuration. La médiane déclarative ne s’affiche qu’à partir de trois relevés parmi les 200 dernières déclarations comparables encore valides. Une contribution nécessite un accord explicite. Le navigateur conserve un reçu aléatoire pour la retirer. D1 conserve son empreinte, les identifiants de configuration, la valeur en centimes ou en centièmes de watt, le mois déclaré et l’horodatage. Supprimer la contribution avant d’effacer les données du navigateur.
- `/api/prices?city=paris&to=lyon` consulte les données du ministère de l’Économie et de SNCF Voyageurs. Les consultations à la demande réutilisent les prix de station pendant quatre heures et le barème ferroviaire pendant une journée. Les prix de secours archivés ne déclenchent pas d’alerte. L’alerte est une vérification sur la page ouverte. Aucun envoi en arrière-plan.
- AutoSpec conserve les passages en atelier et les dépenses dans le stockage local du navigateur, par version de véhicule. L’export CSV est disponible dans le carnet. Le dressing de WearThere enregistre les pièces et les photos à plat demandées dans IndexedDB sur cet appareil. Le carnet et le dressing ne sont pas transmis à D1.
- Les exemples de données des tests de serveur sont limités à SQLite en mémoire. Les contenus tiers restent soumis à leurs licences et conditions d’utilisation.
