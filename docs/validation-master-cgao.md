# Fiche de validation · Mini-jeu « Le comité de 10 h » (Master CGAO, ISEA)

**À relire par :** l'équipe pédagogique du Master Contrôle de Gestion et Audit Organisationnel (ISEA)
**Public :** candidats au master (bac+3). **Durée :** 9 minutes, avec une ouverture « à chaud » d'une minute.
**Rôle du joueur :** contrôleur·se de gestion en alternance, à côté de Karim Benali, le DAF.
**Où le trouver :** au bâtiment Michel Falise (épingle « Le comité de 10 h »), dans l'onglet Jeux et sur la fiche du master (bandeau).
**Fichier :** `js/games/comite.js`. L'entreprise (l'Atelier Delvaux, un fabricant de canapés), les personnes et les chiffres sont **fictifs**.

Merci de cocher, corriger ou commenter chaque point.

---

## 1. Le dossier

Le tableau de bord de l'Atelier Delvaux affiche deux résultats :
- la gamme **Classique** gagne 166 k€ ;
- la gamme **Sur-mesure** perd 66 k€.

La direction veut arrêter le Sur-mesure (douze tapissiers) au comité de 10 h. En réalité, une fois les charges indirectes réparties par activité et le carbone pris en compte, c'est l'inverse : le Classique perd 181 k€ et le Sur-mesure gagne 81 k€. Deux autres anomalies faussent les chiffres :
- **une requête SQL** joint sur la mauvaise clé, ce qui fait 1 247 retours au lieu de 412 ;
- **une prévision 2027** a été entraînée sur la période du boom des confinements : 9 470 canapés au lieu de 3 855.

## 2. Les étapes

| # | Étape | Geste du joueur | Piège | Cours révélés |
|---|---|---|---|---|
| A | Le tableau de bord (ouverture à chaud, 45 s avant le bouton rouge) | Tirer la barre du Sur-mesure, voir la tour des coûts, puis toucher le bloc suspect : les charges indirectes. | Accuser la matière ou la main-d'œuvre directe | M1 Contrôle de gestion · Comptabilité de gestion |
| B | La requête | Faire glisser les deux tables sur le rail jusqu'à la bonne clé de jointure (`commande_id`), puis lancer la requête : 412 retours. | Les autres clés multiplient les lignes | M1 · M2 SQL · Power BI · Data management |
| C | Les coûts ABC | Câbler chaque pool de charges (stockage, SAV, lancements, conception, carbone) sur son inducteur. Les jauges des deux gammes bougent en direct. | Les mauvais inducteurs (par exemple le SAV au volume) | M1 Méthode ABC · M2 Contrôle de gestion environnemental |
| D | Les habilitations | Au tableau blanc, déplacer les aimants : le robot RPA crée, saisit, valide et paie les factures d'un faux fournisseur (48 600 €). Aucune colonne ne doit porter deux aimants, et la saisie reste au robot. | Laisser deux rôles incompatibles à la même personne | M1 SAP · M2 Contrôle interne · RPA et IA |
| E | La prévision | Faire glisser la fenêtre d'entraînement de 5 ans sur la courbe 2017-2026 ; seule 2022-2026 exclut le boom de 2020-21. | Une fenêtre qui tombe juste « par hasard » est refusée | M2 RPA et IA appliquée |
| F | Le comité de 10 h | Sur la console, régler le prix du Classique (0 à +10 %) et les interrupteurs « arrêt du Sur-mesure » et « bail du second entrepôt », puis présenter. Quatre voyants : PDG (prix ≤ +5 %), CSE (pas d'arrêt), actionnaire (marge d'EBIT ≥ 5 %, objection en anglais), RSE (≤ 1 500 t de CO₂). | Arrêter le Sur-mesure ; dépasser +5 % ; garder l'entrepôt | M1 · M2 Simulation budgétaire · Management du changement · Financial communication |

Il n'y a pas de chrono punitif, sauf le compte à rebours de l'ouverture. Les guides animés montrent le geste à faire, jamais la réponse.

## 3. Points à vérifier

- [ ] **ABC** : les inducteurs choisis (m³ stockés, retours, lancements, heures de bureau d'études, tonnes de CO₂) sont-ils ceux que vous enseigneriez ?
- [ ] **Carbone** : intégrer un prix interne du carbone dans le coût de revient est-il un bon exemple de contrôle de gestion environnemental ?
- [ ] **Séparation des tâches** : la règle du tableau blanc (créer, valider, payer : trois personnes différentes ; le robot ne garde que la saisie) est-elle juste ?
- [ ] **Prévision** : la régression linéaire sur une fenêtre glissante est-elle une image acceptable du réentraînement d'un modèle ?
- [ ] **Comité** : les quatre contraintes et le plan voté (+2 à +5 % sur le Classique, résiliation du second entrepôt, Sur-mesure maintenu) vous semblent-ils réalistes ?
- [ ] **Taux d'emploi à confirmer** : la fiche du site annonce « 100 % en emploi » pour le CGAO, mais une source antérieure donnait 93 %. Le jeu n'affiche aucun pourcentage tant que le chiffre n'est pas confirmé.
- [ ] **Partenariats à confirmer** : la carte « Après le master » cite l'alternance sur deux ans et le partenariat avec la DFCG. Faut-il mentionner la convention avec l'UPHF ?
- [ ] Les intitulés de cours correspondent-ils à la maquette ?

## 4. Mention

La mention dépend du nombre d'erreurs : Très bien jusqu'à 3, Bien jusqu'à 7, Assez bien jusqu'à 11, De justesse au-delà.

## 5. Questions ouvertes

1. Faut-il une étape sur l'écart budget / réalisé (analyse des écarts sur coûts) ?
2. Le personnage de l'actionnaire néerlandais, qui parle anglais, vous convient-il ?
3. Le niveau est-il le bon pour des candidats bac+3 ?

**Validé par :** ____________________ **Date :** __________ **Remarques :**
