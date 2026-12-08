# Fiche de validation · Mini-jeu « Lundi, 6 h 12 » (Master Cyber, École du Numérique)

**À relire par :** l'équipe pédagogique du Master Cyber (Wenov, Campus Cyber Hauts-de-France)
**Public :** candidats au master (bac+3). **Durée :** 9 minutes, avec une ouverture « à chaud » d'une minute.
**Rôle du joueur :** alternant·e en réponse à incident chez Vigie Nord, un prestataire fictif installé au Campus Cyber.
**Où le trouver :** dans Wenov (épingle « Lundi, 6 h 12 »), dans l'onglet Jeux et sur la fiche du master (bandeau).
**Fichier :** `js/games/rancon.js`. L'entreprise, les personnes, les domaines, les adresses IP et les chiffres sont **fictifs**.

Merci de cocher, corriger ou commenter chaque point.

---

## 1. Le dossier

Lundi, 6 h 12. Un rançongiciel chiffre les postes de Transports Verlinde, un transporteur fictif de Tourcoing (80 camions). Le patron veut payer 180 000 €. À 9 h, la cellule de crise attend quatre réponses : par où ils sont entrés, ce qu'ils ont pris, faut-il payer, et que dit-on à la CNIL ?

Le scénario de l'attaque :
- vendredi 16 h 47, un faux mail DHL piège Sandrine, la nouvelle comptable, ciblée grâce au post LinkedIn de son arrivée ;
- lundi 3 h 04, connexion au VPN sans double authentification ;
- 3 h 19, création d'un compte administrateur `svc_backup2` ;
- 3 h 51, 4 812 fiches clients aspirées par l'extranet, une faille IDOR ;
- 5 h 58, l'antivirus est coupé ;
- 6 h 12, le chiffrement commence.

**Fausse piste :** Nordinfo, le prestataire informatique, s'est connecté au serveur dimanche à 23 h 12, depuis son adresse habituelle. Sa session s'est terminée à 23 h 40, trois heures avant l'intrusion.

- [ ] Le scénario est-il réaliste et représentatif d'un incident traité en alternance ?

## 2. Les étapes

| # | Étape | Geste du joueur | Piège | Cours révélés |
|---|---|---|---|---|
| 0 | La baie (ouverture à chaud, une minute) | Arracher au doigt, à la baie de brassage, les câbles des postes dont le voyant clignote orange, avant que le serveur de facturation ne soit atteint. Les écrans du plateau passent au rouge un par un. | Débrancher un poste sain | M1 Réseaux · M2 Réponse aux incidents |
| 1 | Le disque | Glisser le disque du poste zéro sur le bloqueur d'écriture, maintenir pour la copie, puis superposer les deux empreintes SHA-256. | Brancher le disque directement au portable : l'empreinte change (−10 min) | M2 Forensic · M1 Cryptographie |
| 2 | Les journaux | Remonter le ruban de ligne en ligne, en suivant un compte ou une adresse IP commune, du chiffrement jusqu'au mail piégé. | Nordinfo (fausse piste), `svc_backup` | M2 Forensic |
| 3 | Le mail | Promener la loupe sur le mail et sur le post public : vrai expéditeur, vrai lien, ce que l'attaquant savait de Sandrine. | — | OSINT · ingénierie sociale |
| 4 | Les comptes | Tamponner l'annuaire : désactiver, ou imposer double authentification et nouveau mot de passe. | Couper le chef d'exploitation ou le compte de sauvegarde, qui sert à la restauration | M2 Gestion des identités |
| 5 | Le pare-feu | Faire exploser l'échantillon dans le bac à sable, relever la balise toutes les 30 s, puis trancher d'un trait les seuls flux de l'attaquant. | Couper le planning des camions, les mises à jour ou la banque | M2 Analyse de malware · pare-feu (CSNA) |
| 6 | Le code | Changer le numéro client dans l'adresse de l'extranet (IDOR), poser la ligne de contrôle d'accès dans le bon emplacement, puis rejouer l'attaque pour obtenir un 403. | Emplacement A (dans `login`) ou C (après le `return`) | M1 Sécurité web · DevSecOps |
| 7 | La cellule de crise (9 h, en visio) | À chaque objection, poser sur l'écran la pièce du dossier qui répond : Nordinfo → chronologie ; sanctionner Sandrine → hameçonnage ; l'assureur → copie scellée ; payer → sauvegarde ; la CNIL → fuite. | Mauvaise pièce ; réponse trop lente (sablier de 25 s) | Droit (RGPD, 72 h) · Éthique |

L'horloge, de 6 h 12 à 9 h, sert de budget de temps : une erreur coûte 10 minutes. Il n'y a pas de chrono punitif.

## 3. Points à vérifier

- [ ] **Baie** : isoler en débranchant le câble réseau est-il le bon premier geste ? Faut-il plutôt couper au niveau du switch, ou laisser les machines allumées pour la mémoire vive ?
- [ ] **Disque** : bloqueur d'écriture, copie bit à bit et SHA-256 : la méthode et le vocabulaire sont-ils justes ?
- [ ] **Comptes** : la règle choisie (couper `svc_backup2` et `admin`, imposer MFA et nouveau mot de passe à `s.lefebvre`, garder `j.dumont` et `svc_backup`) est-elle celle que vous enseignez ? Couper Nordinfo est toléré, sans pénalité.
- [ ] **Pare-feu** : couper la balise C2 et l'adresse VPN entrante suffit-il pour le scénario ?
- [ ] **Code** : la correction de l'IDOR en Spring (`if (client != s.client()) throw new Interdit(403);`) est-elle assez parlante pour des candidats ?
- [ ] **Cellule** : notifier la CNIL dans les 72 heures, ne pas payer la rançon, ne pas sanctionner la personne piégée : les messages sont-ils ceux du master ?
- [ ] Les intitulés de cours correspondent-ils à la maquette (M1 : réseaux, cryptographie, sécurité web, Java EE / Spring Boot ; M2 : forensic, réponse aux incidents et Cyber-Range, malware, identités, Stormshield CSNA, droit et éthique) ?

## 4. Mention

Score sur 100 : chaque étape rapporte des points (le premier essai compte), la cellule de crise vaut 15 points.

| Mention | Condition |
|---|---|
| Très bien | 85 et plus |
| Bien | 65 et plus |
| Assez bien | 45 et plus |
| De justesse | En dessous |

Verdict : « Verlinde ne paiera pas » si la cellule de crise obtient au moins 9 points sur 15, sinon « Le patron hésite encore ».

## 5. Questions ouvertes

1. Souhaitez-vous un autre type d'attaque, par exemple une compromission de messagerie (fraude au président) ?
2. Faut-il une étape « communication de crise » (rédiger le message aux clients) ?
3. Le niveau est-il le bon pour des candidats bac+3 ?

**Validé par :** ____________________ **Date :** __________ **Remarques :**
