# Audit qualité 3D des mini-jeux (scintillement, matières, formes)

7 décembre 2026. Étape 1 de la passe qualité visuelle : **aucun code de jeu n'a été modifié**. Seul ajout : la sonde
de mesure `tools/fiches/sonde-zfighting.js` (outil de contrôle, non chargé par le site).

## Méthode

1. **Lecture du socle** : `rendu.js`, `studio.js`, `stage3d.js`, `table.js`, `bureau.js`, et le système de qualité de
   `js/main.js` (objet `QUALITY`, l. 3608).
2. **Relevé statique** des 23 fichiers de `js/games/` : primitives, matières, étiquettes, plans minces posés à
   quelques millimètres d'une surface.
3. **Mesure dans le navigateur.** Chaque jeu est ouvert avec `?jeu=<formation>&debug`, et la sonde parcourt la scène
   réelle. Elle relève les paires de surfaces parallèles qui se recouvrent avec un écart inférieur à la précision du
   tampon de profondeur, à la distance où la caméra les voit. Deux niveaux :
   - **partout** : écart sous 4 pas de profondeur en 24 bits. La surface clignote sur tous les écrans.
   - **iPhone** : écart sous 1 pas en 16 bits. La surface clignote sur Safari quand le rendu n'a pas demandé de
     stencil (voir la cause n° 1).

   La sonde ignore les deux cas qui ne scintillent pas à l'écran : un objet posé *sur* un plan (sa face d'appui est
   cachée) et deux matières unies de même couleur.

   Limite : la mesure porte sur la vue d'ouverture de chaque jeu, tous les objets de la scène compris, même hors
   champ. Les étapes suivantes seront contrôlées pendant la passe.

   Pour la refaire :
   ```js
   const S = await import("/tools/fiches/sonde-zfighting.js"); await S.armer(); await S.mesurer()
   ```

## Ce que la mission supposait, et ce qui existe déjà

| Demande | État actuel | Décision |
|---|---|---|
| `RoomEnvironment` + PMREM pour `scene.environment` | **Déjà en place.** `soigner()` (rendu.js) ou, à défaut, studio généré en code (`studio.js`) : les 20 jeux 3D en ont un. | Rien à ajouter. |
| `PCFSoftShadowMap`, une lumière à ombres, `bias -0.0005` | **Déjà en place** partout (bias -0,0004 à -0,0005, `normalBias` réglé). Cartes d'ombre 1024 ou 2048 px **fixées en dur**, sans lien avec la qualité. | Brancher la taille sur la qualité (voir plus bas). |
| `ACESFilmicToneMapping` | Le campus et le rendu soigné utilisent **Khronos PBR Neutral**, choisi exprès pour garder justes les couleurs de la charte (`docs/charte-graphique.md`). Dans les jeux, c'est mélangé : Neutral (10 jeux), ACES (comptoir, jardin, robot, gaming), **aucun** (cargo, crise, marquelle, boutique, biodata). | **Neutral partout**, pas ACES : c'est la règle de la charte et du campus. ACES délave le bleu institutionnel et le bordeaux ISEA. |
| Migrer les `MeshBasicMaterial`/`MeshLambertMaterial` du décor | **Aucun Lambert ni Phong.** Les 140 `MeshBasicMaterial` sont presque tous voulus : faces de documents et écrans (texte lisible, `toneMapped:false`), ciels derrière les fenêtres, voyants et néons, zones de toucher invisibles. Le kit Kenney est déjà converti par `meuble()`. | Garder Basic pour le texte, les écrans et les zones invisibles. Ne passer en PBR que les rares objets de décor en Basic (ampoules mates, fenêtres pleines de gaming). |
| SMAAPass | **Absent de `vendor/`.** Le composeur existant (`studio.js`) rend déjà dans une cible MSAA ×4 (`samples:4`) : un SMAA en plus n'apporterait rien et coûterait une passe. | **Pas de SMAA.** Bloom léger seulement, en qualité haute. Aucune copie depuis npm n'est nécessaire. |
| Post-traitement « haute seulement » | Les jeux **ne lisent pas** le réglage de qualité du campus : ils devinent le téléphone (`innerWidth < 760`). Le flou de maquette de `studio.js` tourne sur **tout écran large, même en qualité basse**. C'est déjà un écart à la règle. | Exposer la qualité aux jeux et réserver tout post-traitement à la qualité haute. |
| Jeux « en refonte » (TP, Jour J, Marquelle) | Refondus et en ligne depuis la fusion `b337a2e` (APES, Véto, CUPGE, D2, LIEG, AES-E). La charte ne les mentionne pas. | Traités normalement. |

Périmètre réel : **21 jeux** branchés (`GAME_LOADERS`), pas 18.
- **20 ont une scène 3D.** Courée (`boutique.js`) en fait partie : c'est la seconde version du jeu EBMD.
- **`dossier.js` (EBMD, « téléphone ») est entièrement en HTML**, sans 3D : hors passe.
- `coldchain.js` est la petite scène 3D de `biodata.js` (DMB).

## Causes racines du scintillement

1. **Pas de stencil, donc 16 bits de profondeur sur iPhone** (la cause principale). Depuis three r163, le stencil
   n'est plus demandé par défaut, et Safari peut alors ne donner que 16 bits de profondeur. Le campus le demande
   (`main.js` l. 41, corrigé en octobre), ainsi que 4 jeux : comptoir, jardin, robot, gaming.
   - **14 rendus sur 18 ne le demandent pas** : `stage3d.js` (TP, Véto, CUPGE, D2, Cyber), `bureau.js` (CCA), audit,
     patrimoine, affaires, cargo, crise, guichet, marquelle, ruee, boutique, biodata/coldchain.
   - Sur iPhone, tout ce qui est posé à moins de 1 à 5 cm d'une surface y clignote : feuilles, affiches, étiquettes,
     tapis.
   - Correctif : une ligne par rendu (`stencil:true`), ou une fabrique commune.
2. **Plan proche trop petit pour la taille de la scène.** La précision se dégrade comme d² / near.
   - Affaires : near 0,03 pour une scène de 60 m, le pire relevé (258 paires à risque).
   - CCA : near 0,1 pour 250 unités.
   - Ossature `stage3d` : near 0,3, far 800 pour des scènes de 20 à 100 unités.
   - Correctif : near calé sur la distance minimale réelle de la caméra (0,2 à 0,5 selon le jeu), far serré sur la
     scène.
3. **Faces exactement coplanaires (0 mm).**
   - Cloisons et bandeaux qui se touchent face contre face : TP, Véto.
   - Disques de plateau empilés au même niveau : Crise.
   - Ardoise collée au flanc du comptoir : Comptoir.
   - Sol affleurant le dessus d'une plinthe ou d'un bac : Audit, Jardin, Cargo, D2.
   - Correctif : décaler l'un des deux de 2 à 5 mm, ou supprimer la face cachée.
4. **Feuilles et faces de documents à 6 mm de leur papier.** C'est le `doc()` commun d'Audit, Cargo, CCA, Jour J,
   Cyber et D2 (`thick + .006`). Correct en 24 bits, il clignote en 16 bits à plus de 15 m.
   - Correctif : `polygonOffset` sur la face, plutôt qu'un écart en millimètres. Ça ne dépend plus de la distance.
5. **Étiquettes.** Les sprites du socle (`label`) sont déjà en `depthTest:false` et `renderOrder:20` : pas de
   problème. Les étiquettes en plan (prix, plaques, affiches) n'ont ni `polygonOffset` ni ordre de rendu.

## Tableau par jeu

Les chiffres sont ceux de la mesure à l'ouverture. Pour les formes, le compte box/cyl est le nombre de primitives
« boîte » et « cylindre » ; Kenney est le nombre de meubles du kit utilisés.

| Formation · jeu | Socle | Partout | iPhone | Ce qui scintille (exemples mesurés) | Formes | Correctif prévu |
|---|---|---|---|---|---|---|
| Gestion · `comptoir` | rendu propre, stencil ✓, ACES | 2 | 1 | Ardoise collée au flanc du comptoir (0 mm) ; étiquette orange à 1 cm | 23 box, 0 Kenney, sans biseau | Décaler l'ardoise ; Neutral ; biseau ; tabourets et plante Kenney |
| SV · `jardin` | propre, stencil ✓, ACES | 3 | 2 | Sol affleurant le dessus des bacs (0 mm) ; étiquette à 2 mm | 28 box, 8 sphères (fleurs) | Sol 3 mm plus bas ; Neutral ; biseau sur les bacs |
| CFA · `audit` | propre + soin | 1 | 40 | Sol et dessus de plinthe (0 mm) ; faces des pièces à 6 mm ; plaques de porte à 1 cm | 26 box (sans biseau, le `box` local n'utilise pas RoundedBox), 6 Kenney | stencil ; polygonOffset des documents ; biseau |
| SPI · `robot` | propre, stencil ✓, ACES | 0 | 23 | Plan sur la paillasse à 1 mm ; vitre et cadre à 1 cm | Robot détaillé, `boxG` sans biseau | Neutral ; polygonOffset ; near 0,05 → 0,1 |
| Informatique · `gaming` | propre, stencil ✓, ACES | 1 | 13 | Affiche collée au flanc du personnage (0 mm) ; écran à 6,6 mm | Univers néon : Basic voulu | Neutral ; décaler l'affiche ; bloom en haute (néons) |
| DMB · `biodata` + `coldchain` | propre, **sans tonemapping** | 0 | 3 | Étiquettes des tubes à 1 cm | Petite scène | stencil ; Neutral ; polygonOffset des étiquettes |
| DGP · `patrimoine` | propre + soin | 0 | 19 | Tapis à 5 mm ; filets dorés à 1 cm | 34 box sans biseau, 24 cyl, 5 Kenney | stencil ; polygonOffset ; biseau |
| MBIF · `affaires` | propre, Neutral | **32** | **258** | Papiers et dossiers à 6 mm sur les étagères ; near 0,03 | 44 box, 0 Kenney | **Prioritaire** : near 0,03 → 0,15 ; stencil ; polygonOffset ; biseau |
| EBMD · `boutique` (Courée) | propre, **sans tonemapping** | à mesurer | à mesurer | Ne s'ouvre que depuis le campus ; la sonde n'a pas capté sa scène | 52 box | stencil ; Neutral ; biseau ; mesure pendant le lot |
| EBMD · `dossier` | HTML | — | — | Pas de 3D | — | Hors passe |
| MH · `crise` | propre, **sans tonemapping** | 6 | 20 | Disques de plateau coplanaires (0 mm) ; sol et socle | 12 box, 10 sphères | stencil ; Neutral ; décaler les disques |
| LP ABF · `guichet` | propre, Neutral | 0 | 3 | Affiche murale à 2 cm | 19 box | stencil ; polygonOffset ; plante et fauteuil Kenney |
| ÉcoFi · `ruee` | propre, Neutral | 0 | 0 | — | 22 box | stencil (prudence) ; biseau |
| LIEG · `cargo` | propre, **sans tonemapping** | 1 | 11 | Sol et plinthe (0 mm) ; documents à 6 mm | 22 box | stencil ; Neutral ; polygonOffset |
| AES-E · `marquelle` | propre, **sans tonemapping** | 0 | 12 | Marquages au sol à 2 cm vus à 60 m (near 0,5, far 500) | 35 box | stencil ; Neutral ; far 500 → 200 |
| APES · `tp` | stage3d + soin | 4 | 49 | Cloisons et bandeau cyan face contre face (0 mm) ; affiches | Biseau auto du socle, 10 Kenney | stencil via `stage3d` ; supprimer les faces doublées |
| Véto · `clinique` | stage3d + soin | 7 | 12 | Cloisons et plinthes coplanaires (0 mm) ; sol, herbe et boue à 1 à 3 cm | Biseau auto, 0 Kenney (vache glTF) | stencil via `stage3d` ; étager sol, herbe et boue ; polygonOffset |
| CUPGE · `jourj` | stage3d + soin | 0 | 8 | Feuilles à 5 mm ; horloge à 2 cm du mur | Biseau auto, 13 Kenney | stencil via `stage3d` |
| D2 · `moniac` | stage3d + soin | 3 | 9 | Sol et caisse (0 mm) ; vitre et cylindre (0 mm) | Biseau auto, 11 Kenney | stencil via `stage3d` ; décaler |
| Cyber · `rancon` | stage3d + soin | 0 | 29 | Tapis de souris à 12 mm ; affiches à 15 mm | Biseau auto, 11 Kenney | stencil via `stage3d` ; near |
| CCA · `signature` | bureau + soin | 12 | 47 | Faces de documents à 6 mm ; boiseries à 5 cm du mur ; scène de 250 unités, near 0,1 | 30 box, 24 cyl, 6 Kenney | stencil via `bureau.js` ; near 0,1 → 0,3 ; polygonOffset ; biseau dans `bureau.box` |

**Note CCA** : ce jeu est en cours d'écriture dans une autre session. Je ne toucherai qu'au socle `bureau.js`, une
fois cette session terminée, pour éviter les conflits.

## Correctif prévu dans le socle (Tâche 2)

**Choix d'architecture : un seul module `js/games/rendu.js`**, déjà importé ou importable par tous, plutôt que trois
socles. Les helpers ajoutés :

| Helper | Rôle |
|---|---|
| `qualiteJeu()` | Lit la qualité du campus. `main.js` l'écrira dans `document.documentElement.dataset.qualite` à chaque `setQuality`. À défaut (jeu ouvert seul), elle lit `campusfges:quality` et `qualityAuto`, puis devine comme le campus. Renvoie `haute`, `moyenne` ou `basse`. |
| `rendreJeu(canvas, o)` | Fabrique commune du `WebGLRenderer` : `stencil:true`, antialias, `NeutralToneMapping`, `SRGBColorSpace`, ratio de pixels selon la qualité (2 / 1,25 / 1, comme le campus). Remplace les 18 `new THREE.WebGLRenderer`. |
| `eviterChevauchement(mesh, axe, delta = .004)` | Décale l'objet le long de la normale de sa surface de pose. |
| `decalSurSurface(mesh)` | `polygonOffset` (-1, -1), `depthWrite:false` si transparent, `renderOrder = 1`. Appliqué aux faces de `doc()` (bureau, audit, rancon, moniac, jourj), aux étiquettes en plan et aux affiches. |
| Ordre de rendu documenté | Décals = 1, étiquettes en plan = 2, sprites = 3. Les sprites du socle (`label`) restent à 20, `depthTest:false` : ils doivent passer devant tout. |
| `boisBiseaute(l, h, p, mat, r = .015)` | RoundedBoxGeometry. Le `box()` local des jeux en rendu propre (audit, patrimoine, affaires, boutique, cargo, crise, marquelle, bureau) passera par lui, comme `stage3d` le fait déjà avec `soin`. Rayon borné à 18 % du plus petit côté. |
| Ombres selon la qualité | Haute : 2048 (1024 sur téléphone) ; moyenne : 1024 ; basse : 1024. La basse garde l'ombre, dont les jeux ont besoin pour la lecture des gestes : pas de régression. |
| Ombres de contact (haute seulement) | Un plan à dégradé radial sous les objets que l'on manipule, `depthWrite:false`, `polygonOffset`. |
| Post-traitement (haute seulement) | Le composeur de `studio.js` existe déjà. On y ajoute `UnrealBloomPass` (force 0,2, seuil 0,9 : seuls les écrans, néons et voyants `toneMapped:false` s'allument). Le flou de maquette n'est plus activé qu'en haute. En moyenne et en basse : rendu direct, sans composeur. |

## Formes : ce qui manque au catalogue

- **Kit Kenney (32 objets)** : bureaux, chaises, fauteuils, lampes, ordinateurs, bibliothèques, plantes, tapis,
  tables, cuisine, tabourets, poubelle, portemanteau, carton.
- **Rien en CC0 dans `modeles/`** pour la verrerie de laboratoire, les cuves et fûts (CCA), les étals, les caisses
  enregistreuses, le robot (SPI), le matériel vétérinaire et les néons.

  Ces objets restent modélisés en code, avec biseau. Les packs Kenney et Quaternius gratuits (*Food Kit*,
  *Industrial*, *City Kit*) pourraient en couvrir une partie. **Je ne les ajoute pas dans cette passe** : chaque
  modèle demande sa vérification de licence et une compression. C'est à décider à part.

## Ordre des lots (Tâche 3)

1. **Socle** : `rendu.js`, `studio.js`, `stage3d.js`, `bureau.js` et l'exposition de la qualité dans `main.js`. Ce
   lot corrige à lui seul TP, Véto, CUPGE, D2 et Cyber (stencil et near via `stage3d`).
2. **Pires relevés** : affaires, CCA (socle seulement), audit, patrimoine, cargo.
3. **Licences en rendu propre** : comptoir, jardin, robot, gaming, crise.
4. **Le reste** : guichet, ruee, marquelle, boutique, biodata/coldchain.
5. **Les jeux sur `stage3d`**, pour les faces coplanaires restantes et les détails d'ambiance : tp, clinique, jourj,
   moniac, rancon.

Après chaque lot : sonde sur chaque jeu (objectif « partout » = 0, « iPhone » proche de 0), console sans erreur,
captures, puis contrôle en qualité basse.

## Lot 1 · socle (7 déc. 2026) : fait

- **`rendu.js`** : nouvelles fonctions
  - `qualiteJeu()`, `QUALITE_JEU` et `ombreSelonQualite()` pour la qualité ;
  - `rendreJeu()`, la fabrique de rendu ;
  - `ORDRE`, `eviterChevauchement()` et `decalSurSurface()` contre le scintillement ;
  - `geoBiseau()` et `boisBiseaute()` pour les arêtes adoucies ;
  - `MATIERE`, les matières de base ;
  - `ombreContact()`, en qualité haute seulement.

  La taille d'ombre de `soleil()` suit maintenant la qualité.
- **`main.js`** : `setQuality` écrit le niveau dans `<html data-qualite>`.
- **`studio.js`** : le post-traitement n'est créé qu'en qualité haute. Le flou de maquette ne tourne plus en moyenne
  ni en basse. Le halo (bloom), à la demande du jeu, est plafonné à une force de 0,25 avec un seuil de 0,92.
- **`stage3d.js`** passe par `rendreJeu()` : stencil, ton neutre, densité selon la qualité. TP, Véto, CUPGE, D2 et
  Cyber en profitent directement.
- **`bureau.js`** (CCA) passe aussi par `rendreJeu()`. Autres changements :
  - plan proche 0,1 → 0,3 ;
  - ombre selon la qualité ;
  - `box()` à arêtes adoucies ;
  - faces de documents avec `polygonOffset`.

  Ce fichier n'est pas encore suivi par git : il sera commité avec le jeu CCA.

**Contrôles**

| Contrôle | Résultat |
|---|---|
| Stencil | Actif sur TP, Véto, CUPGE, D2, Cyber et CCA : 24 bits partout, plus de risque propre à l'iPhone sur ces 6 jeux. |
| CCA | Les faces de documents ne ressortent plus. Surfaces qui scintillent partout : 12 → 1, un contact entre deux cylindres de la balance. |
| Qualité basse | Aucun module de post-traitement chargé, densité ×1, ombre 1024, stencil actif. |
| Console | Aucune erreur, aucun avertissement WebGL (CFA, Gaming, TP, CCA). |

**Restent** : les faces coplanaires à 0 mm de TP (4), Véto (7) et D2 (3). Ce sont des corrections dans le code des
jeux, prévues au lot 5.

## Résultat final par jeu

À compléter à la fin de la passe.
