# Phase 4 : maquette 3D de la MEL, étape A (recherche)

Relevés du 8 décembre 2026. Page d'essai : `tools/mel3d/test.html` (à ouvrir par un serveur local,
par exemple la configuration « campus-statique » : `http://localhost:8770/tools/mel3d/test.html?vue=aerien`).
Paramètres : `?vue=aerien|rue|eura`, `?sse=16` (erreur d'écran tolérée, en pixels ; plus petit = plus fin).

## La source

| | |
|---|---|
| Jeu | « Maquette 3D - 2020 - MEL », data.gouv.fr (`maquette-3d-2020-mel-1`) |
| Licence | **Licence Ouverte 2.0** (`lov2` dans l'API data.gouv.fr) : compatible |
| Producteur | Métropole Européenne de Lille |
| Adresse | `https://webimaging.lillemetropole.fr/externe/maillage/2020_mel_5cm/tileset.json` |
| Format | 3D Tiles 1.0, `gltfUpAxis: Y`, raffinement `REPLACE`, volumes en sphères (coordonnées ECEF) |
| Tuiles | `.b3dm` = glTF 2.0 binaire + `RTC_CENTER`, **sans Draco ni extension**, une texture JPEG par tuile, pas de table d'objets (`BATCH_LENGTH: 0`) |
| Arborescence | racine de 200 Ko + sous-tilesets `.json` chargés à la demande |
| Accès | `Access-Control-Allow-Origin: *` : lisible directement par le navigateur ; pas de compression HTTP (gzip) |

Une version 2016 (10 cm) existe aussi, sous la même licence (`maquette-3d-mel-2016-1`).

## Poids réel sur le quartier (Vauban + Euratechnologies)

Zone : celle de `tools/build_map.py` élargie à Euratechnologies (lat 50,6250 à 50,6363, lon 3,0150 à 3,0514).
Taille mesurée par requêtes HEAD sur 40 tuiles tirées au hasard par niveau (`geometricError`) :

| Erreur géométrique | Tuiles | Poids moyen | Total du niveau |
|---|---:|---:|---:|
| 128 à 8 m | 15 | 22 à 89 Ko | 0,6 Mo |
| 4 m | 11 | 228 Ko | 2,5 Mo |
| 2 m | 31 | 231 Ko | 7,0 Mo |
| 1 m | 71 | 207 Ko | 14,4 Mo |
| 0,5 m | 252 | 190 Ko | 46,6 Mo |
| 0,25 m | 742 | 137 Ko | 99 Mo |
| 0,125 m | 1 661 | 143 Ko | 232 Mo |
| 6 cm | 4 616 | 90 Ko | 407 Mo |
| 3 cm | 4 609 | 257 Ko | 1 154 Mo |
| **Tous niveaux** | | | **≈ 1,96 Go** |

Hors de question de l'héberger sur GitHub Pages ni de le précharger : seul un **chargement à la demande depuis
le serveur de la MEL** est envisageable. En pratique, une vue ne charge qu'une vingtaine ou une trentaine de tuiles (mesures ci-dessous).

## Essai dans three.js 0.165

three.js 0.165 **n'a pas de chargeur 3D Tiles** dans `examples/jsm` (le dossier `vendor/` ne contient d'ailleurs
que `GLTFLoader`). Le format est assez simple pour s'en passer : la page d'essai lit l'en-tête b3dm, passe le glTF
au `GLTFLoader`, applique `RTC_CENTER`, la rotation Y→Z et le passage ECEF → repère du campus (même origine que
`build_map.py`). Les matériaux sont remplacés par des `MeshBasicMaterial` : la lumière est déjà dans les photos.

Calage vertical : sol trouvé entre −3,5 m et +4,3 m de la hauteur 0 du campus avec une altitude d'origine fixée
à 67 m au-dessus de l'ellipsoïde (à affiner par point de contrôle). Le calage horizontal semble juste à l'œil
(l'Hôtel Académique est là où on l'attend), **à confirmer en superposition**.

Mesures (navigateur intégré de Claude, ordinateur, sélection pour une caméra fixe, cache vide pour la première vue) :

| Vue | sse | Tuiles | Téléchargé | Triangles | Textures (mémoire GPU, sans compression) | Images/s |
|---|---:|---:|---:|---:|---:|---:|
| Aérien, angle d'arrivée du campus, 806×734 | 16 | 19-20 | 2,8-2,9 Mo | 53-59 k | 7,6 Mpx ≈ 39 Mo | 60 |
| Aérien, même angle, plus fin | 6 | 30 | 5,4 Mo | 110 k | 11,8 Mpx ≈ 60 Mo | 59 |
| Rue, cour de l'Hôtel Académique (1,7 m) | 16 | 34 | 5,4 Mo | 128 k | 14,4 Mpx ≈ 73 Mo | 60 |
| Euratechnologies, aérien | 16 | 21 | 2,0 Mo | 36 k | 6,7 Mpx ≈ 34 Mo | 60 |
| Aérien, téléphone 375×812 (dpr 2) | 16 | 15 | 2,3 Mo | 47 k | 6,0 Mpx ≈ 31 Mo | 60 |

Premier chargement de la vue aérienne : 4 s (réseau de bureau) ; ensuite moins d'une seconde (cache).

**Limites de ces mesures** : un seul poste ; pas de ralentissement du processeur (l'outil de test ne permet pas
le « throttling » de DevTools) ; vue fixe, donc sans le coût du streaming en mouvement (chargements, décodage
JPEG, libération des tuiles quittées). Le dépassement de la mémoire GPU sur un vieux téléphone n'est pas mesuré.

## Rendu

- **Vue aérienne : excellent.** Toits, cours, arbres et façades sont immédiatement reconnaissables, bien plus
  que n'importe quel travail sur la scène stylisée.
- **Hauteur d'homme : mauvais.** Façades « fondues », textures étirées, arbres en blocs, véhicules en bosses :
  c'est la limite connue de la photogrammétrie aérienne. Un mode « jumeau réel » n'a de sens qu'en vue d'oiseau.
- Le mélange avec la scène stylisée est à proscrire, comme prévu : la coquille photogrammétrique englobe les arbres
  et le sol, les volumes extrudés passeraient au travers.

## Conclusion : étape B tenable, sous conditions

Le poids (2 à 6 Mo par vue) et les images/s mesurés sont compatibles avec un mode « jumeau réel » commutable,
**à condition de** :

1. le limiter à la **vue aérienne** (distance minimale et angle de caméra bridés dans ce mode) ;
2. le **désactiver par défaut sur téléphone** et le proposer seulement en qualité haute ;
3. ne rien charger avant que le visiteur l'active (rien au démarrage : le budget de +30 % est intact) ;
4. écrire un **chargeur maison** (≈ 250 lignes à partir de la page d'essai : sélection par erreur d'écran à chaque
   mouvement, file de téléchargement, libération des tuiles quittées avec un plafond de mémoire GPU, repli si le
   serveur ne répond pas). Alternative : `3d-tiles-renderer` (NASA-AMMOS, Apache 2.0), plus complet mais à vendoriser
   avec ses dépendances ; le format MEL étant simple, le chargeur maison suffit ;
5. accepter la **dépendance à un serveur tiers** (MEL, sans engagement de disponibilité) : prévoir un message clair
   et le retour automatique à la scène stylisée si les tuiles n'arrivent pas.

À ajouter à `credits.html` le jour où le mode est livré : « Maquette 3D 2020 © Métropole Européenne de Lille,
Licence Ouverte 2.0 ». Rien n'est ajouté tant que le site public ne l'utilise pas.

## Étape C : ressources trouvées pour la phase 2 et la vérification

Même producteur, même licence, service WMS `https://mel-geoserver.lillemetropole.fr/geoserver/Raster/wms`
(une image de 1000 px sur 200 m autour du campus a été téléchargée sans problème) :

| Couche WMS | Jeu data.gouv.fr | Licence | Intérêt |
|---|---|---|---|
| `2020_ortho_mel_5cm` | Orthophotographie - MEL - 2020 | Licence Ouverte 2.0 | même date que la maquette, 5 cm/px |
| `2016_trueorthomel_7cm` | Orthophotographie sans dévers - MEL - 2016 | Licence Ouverte 2.0 | **vraie orthophoto** : les toits ne « penchent » pas, idéal pour les plaquer sur les volumes (phase 2), mais certains bâtiments ont changé depuis |
| `2025_ortho_mel_5cm` | Orthophotographie - MEL - 2025 | Licence Ouverte 2.0 | la plus récente, prise en hiver (arbres sans feuilles) |
| `DIG - LIDAR - MNHR - 2020` | MNHR issu du LiDAR, 2020 | Licence Ouverte 2.0 | hauteur de chaque point au-dessus du sol : meilleure référence que le maillage pour vérifier les hauteurs des bâtiments |

À ne pas utiliser : l'ortho MEL 2011 (licence non précisée), le nuage de points LiDAR et le MNT 2020 (licence non
précisée sur data.gouv.fr).

**Recommandation pour la phase 2** : plaquer l'orthophoto **sans dévers 2016** sur les toits, avec un repli
sur l'ortho 2020 là où un bâtiment a changé ; elle supprime le décalage des toits hauts qui était le principal
risque de la phase 2 avec la BD ORTHO de l'IGN.
