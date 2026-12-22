# Campus FGES

Un campus 3D « cozy » pour découvrir les formations de la FGES (Université Catholique de Lille) en jouant :
le vrai quartier Vauban reconstruit d'après OpenStreetMap, l'Hôtel Académique, sa chapelle, le bâtiment
Michel Falise et son atrium, le Rizomm, la BU, All, Wenov à Euratechnologies… et des mini-jeux.

Aucun asset externe : tout est construit en code avec [Three.js](https://threejs.org/) (formes primitives,
textures dessinées sur canvas, musique lofi générée en direct).

## Lancer en local

```bash
python3 tools/serve.py
```

Puis ouvrir http://localhost:8765. Le serveur désactive le cache pour toujours tester la dernière version.

| Adresse | Usage |
|---|---|
| `index.html` | Le campus en 3D |
| `index.html?borne` | Mode stand (JPO, salons) : pas d'écran d'accueil, visite guidée en boucle, retour à la visite après 30 s sans interaction |
| `liste.html` | Version sans 3D, accessible (clavier, lecteurs d'écran), proposée depuis l'accueil et si le navigateur ne gère pas la 3D |
| `?debug` | Expose `window.campus` dans la console (caméra, lieux, intérieurs, qualité…) |
| `?heure=15` · `?heure=2026-06-21T09:00` | Fige l'horloge solaire (le soleil se place comme à cette heure-là au-dessus de Lille), pour les essais et les captures |
| `?perf` | Affiche un relevé (images/s, triangles, appels de dessin, qualité, résolution, processeur graphique) pour les essais sur téléphone |

La qualité graphique (haute, moyenne, basse) est choisie automatiquement selon l'appareil, puis abaissée si
l'image descend sous ~30 images/s. Elle se règle aussi à la main dans le menu Ambiance.
Sans interaction pendant 60 s, la visite guidée se lance seule (écran de veille).

## Structure

| Fichier | Rôle |
|---|---|
| `index.html` | Interface (accueil, barre de navigation, panneaux, visite guidée) et styles |
| `liste.html` | Version sans 3D (mêmes données) |
| `js/main.js` | Le quartier, les bâtiments faits main, la caméra, la navigation, la visite guidée |
| `js/city.js` | Construction du quartier à partir des données OpenStreetMap |
| `js/vauban.js` | Données de la carte, **générées** par `tools/build_map.py` (ne pas modifier à la main) |
| `js/vauban_far.js` | Le lointain (bâtiments en miniature, bois), **généré** par `tools/build_map.py`, chargé après le campus |
| `js/icons.js` | Icônes au trait du site (dessinées pour lui) : remplacent les emojis de l'interface au vol (`watchIcons`) et dans les étiquettes 3D (`drawIcon`). Un emoji absent de la table reste tel quel |
| `js/render.js` | Rendu : regroupement des objets, position du soleil à Lille, ciel physique, post-traitement, vent, eau, fenêtres, météo |
| `js/landmarks.js` | Plaques de rue, panneaux « M » vers les stations, lieux réels |
| `js/monuments.js` | Églises, cathédrale, beffroi et tours sur l'horizon |
| `js/data.js` | Formations, lieux, liens, ambiances, journées types « Vis ma vie d'étudiant » (`DAYS`, à faire valider avec `docs/validation-journees.md`) |
| `js/contenu.js` · `js/contenu-campus.js` | Contenus modifiés par l'équipe dans WordPress (**Campus 3D → Contenus**) : lus au chargement et posés par-dessus `data.js` et `details.js`. `?contenu=fichier.json` pour essayer en local |
| `js/details.js` | Fiches détaillées des formations (programme, débouchés, admission) |
| `js/atrium.js` · `js/chapelle.js` | Les intérieurs visitables |
| `js/games/comptoir.js` | Mini-jeu « Le Comptoir » (Licence Gestion) ; variante « caisse » avec `?caisse` |
| `js/games/jardin.js` | Mini-jeu « Mission Jardin Boulay » (Licence Sciences de la Vie, 3 parcours en L3) |
| `js/games/audit.js` | Mini-jeu « L'Enquête de l'auditeur » (Licence Comptabilité-Finance-Audit) |
| `js/games/robot.js` | Mini-jeu « Cellule robotique Wenov » (Licence Sciences pour l'Ingénieur) : bras 3D, programmation, vision |
| `js/games/boutique.js` | Mini-jeu « Courée, la boutique en 3D » (Master E-Business & Marketing Digital) : le site vu de l'intérieur, tunnel de commande, SEO, cookies, acquisition, CRM, Black Friday en direct |
| `js/games/cargo.js` | Mini-jeu « The Lone Star order » (Licence Internationale Économie & Gestion), en anglais : analyste export chez un fabricant lillois de vélos, une commande pour Austin payée par lettre de crédit ; entourer les écarts du crédit, planter les drapeaux CIF, vendre ses dollars à terme, placer le prix sur le rayon, pointer les documents et démasquer le « freight collect » |
| `js/games/marquelle.js` | Mini-jeu « Le dossier de la friche » (Licence AES-E) : chargé·e de mission en mairie, un dossier de subvention à monter (enquête par quotas à l'horloge, métré du devis, maquette budgétaire au stylo rouge, plan de financement sous plafonds, délibération) puis à défendre au conseil municipal |
| `js/games/rancon.js` | Mini-jeu « Lundi, 6 h 12 » (Master Cyber) : alternant·e en réponse à incident, un rançongiciel chez un transporteur ; arracher les câbles à la baie, copier le disque par bloqueur, remonter les journaux (fausse piste Nordinfo), loupe sur le mail piégé, tampons de l'annuaire, pare-feu tranché au geste, faille d'extranet corrigée, puis la cellule de crise de 9 h |
| `js/games/bureau.js` | Ossature 3D des jeux « bureau » des masters ISEA : décors, documents posés ou accrochés au mur, glisser sur un plan, zones, caméra qui vise |
| `js/games/signature.js` | Mini-jeu « La dernière signature » (Master CCA) : commissaire aux comptes junior chez des brasseurs à vendre ; toquer les fûts du chai, lasso sur l'écriture de clôture, molettes du seuil de signification, courrier des clients, vannes des cuves du groupe, gaz à frotter, cession de titres, puis la balance des risques et l'opinion signée |
| `js/games/comite.js` | Mini-jeu « Le comité de 10 h » (Master CGAO) : contrôleur·se de gestion chez un fabricant de canapés, tirer la barre du tableau de bord, corriger la jointure SQL, câbler la méthode ABC, aimants de séparation des tâches du robot, fenêtre de la prévision, puis la console devant le comité de direction |
| `js/games/stage3d.js` | Ossature 3D invisible des jeux des prépas : rendu, caméra qui évite le panneau et s'adapte au téléphone, étiquettes, toucher |
| `js/games/tp.js` | Mini-jeu « La salle de TP » (APES) : quatre cadenas, un dosage, un pendule, un microscope, une courbe |
| `js/games/clinique.js` | Mini-jeu « Le troupeau du Riez » (Prépa Véto & Agro) : un dossier de vétérinaire rural·e, ruban, centrifugeuse, coproscopie, tarière, doseur, ordonnance |
| `js/games/jourj.js` | Mini-jeu « Le jour J » (Prépa grandes écoles de commerce) : épreuves chronométrées, jury, tableau des admis |
| `js/games/moniac.js` | Mini-jeu « Faut-il monter les taux ? » (Prépa D2) : économiste en banque centrale, l'indice décomposé, la médiane d'une enquête en anglais, le calque des prix, la machine de Phillips, le Conseil |
| `js/games/studio.js` | Qualité de rendu commune aux mini-jeux : reflets d'un studio généré en code, fond de pièce, ombres douces, légère profondeur de champ sur ordinateur (rien ne change l'univers d'un jeu) |
| `js/games/palier.js` | Le « teasing » commun aux mini-jeux : chaque jeu s'ouvre à chaud sur une scène d'une minute, puis ce palier propose de continuer, de recevoir la plaquette ou de revenir au campus (compté dans l'entonnoir : `jeu-palier`, `jeu-suite`) |
| `docs/validation-*.md` | Fiches de validation des mini-jeux (contenus validés par les enseignants) |
| `docs/passation.md` | **Pour l'équipe** : modifier le campus sans code, comptes à transférer, pannes |
| `docs/mise-en-ligne.md` | **Mise en ligne** : GitHub Pages, branchement du formulaire sur le CRM |
| `tools/version.py` | **À lancer avant chaque push** : numérote les fichiers JS (`?v=…`) pour que les téléphones ne gardent pas d'anciennes versions en cache |
| `tools/wordpress/` | Extension WordPress : back-office des contenus, plaquettes, relais du formulaire. `python tools/wordpress/build.py` régénère `formations.json`, `contenu-base.json` et le zip |
| `js/audio.js` | Musique lofi, ambiances et effets sonores générés |
| `js/kit.js` | Outils 3D partagés (formes, fenêtres, étudiants) |
| `tools/build_map.py` | Régénère `js/vauban.js` depuis les extraits de `tools/osm/` (et le repère du jeu, `tools/osm/repere.json`) |
| `tools/build_ortho.py` | Photo aérienne de la MEL (sans dévers, 2016) rééchantillonnée sur la carte du jeu (`img/ortho/`, `js/ortho.js`). **Plus utilisée dans le rendu** : plaquée, elle salissait le dessin ; gardée pour en tirer des couleurs si besoin |
| `tools/build_mobilier.py` | Mobilier urbain réel d'OpenStreetMap (bancs, poubelles, conteneurs de tri, arceaux, lampadaires, feux, arrêts de bus, murs, clôtures, haies) passé dans le repère du jeu (`tools/osm/repere.json`) : `js/mobilier.js`. La requête Overpass est en tête du script (`overpass-api.de` peut refuser certains réseaux : un miroir public convient). Lu par `osmFurniture` (`js/city.js`), fusionné en trois maillages |
| `tools/captures_rendu.cjs` | Captures avant/après du rendu (mêmes vues, 9 h, 15 h et 19 h, ordinateur et téléphone) dans `docs/captures/rendu/` |
| `tools/mel3d/test.html` · `docs/notes_phase4.md` | Essai de la maquette 3D 2020 de la MEL (3D Tiles) et notes : poids, rendu, conditions d'un mode « jumeau réel » |
| `tools/mesure_rendu.cjs` | Mesure triangles et appels de dessin par qualité et point de vue (Chrome sans écran), vérifie les shaders |
| `js/traffic.js` | Circulation : voitures et cyclistes sur les rues carrossables, phares la nuit, nombre selon la qualité |
| `js/citadelle.js` | La Citadelle : profil des remparts, guérites, fossés, forêt, place d'armes, bâtiments nommés, Porte Dauphine, Champ de Mars (données `js/citadelle_osm.js`, **générées** par `tools/build_citadelle.py`) |
| `js/eura_extra.js` | Euratechnologies : jardin Le Blan-Lafont, quais et passerelles de la Deûle (données `js/eura_details.js`, **générées** par `tools/build_eura_details.py`) |
| `tools/calage.py` · `tools/film/calage.js` | Calage sur la photo IGN : vue de dessus du campus, photo recalée et superposition, pour repérer ce qui manque |
| `js/eura.js` | Quartier Euratechnologies en 3D (Wenov, le Blan-Lafont, la Deûle, le métro), chargé à la demande |
| `js/rame.js` | L'intérieur d'une rame VAL pendant le trajet (sièges, plans de ligne, passagers, tunnel et quais qui défilent) |
| `js/station.js` | Station souterraine de la ligne 2 (quai, portes palières, rame VAL) : arrivées et départs en 3D |
| `js/wenovin.js` | L'intérieur de Wenov : patio, salle de l'École du Numérique, Campus Cyber, coworking |
| `js/euramap.js` | Données du quartier Euratechnologies, **générées** par `tools/build_eura.py` depuis `tools/osm/osm_eura.json` |

## Formulaire plaquettes → CRM

Le formulaire (depuis le carnet ou une fiche formation) envoie les coordonnées à un **relais serveur**
(`POST api/lead`), qui les transmet au CRM (`/api/webhooks/wordpress-form`, une entrée par formation,
source « Campus FGES (jeu 3D) »). **La clé du CRM ne doit jamais se trouver dans le navigateur ni dans git.**

En local, `tools/serve.py` fait office de relais :

1. Copier `.env.example` en `.env` et y renseigner `CRM_IMPORT_TOKEN` (le `.env` est ignoré par git).
2. `CRM_LIVE=0` (par défaut) : **mode essai**, rien n'est envoyé, la demande s'affiche dans le terminal.
   `CRM_LIVE=1` : envoi réel au CRM.

Le relais vérifie l'e-mail et le consentement, ignore les robots (champ piège, envoi trop rapide) et limite
les envois (5 par 10 minutes par adresse IP). Le serveur local n'écoute que sur ce poste et ne sert jamais
les fichiers cachés (`.env`, `.git`) ni le dossier `tools/`.

En ligne, le relais est l'extension WordPress `tools/wordpress/campus-fges-relais.php` (adresse à renseigner
dans `LEAD_ENDPOINT`, `js/data.js`). Tant qu'elle n'est pas branchée, la version en ligne est en **mode démo** :
le formulaire ne transmet rien. Voir `docs/mise-en-ligne.md`.

Après l'envoi, le visiteur reçoit tout de suite ses plaquettes : le lien PDF de chaque formation
(table `PLAQUETTES` dans `js/data.js`, à compléter) ou, à défaut, le catalogue Calaméo de toutes les plaquettes.

**En production**, le même relais doit tourner côté serveur (par exemple une route du plugin WordPress) ;
l'adresse se règle sur la page d'intégration avec `window.CAMPUS_LEAD_API = "https://…/route"`.

## Mettre à jour la carte

Remplacer les extraits de `tools/osm/` (requêtes Overpass) puis :

```bash
python tools/build_map.py
```

## Crédits

Données cartographiques © les contributeurs d'[OpenStreetMap](https://www.openstreetmap.org/copyright), licence ODbL.
La mention doit rester affichée dans l'interface.

Suivi du chantier en cours et prochaines étapes : [docs/suivi-rendu-3d.md](docs/suivi-rendu-3d.md).
