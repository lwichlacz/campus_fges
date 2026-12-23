# Passation : faire vivre le campus 3D sans son auteur

Ce guide est pour l'équipe qui reprend le campus. La première partie ne demande aucune connaissance technique.

## 1. Au quotidien : tout se passe dans WordPress

Dans l'administration de fges.fr, menu **Campus 3D → Contenus**.

1. Choisir une rubrique, modifier le texte.
2. **Aperçu** : le campus s'ouvre avec le brouillon. Les visiteurs ne le voient pas. Le lien marche 24 h, on peut
   l'envoyer à un collègue pour relecture.
3. **Publier** : la liste des changements s'affiche, on confirme. Les visiteurs ont la nouvelle version dans la minute
   (une page déjà ouverte la prend au prochain chargement).

**Une erreur a été publiée ?** *Contenus → Historique → Revenir à cette version*, puis **Publier**.

| Rubrique | Ce qu'on y change |
|---|---|
| Rendez-vous | Les JPO, soirées, salons : date, horaires, lien. Un rendez-vous passé disparaît tout seul |
| Formations | Nom, école, niveau, places, rythme, programme, débouchés, admission, lien. Ajouter ou masquer une formation |
| Lieux | Nom, texte, chiffres clés et liens des bâtiments et lieux du quartier |
| Mini-jeux | Titre, accroche, présentation, durée, image de la carte. Masquer un jeu |
| Journées types | Prénom, présentation, heures et textes de la visite guidée |
| Accueil | Titre, phrase d'introduction, anecdotes du chargement, lien du catalogue |

Les plaquettes PDF se choisissent dans l'onglet **Plaquettes**.

**Réafficher une formation masquée** : *Contenus → Formations*, la choisir (son nom est barré), cocher « Visible sur le
campus », puis **Publier**. Son mini-jeu et sa plaquette reviennent avec elle.

### Le calendrier à tenir

| Quand | Quoi |
|---|---|
| Dès que les dates sont connues | Rendez-vous : ajouter les prochaines JPO |
| Avant chaque JPO | Faire une demande de plaquette depuis un téléphone et vérifier qu'elle arrive au CRM |
| À chaque rentrée | Formations (places, programmes), plaquettes PDF, chiffres des anecdotes |
| Une fois par mois | Onglet **Demandes** : aucune demande ne doit rester en attente |

### Qui a accès à quoi

| Compte WordPress | Accès |
|---|---|
| Éditeur | Contenus, Plaquettes, Campus sur le site, Aide |
| Administrateur | Tout, avec les demandes des visiteurs, le CRM et les réglages |

## 2. Ce qui reste dans le code

Le décor 3D, la position des lieux, les couleurs, et l'intérieur des mini-jeux (exercices, dialogues, corrigés, validés
par les enseignants : `docs/validation-*.md`). Pour y toucher, il faut une personne à l'aise avec JavaScript et GitHub.
Point de départ : le [README](../README.md), puis `docs/mise-en-ligne.md`.

- Une erreur dans un exercice ? En attendant sa correction, masquer le jeu : *Contenus → Mini-jeux*, décocher
  « Visible sur le campus ».
- Un titre de jeu changé dans WordPress ne change pas le bandeau déjà collé sur la fiche de la formation : le corriger
  aussi dans la fiche.
- Les textes du code (`js/data.js`, `js/details.js`) sont les textes de départ. Ce qui a été publié dans WordPress
  passe toujours devant. Après une modification de ces fichiers ou de l'accueil : `python tools/wordpress/build.py`,
  `python tools/version.py`, puis envoi sur GitHub.

## 3. Avant le départ : ce qui dépend d'un compte personnel

À régler tant que l'auteur est là. Cocher au fur et à mesure.

- [ ] **L'adresse du campus.** Aujourd'hui `https://lwichlacz.github.io/campus_fges/`, liée à un compte GitHub personnel.
      Mettre d'abord en place `campus.fges.fr` (`docs/mise-en-ligne.md`, partie 2).
- [ ] **Le dépôt GitHub** `lwichlacz/campus_fges`. Créer une organisation au nom de la FGES avec au moins deux
      administrateurs, puis *Settings → Transfer ownership*. GitHub redirige les liens vers le dépôt, **mais pas ceux
      du site en github.io** : sans `campus.fges.fr`, tous les liens et QR codes diffusés cesseraient de marcher.
      Après le transfert : vérifier *Settings → Pages* (adresse et HTTPS) et faire pointer le `CNAME` du DNS vers
      la nouvelle organisation. Les anciens liens github.io doivent être testés ; s'ils ne répondent plus, garder sur
      l'ancien compte un petit dépôt `campus_fges` qui redirige, ou remplacer les QR codes.
- [ ] **Dans WordPress**, *Campus 3D → Réglages → Adresse du campus* : la nouvelle adresse (sinon l'aperçu ouvre l'ancienne).
- [ ] **Les statistiques** sont sur le compte GoatCounter `lucas-wichlacz.goatcounter.com`. Ajouter un collègue ou en
      créer un au nom de la FGES, puis changer l'adresse dans `index.html` et `liste.html`. Exporter l'historique avant.
- [ ] **L'e-mail d'alerte** (*Réglages*) : une adresse de service, pas celle d'une personne. C'est elle qui est prévenue
      si le CRM ne reçoit plus les demandes.
- [ ] **WordPress** : au moins deux administrateurs, et un compte Éditeur par personne qui modifie les contenus.
- [ ] **Le CRM** : savoir qui peut refaire la clé d'import si elle change.
- [ ] **Un essai en vrai** : un collègue change une date, regarde l'aperçu, publie, puis revient en arrière, sans aide.

## 4. En cas de panne

| Ce qu'on voit | Quoi faire |
|---|---|
| Les changements publiés n'apparaissent pas | Attendre une minute et recharger. Sinon, ouvrir `https://www.fges.fr/wp-json/campus-fges/v1/contenu` : du texte doit s'afficher. Si c'est une erreur, une extension de sécurité ou de cache bloque `/wp-json/campus-fges/v1` |
| L'aperçu dit « expiré » | Revenir dans WordPress et cliquer à nouveau sur **Aperçu** |
| « … a modifié les contenus pendant ce temps » | Deux personnes travaillaient en même temps. *Historique → Télécharger une copie*, recharger la page, reprendre ses changements |
| WordPress est en panne | Le campus continue de marcher, avec les derniers contenus reçus par l'appareil ou les textes de départ |
| Des demandes restent en attente | *Réglages → Envoyer un contact de test au CRM* : le message dit ce qui bloque |

Ne pas **supprimer** l'extension pour la mettre à jour : téléverser le nouveau zip et choisir « Remplacer ». Les
contenus de l'équipe sont gardés même après une suppression, mais pas les réglages ni le journal des demandes.
