/* Données du campus : formations (récap fges.fr, 29 oct. 2026), lieux et ambiances.
   C'est le contenu de départ : l'équipe le modifie dans WordPress (Campus 3D → Contenus), et js/contenu.js pose ses
   changements par-dessus. Un texte changé là-bas l'emporte sur celui d'ici.
   Après une modification ici : python tools/wordpress/build.py.
   niveau : prep | L | LP | M | DU   ·   lieu : falise | wenov | ha */

const U = "https://www.fges.fr/formations/";
export const FORMATIONS = [
	["apes","APES · Année préparatoire aux études scientifiques","FGES","prep","falise",24,"1 an · formation initiale","Une année pour prendre pied en sciences avant la licence, en petit effectif avec un suivi personnalisé.","apes-annee-de-preparation-aux-etudes-scientifiques/"],
	["sv","Licence Sciences de la Vie","FGES","L","falise",100,"L1-L3 · 1 stage par an","Biologie, écologie, génétique… et une sortie terrain à Ambleteuse.","licence-science-de-la-vie/"],
	["veto","Prépa concours B Véto et Agro","FGES","L","falise",0,"Parcours de la Licence Sciences de la Vie","Préparer les concours des écoles vétérinaires et d'agronomie, en même temps que la licence.","licence-science-de-la-vie/"],
	["mh","Licence Management & Humanités","FGES","L","falise",40,"L1-L3 · 1 stage par an","La gestion et la philosophie dans le même cursus.","humanites-management/"],
	["gestion","Licence Gestion","FGES","L","falise",180,"L1-L3 · 1 stage par an","Marketing, finance, RH : apprendre à piloter une entreprise.","licence-de-gestion/"],
	["ecofi","Licence Économie-Finance","FGES","L","falise",200,"L1-L3 · 1 stage par an","Des marchés financiers à l'économétrie, avec des maths solides.","licence-economie-finance/"],
	["cupge","Prépa Grandes Écoles de Commerce","FGES","L","falise",220,"Prépa + licence","Une licence et une prépa pour viser HEC, ESCP ou l'EDHEC.","prepa-grandes-ecoles-de-commerce/"],
	["d2","Prépa D2 Économie-Gestion","FGES","L","falise",40,"Rentrée 2027 · avec Marcq Institution","Une licence et une prépa pour viser l'ENS Paris-Saclay et les magistères, 50 % en anglais.","prepa-d2/"],
	["lieg","Licence Internationale Économie & Gestion","FGES","L","falise",180,"L1-L3 · 100 % en anglais","Une L3 dans l'une des 200 universités partenaires.","licence-internationale-deconomie-et-de-gestion/"],
	["aese","Licence Administration Économique, Sociale et Environnementale","FGES","L","falise",60,"L1-L3 · avec l'ESSLIL","Économie, gestion et transitions : vers la RSE, l'ESS ou les concours de la fonction publique.","licence-administration-economique-sociale-environnementale/"],
	["cfa","Licence Comptabilité-Finance-Audit","ISEA","L","falise",50,"L1-L3 · L3 en alternance","Les chiffres de l'entreprise, avec 83 % d'intervenants du métier.","licence-comptabilite-finance-audit/"],
	["lpabf","Licence Pro Assurance-Banque-Finance","FGES","LP","falise",40,"1 an · alternance","Une L3 pro en alternance pour devenir conseiller bancaire.","licence-professionnelle-assurance-banque-finance/"],
	["info","Licence Informatique","EDN","L","wenov",50,"L1-L3 · L3 en alternance possible","Data, cyber ou réalité virtuelle, et un Projet Gaming dès la L1.","licence-sciences-du-numerique/"],
	["spi","Licence Sciences pour l'Ingénieur","EDN","L","wenov",30,"Nouveau 2026 · L1-L3","Robots, objets connectés et systèmes embarqués.","licence-informatique-industrielle-objets-connectes-et-robotique/"],
	["ecoop","Master Écologie Opérationnelle","FGES","M","falise",25,"M1 initial · M2 alternance possible","Devenir écologue de terrain : 190 h de cours dehors.","master-ecologie-operationnelle/"],
	["mdd","Master Management du Développement Durable","FGES","M","falise",30,"M1 stage · M2 alternance","Responsable RSE, chargé de mission climat, consultant.","master-management-du-developpement-durable/"],
	["im","Master International Management","FGES","M","falise",30,"100 % en anglais · M2 alternance","Le management à l'international, avec des doubles diplômes.","master-international-management/"],
	["mrc","Master Marketing & Responsible Cocreation","FGES","M","falise",25,"100 % en anglais · M2 alternance","Un marketing éthique, construit avec les clients.","master-marketing-and-responsible-cocreation/"],
	["cca","Master Comptabilité, Contrôle et Audit","ISEA","M","falise",30,"Alternance 2 ans","La voie vers l'expertise comptable. 93 % en emploi à 6 mois.","master-comptabilite-controle-audit/"],
	["dgp","Master Droit & Gestion du Patrimoine","ISEA","M","falise",30,"Alternance 2 ans","Conseiller en gestion de patrimoine, banquier privé.","master-droit-gestion-du-patrimoine/"],
	["cgao","Master Contrôle de Gestion & Audit Organisationnel","ISEA","M","falise",30,"Alternance 2 ans","Contrôle de gestion, SAP et Power BI. 100 % en emploi.","master-controle-de-gestion-et-audit-organisationnel/"],
	["mre","Master Management des Risques de l'Entreprise","FGES","M","falise",60,"Nouveau 2026 · alternance ou initial","Risk manager, analyste crédit, contrôleur interne.","master-management-des-risques-de-lentreprise/"],
	["me","Master Management des Entreprises","FGES","M","wenov",30,"Alternance 2 ans","Piloter une business unit et conduire le changement.","master-management-des-entreprises/"],
	["frd","Master Finance Responsable & Durable","FGES","M","wenov",25,"M1 stage · M2 alternance","Finance de marché et ESG, avec une préparation au CFA.","master-finance-responsable-durable/"],
	["mbif","Master Management des Banques et Institutions Financières","FGES","M","wenov",30,"Alternance 2 ans","Chargé d'affaires, conseiller patrimonial, directeur d'agence.","master-management-des-banques-et-institutions-financieres/"],
	["iasi","Master Informatique Appliquée et Systèmes Intelligents","EDN","M","wenov",30,"Nouveau 2026 · alternance 2 ans","Full stack, cloud et IA : l'ingénieur logiciel complet.","master-informatique-appliquee-et-systemes-intelligents/"],
	["dia","Master Data & Intelligence Artificielle","EDN","M","wenov",30,"Alternance 2 ans","Machine learning, deep learning et IA agentique.","master-data-intelligence-artificielle/"],
	["cyber","Master Cyber","EDN","M","wenov",30,"Alternance 2 ans","Pentest, forensic et développement sécurisé.","master-cyber/"],
	["jn","Master Jumeaux Numériques","EDN","M","wenov",20,"Alternance 2 ans","Simulation, 3D et IoT, avec la Gendarmerie nationale.","master-jumeaux-numeriques/"],
	["dmb","Master Data Management in Biosciences","EDN","M","wenov",20,"100 % en anglais · alternance","La data science au service de la santé.","master-data-management-in-biosciences/"],
	["ebmd","Master E-Business & Marketing Digital","EDN","M","wenov",25,"Alternance 2 ans","UX, SEO, e-commerce et croissance.","master-e-business-et-marketing-digital/"],
	["mtn","Master Management & Transformation Numérique","EDN","M","wenov",20,"Alternance 2 ans","Conduire la transformation digitale des entreprises.","master-management-transformation-numerique/"],
	["duia","DU IA au service des entreprises","EDN","DU","wenov",0,"10 vendredis · 2 490 €","De l'histoire de l'IA à l'IA générative.","du-lia-au-service-des-entreprises/"],
	["duric","DU Renseignement & Investigation Cyber","EDN","DU","wenov",0,"102 h · 3 950 €","Avec le Campus Cyber.","du-renseignement-investigation-cyber/"],
	["ducse","DU Cybersécurité en Entreprise","EDN","DU","wenov",0,"12 journées · 3 200 €","Gouvernance, risques, conformité, sans profil technique.","du-cybersecurite-en-entreprise-gouvernance-risques-et-conformite/"],
	["ducc","DU Cybercriminalité","EDN","DU","wenov",0,"170 h hybride · 3 900 €","Pour officiers et juristes : investigation et informatique légale.","du-cybercriminalite/"],
	["duiacg","DU IA & Numérique au service du Contrôle de Gestion","ISEA","DU","falise",0,"125 h · 2 490 €","Le contrôle de gestion augmenté par l'IA.","du-ia-et-numerique-au-service-du-controle-de-gestion/"],
	["dusp","DU Stratégies patrimoniales","ISEA","DU","falise",0,"125,5 h · 4 900 € HT","Pour experts-comptables, avocats et notaires.","du-strategies-patrimoniales/"],
	["duhm","Parcours Humanités & Management","FGES","DU","ha",0,"Sur mesure · sur devis","Conférences et ateliers d'éthique pour les équipes.","du-humanite-management/"]
].map(a => ({ id:a[0], name:a[1], school:a[2], level:a[3], place:a[4], seats:a[5], rhythm:a[6], pitch:a[7], url:U + a[8] }));

/* Formations masquées sur le campus, avec leur mini-jeu et leur plaquette : js/contenu.js les retire au chargement.
   Pour en réafficher une : enlever son identifiant d'ici, ou la rendre visible dans WordPress (Campus 3D → Contenus). */
export const MASQUEES = ["d2", "veto", "aese"];

/* Plaquettes : id de formation → lien direct vers le PDF (plaquettes de nov. 2026, toutes vérifiées le 27/11/2026).
   Tant qu'une formation n'a pas son lien (les DU), le visiteur reçoit le catalogue Calaméo de toutes les plaquettes. */
const P = "https://www.fges.fr/wp-content/uploads/2026/11/Plaquette-";
export const PLAQUETTES = Object.fromEntries(Object.entries({
	// FGES
	ecofi:"Eco-Fi", gestion:"Licence-Gestion", cupge:"Prepa-Grandes-Ecoles-Commerce", d2:"Prepa-D2", veto:"Prepa-Agro-Veto",
	sv:"Licence-SV", mh:"Licence-MH", apes:"APES", aese:"Licence-AESe", lpabf:"LP-Assurance-Banque-Finance", lieg:"IEG",
	frd:"Master-FRD", im:"Master-IM", mbif:"Master-MBIF", me:"Master-ME", mrc:"Master-MRC", mre:"Master-MRE", ecoop:"Master-EO", mdd:"Master-MDD",
	// ISEA
	cfa:"Licence-CFA", cca:"Master-CCA", cgao:"Master-CGAO", dgp:"Master-DGP",
	// École du Numérique
	info:"Licence-Informatique", spi:"Licence-Sc-pour-lingenieur", cyber:"Master-Cyber", dia:"Master-Data-IA", dmb:"Master-DMB",
	ebmd:"Master-Ebusiness-Market.Digit_", jn:"Master-JN", mtn:"Master-MTN", iasi:"Master-IASI"
}).map(([id, f]) => [id, P + f + ".pdf"]));
export let CATALOGUE_PLAQUETTES = "https://www.calameo.com/accounts/7206845";
export const reglerCatalogue = u => { if(u) CATALOGUE_PLAQUETTES = u; };
/* Relais du formulaire en production (plugin WordPress fourni dans tools/wordpress/).
   Vide : le site utilise le relais local (tools/serve.py), ou le mode démo une fois en ligne. */
export const LEAD_ENDPOINT = "https://www.fges.fr/wp-json/campus-fges/v1/lead";

/* Écran d'accueil : écrit aussi dans index.html, pour s'afficher tout de suite. */
export const ACCUEIL = {
	titre:"Joue ta future formation",
	texte:"Explore le vrai quartier Vauban en 3D et teste nos formations en mini-jeux, avec de vrais exercices."
};

/* Rendez-vous sur le campus : le prochain à venir s'affiche dans le mot d'accueil. À tenir à jour (fges.fr, univ-catholille.fr). */
export const RENDEZ_VOUS = [
	{ date:"2026-11-28", label:"journée portes ouvertes", hours:"de 9 h 30 à 16 h 30", url:"https://www.univ-catholille.fr/construire-son-projet/journees-portes-ouvertes/" },
	{ date:"2027-01-30", label:"journée portes ouvertes", hours:"de 9 h 30 à 17 h", url:"https://www.univ-catholille.fr/construire-son-projet/journees-portes-ouvertes/" }
];

/* Mini-jeux disponibles : id de formation → id du jeu */
export const GAMES = { gestion: "comptoir", sv: "jardin", cfa: "audit", spi: "robot", dmb: "biodata", info: "gaming", dgp: "patrimoine", mbif: "affaires", ebmd: "telephone", mh: "crise", lpabf: "guichet", ecofi: "ruee", lieg: "cargo", aese: "marquelle", apes: "tp", veto: "clinique", cupge: "jourj", d2: "moniac", cyber: "rancon", cca: "signature", cgao: "comite" };
/* Catalogue des mini-jeux : où ils se trouvent sur le campus, et comment les présenter.
   hook : l'accroche de la carte (une ou deux phrases courtes) ; pitch : la présentation complète (liste.html).
   L'image de la carte est img/jeu-<clé>.jpg, en 720 × 405. */
export const GAME_INFO = {
	clinique:{ fid:"veto", title:"Le troupeau du Riez", icon:"🐄", where:"falise", whereLabel:"Bâtiment Michel Falise", dur:"7 min, essai en une minute",
		hook:"Des génisses maigrissent sans raison. Examine-les et trouve le vrai coupable.",
		pitch:"Les génisses d'une ferme flamande maigrissent, et l'éleveur accuse l'aliment. Vétérinaire rural·e, passe le ruban et le thermomètre, compare les deux prés, centrifuge le sang, traque les œufs du parasite au microscope, carotte le sol du marais… puis règle le doseur et signe l'ordonnance." },
	jourj:{ fid:"cupge", title:"La note de 8 h", icon:"📝", where:"falise", whereLabel:"Bâtiment Michel Falise", dur:"7 min, essai en une minute",
		hook:"Il est 21 h 47 : une marque perd ses clients et attend ta recommandation pour 8 h.",
		pitch:"21 h 47 : Pavé, marque lilloise de baskets, perd ses clients, et sa PDG veut une recommandation pour 8 h. Surligne les avis, démasque le chiffre qui ment, écarte le sondage biaisé, lis le rapport anglais, bâtis ton plan… puis défends ta note devant la direction, preuve en main." },
	moniac:{ fid:"d2", title:"Faut-il monter les taux ?", icon:"📉", where:"falise", whereLabel:"Bâtiment Michel Falise", dur:"7 min, essai en une minute",
		hook:"L'inflation bondit à 4,2 % et le Conseil vote jeudi. À toi de le convaincre.",
		pitch:"Économiste dans une banque centrale : l'inflation bondit à 4,2 %, et le Conseil vote jeudi, 9 h. Arrache du graphique ce qui est volatil, trouve la médiane d'une enquête en anglais, pose le calque des prix sur les salaires, fais tourner la machine de Phillips… puis défends ta recommandation devant le Conseil, pièce en main." },
	tp:{ fid:"apes", title:"L'eau des Tilleuls", icon:"🧪", where:"falise", whereLabel:"Bâtiment Michel Falise", dur:"7 min, essai en une minute",
		hook:"Douze élèves malades, une cantine, un robinet : l'eau est-elle en cause ?",
		pitch:"Douze élèves malades, une cantine, un robinet : l'eau de l'école est-elle en cause ? Prélève au bon moment, dose le chlore goutte à goutte, étalonne le spectrophotomètre, compte les bactéries, mesure-les au microscope… puis signe le bulletin d'analyse. Un essai rate ? On barre, on comprend, on refait : c'est l'APES." },
	cargo:{ fid:"lieg", title:"The Lone Star order", icon:"🚢", where:"falise", whereLabel:"Bâtiment Michel Falise", dur:"7 min, essai en une minute",
		hook:"Cinq jours pour être payé de ta première commande américaine. Jeu en anglais.",
		pitch:"En anglais, comme la licence : analyste export chez un fabricant lillois de vélos électriques, tu as cinq jours pour être payé de ta première commande américaine. Entoure les pièges de la lettre de crédit, plante les drapeaux du risque et des frais sur la route, vends tes dollars au bon moment, place ton prix sur le rayon d'Austin… puis démasque le document qui bloquerait 282 000 $." },
	marquelle:{ fid:"aese", title:"Le dossier de la friche", icon:"🏭", where:"falise", whereLabel:"Bâtiment Michel Falise", dur:"7 min, essai en une minute",
		hook:"Une usine fermée, une subvention à décrocher : monte le dossier et défends-le.",
		pitch:"Chargé·e de mission à la mairie de Marquelle : le dossier de subvention de la friche part vendredi. Interroge les habitants à la bonne heure, mesure la cour pour démasquer le devis gonflé, barre au stylo rouge ce qui viole la règle d'or, tire chaque aide jusqu'à son plafond… puis défends le dossier devant le conseil municipal, élu par élu." },
	ruee:{ fid:"ecofi", title:"La Ruée", icon:"📈", where:"falise", whereLabel:"Bâtiment Michel Falise", dur:"7 min, essai en une minute",
		hook:"Le fonds a perdu 3,2 % dans la journée. Tu as jusqu'à 18 h pour dire pourquoi.",
		pitch:"Le comité de 18 h : le fonds a perdu 3,2 % dans la journée, et on te demande pourquoi. Mesure les chutes sur la courbe, calcule poids × variation, ajuste la régression, retrouve le ticket d'ordre, puis défends ton dossier devant le comité, preuve et chiffre à l'appui." },
	guichet:{ fid:"lpabf", title:"Le guichet du samedi", icon:"🏦", where:"falise", whereLabel:"Bâtiment Michel Falise", dur:"7 min, essai en une minute",
		hook:"Cinq clients ce matin, et l'un d'eux blanchit de l'argent. Lequel ?",
		pitch:"Samedi, 9 h : la conformité prévient que des fonds suspects transitent par ton agence. Sers bien tes cinq clients (crédit, héritage, Erasmus, dégât des eaux, plombier qui se lance), vérifie leurs pièces et épingle les indices. À midi, qui signales-tu à Tracfin ?" },
	crise:{ fid:"mh", title:"La cellule de crise", icon:"🔥", where:"ha", whereLabel:"Salle du conseil · Hôtel Académique", dur:"8 min, essai en une minute",
		hook:"Un bad buzz frappe une chocolaterie. Démêle le vrai du faux, puis réponds.",
		pitch:"Un bad buzz frappe une chocolaterie roubaisienne, et tout se joue dans le groupe « Cellule de crise » de ton téléphone. Vérifie chaque message avant de l'épingler, chiffre le plan de rappel sous le regard de Kant, Mill, Aristote et Weber, corrige le message de la directrice à son équipe, puis dose ton communiqué en lisant les commentaires en direct." },
	comptoir:{ fid:"gestion", title:"Le Comptoir", icon:"☕", where:"falise", whereLabel:"Atrium de Michel Falise", dur:"6 min, essai en une minute",
		hook:"8 h 02, c'est le rush au café de l'atrium. Fixe tes prix et tiens la caisse.",
		pitch:"8 h 02, le rush a commencé au café de l'atrium : règle ton prix à la craie sur l'ardoise, lance une fournée, appelle un renfort… et regarde la caisse imprimer ton résultat en direct. Puis tiens le Comptoir jusqu'en L3." },
	jardin:{ fid:"sv", title:"Le jardin se tait", icon:"🔍", where:"jardin", whereLabel:"Jardin botanique Nicolas Boulay", dur:"8 min, essai en une minute",
		hook:"Les abeilles désertent le jardin botanique. Mène l'enquête, loupe en main.",
		pitch:"Les abeilles désertent le jardin botanique Nicolas Boulay. Identifie les suspects à la loupe, prédis l'effet de l'insecticide du voisin, lance des quadrats, compte les fleurs blanches d'un semis… puis remets ton diagnostic au jardinier, preuves agrafées." },
	audit:{ fid:"cfa", title:"L'Enquête de l'auditeur", icon:"🕵️", where:"falise", whereLabel:"Bâtiment Michel Falise (ISEA)", dur:"8 min, essai en une minute",
		hook:"La trésorerie d'une PME fond. Remonte les pièces jusqu'au fraudeur.",
		pitch:"Dans un bureau d'audit en 3D, la trésorerie d'une PME fond sans raison : glisse les pièces dans les bannettes, pointe le relevé au crayon, frappe les factures du bon tampon, lis le Kbis… et tends le fil rouge jusqu'au fraudeur." },
	signature:{ fid:"cca", title:"La dernière signature", icon:"🖋️", where:"falise", whereLabel:"Bâtiment Michel Falise (ISEA)", dur:"9 min, essai en une minute",
		hook:"Une brasserie est à vendre, mais ses comptes disent-ils vrai ? À toi de signer.",
		pitch:"Commissaire aux comptes junior : les Brasseries Hennart sont à vendre, et l'acheteur ne signera que sur des comptes certifiés. Toque les fûts du chai, entoure au lasso l'écriture qui maquille la clôture, ouvre le courrier des clients, tourne les vannes des cuves du groupe… puis charge la balance et signe ton opinion. Et le procureur ?" },
	comite:{ fid:"cgao", title:"Le comité de 10 h", icon:"📊", where:"falise", whereLabel:"Bâtiment Michel Falise (ISEA)", dur:"9 min, essai en une minute",
		hook:"La PDG va supprimer une gamme sur la foi d'un graphique. Prouve qu'il se trompe.",
		pitch:"Contrôleur de gestion en alternance : le tableau de bord condamne la gamme Sur-mesure de l'Atelier Delvaux, et la PDG a la main sur le bouton. Éclate la barre en blocs de coûts, corrige la requête SQL, rebranche l'usine en méthode ABC, coupe les droits d'un robot, réentraîne la prévision… puis défends ton plan au comité." },
	patrimoine:{ fid:"dgp", title:"Le Dossier Deslaurier", icon:"📜", where:"falise", whereLabel:"Bâtiment Michel Falise (ISEA)", dur:"10 min, essai en une minute",
		hook:"Joue tes cartes pour protéger une famille, du mariage à l'héritage.",
		pitch:"Un jeu de cartes chez le notaire : conseille la famille Deslaurier de 1959 à aujourd'hui. Contrat de mariage, donation, assurance-vie, SCI… chaque carte jouée envoie l'argent à la famille, au fisc, ou finit en dispute. Et gare aux coups du sort !" },
	affaires:{ fid:"mbif", title:"Le dossier Duval Textiles", icon:"🤝", where:"wenov", whereLabel:"Wenov · École du Numérique", dur:"9 min, essai en une minute",
		hook:"Prêter 1,2 M€ à une usine textile de Roubaix : oui ou non ? Décision jeudi.",
		pitch:"Jeudi, en comité de crédit : prête-t-on 1,2 M€ à une PME textile de Roubaix ? Repère ce qui cloche dans sa liasse, calcule les ratios, compte les palettes à l'usine, monte le prêt et ses garanties, remonte jusqu'aux vrais actionnaires… puis défends ton dossier, pièce par pièce, devant le comité." },
	telephone:{ fid:"ebmd", title:"Le dossier de Camille", icon:"📱", where:"wenov", whereLabel:"Wenov · École du Numérique", dur:"8 min, essai en une minute",
		hook:"Camille te confie son téléphone. Trouve de quoi contredire son patron avant 18 h.",
		pitch:"Stagiaire chez Courée, tu reçois un message Teams de Camille, l'e-commerce manager : elle a oublié son téléphone en salle de réunion et te confie son code. À 18 h, le comité Black Friday veut −50 % sur tout et 30 000 € de pub. Fouille ses messages et ses données, démasque le graphique trompeur, méfie-toi de l'assistant IA, puis contredis le comité preuve à l'appui." },
	boutique:{ fid:"ebmd", title:"Courée, la boutique en 3D", icon:"🛍️", where:"wenov", whereLabel:"Wenov · École du Numérique", dur:"12 min, essai en une minute",
		hook:"82 paniers sur 100 sont abandonnés. Répare la boutique avant le Black Friday.",
		pitch:"Fais décoller le site d'une jeune marque lilloise : répare le tunnel de commande, grimpe sur les moteurs de recherche, monte une bannière cookies conforme, répartis 3 000 € de pub, cible tes clients… puis tiens le choc du Black Friday en direct. Et regarde tes visiteurs parcourir la boutique en 3D !" },
	robot:{ fid:"spi", title:"Cellule robotique Wenov", icon:"🦾", where:"wenov", whereLabel:"Wenov · École du Numérique", dur:"7 min, essai en une minute",
		hook:"Un robot rate une pièce sur cinq et le client attend lundi. Trouve la panne.",
		pitch:"Vendredi 15 h : la cellule robotique rejette une pièce sur cinq et le client attend sa livraison lundi. Rejoue les cycles ratés, mesure le jeu du coude au comparateur, lis le chronogramme du capteur, règle l'asservissement sur sa courbe et réapprends la caméra… puis écris au client." },
	gaming:{ fid:"info", title:"Game Jam 48 h", icon:"🎮", where:"wenov", whereLabel:"Wenov · École du Numérique", dur:"8-10 min, essai en une minute",
		hook:"48 heures pour créer un jeu vidéo avec ton équipe, puis affronter le jury.",
		pitch:"Un week-end de game jam avec ton équipe de L1 : dessine un niveau faisable, programme le héros en Python et échappe au bug rouge, mets les scores en ligne en SQL, tiens le choc quand 5 000 joueurs débarquent et démasque le tricheur, puis passe devant le jury. Bonus : l’ambiance en réalité virtuelle, et ton propre niveau à partager." },
	rancon:{ fid:"cyber", title:"Lundi, 6 h 12", icon:"🛡️", where:"wenov", whereLabel:"Wenov · Campus Cyber", dur:"9 min, essai en une minute",
		hook:"Un rançongiciel se propage. Arrache les bons câbles avant qu'il n'atteigne le serveur.",
		pitch:"6 h 12 : un rançongiciel chiffre les postes d'un transporteur de Tourcoing, et le patron veut payer 180 000 €. Arrache les bons câbles avant qu'il n'atteigne le serveur, copie le disque sans le toucher, remonte les journaux jusqu'au mail piégé, tranche les flux de l'attaquant, corrige le code de l'extranet… puis convaincs la cellule de crise de 9 h." },
	biodata:{ fid:"dmb", title:"From Blood to Decision", icon:"🧬", where:"wenov", whereLabel:"Wenov · École du Numérique", dur:"8-10 min, essai en une minute",
		hook:"Protège l'identité d'Alex, puis fais parler son ADN. Jeu en anglais.",
		pitch:"En anglais, comme le master : dans une biobanque à −80 °C, décolle de l'étiquette du tube d'Alex tout ce qui l'identifie avant de le congeler. Puis interprète son ADN, étudie une cohorte et garde un modèle de machine learning honnête." }
};

export const PROFILES = {
	lycee: { icon:"🎒", label:"Lycée", levels:["prep","L"] },
	bac3:  { icon:"🎓", label:"Bac+2/3", levels:["LP","M"] },
	pro:   { icon:"💼", label:"En poste", levels:["DU"] }
};

/* Les journées types (« Vis ma vie d'étudiant ») : la visite guidée suit un personnage fictif, heure par heure.
   Une étape = un lieu (at : PLACES, LIFE ou lieu du quartier Euratechnologies) ou un intérieur (in : atrium, chapelle,
   bibli, wenovin), une heure (elle règle la lumière : jour, heure dorée dès 17 h, nuit dès 19 h 30), deux phrases au plus.
   look : le portrait dessiné dans l'encadré de la visite.
   BROUILLON à faire valider par chaque formation : docs/validation-journees.md */
export const DAYS = {
	licence: {
		icon:"🎒", who:"Léa", level:"L1 Licence Gestion", fid:"gestion", zone:"vauban", profile:"lycee",
		look:{ bg:"#ffd9a8", skin:"#f2c9a5", hair:"#7a4a2c", top:"#21b6ce", style:"long" },
		pitch:"Une journée de cours à Vauban, du métro du matin à la résidence du soir.",
		steps:[
			{ at:"cormontaigne", h:"8 h 10", t:"Léa sort du métro à Cormontaigne. Une dizaine de minutes à pied par le boulevard Vauban, et la voilà sur le campus." },
			{ at:"falise", h:"8 h 30", t:"Premier cours en amphi au bâtiment Michel Falise : introduction à la gestion. En L1, on découvre le marketing, la finance et les RH." },
			{ in:"atrium", h:"10 h 15", t:"Pause dans le grand atrium vitré de Michel Falise : le temps de relire ses notes avec deux amies de son groupe de TD." },
			{ at:"resto", h:"12 h 15", t:"Déjeuner au resto U avec son groupe. Le plateau ne coûte pas cher, et tout le monde se retrouve là à midi." },
			{ in:"bibli", h:"13 h 30", t:"À la BU, Léa prépare un exposé de marketing avec trois camarades. Des ouvrages à portée de main, et le calme pour avancer." },
			{ at:"falise", h:"15 h 00", t:"Retour à Michel Falise pour un TD en petit groupe : une étude de cas sur une vraie entreprise, avec l'enseignant qui passe de table en table." },
			{ at:"sport", h:"17 h 15", t:"Fin des cours : direction la salle Norbert Segard pour un cours collectif d'All Sport." },
			{ at:"maison", h:"18 h 45", t:"Réunion d'association à la Maison de l'étudiant : Léa aide à organiser le prochain gala." },
			{ at:"residence", h:"20 h 00", t:"Retour à sa résidence, à quelques minutes du campus. Demain, cours dès 9 h." }
		]
	},
	master: {
		icon:"🎓", who:"Hugo", level:"M1 Master Data & IA, en alternance", fid:"dia", zone:"eura", profile:"bac3",
		look:{ bg:"#c9e6ef", skin:"#a8714d", hair:"#2b2028", top:"#1e305e", style:"short", glasses:true },
		pitch:"Une journée à l'école à Wenov, entre cours, projet et entreprises du quartier.",
		steps:[
			{ at:"metro", h:"8 h 20", t:"Hugo descend à Canteleu – Euratechnologies, sur la ligne 2. Wenov est à quelques minutes à pied." },
			{ in:"wenovin", h:"8 h 45", t:"Cours de machine learning à Wenov, en promotion de trente. On code dès la première heure, sur des données réelles." },
			{ at:"blan", h:"12 h 15", t:"Déjeuner au Blan-Lafont, au cœur d'Euratechnologies. Ici, on croise des start-up, des développeurs et d'anciens de la promo." },
			{ in:"wenovin", h:"13 h 45", t:"Projet en équipe l'après-midi : construire un modèle de prédiction à partir d'un cas d'entreprise, puis le présenter au groupe." },
			{ at:"frenchtech", h:"17 h 00", t:"Les entreprises du quartier recrutent des alternants en data : Hugo a trouvé la sienne à deux rues de l'école." },
			{ at:"berges", h:"17 h 45", t:"Un peu d'air le long de la Deûle avant de rentrer, à pied ou à vélo par les berges." },
			{ at:"factory", h:"18 h 30", t:"Retour à la Student Factory, à côté de Wenov. Demain, Hugo retrouve son équipe en entreprise : en alternance, il partage son temps entre l'école et l'entreprise." }
		]
	}
};

export const PLACES = {
	ha: {
		icon:"🏛️", name:"Hôtel Académique", kicker:"60 boulevard Vauban",
		links:[{ label:"Histoire et patrimoine de l'Université", url:"https://www.univ-catholille.fr/histoire-et-patrimoine/" }],
		text:"Construit de 1879 à 1881, c'est le cœur historique de l'Université Catholique de Lille : 125 m de façade néogothique, des tourelles, des pinacles et la chapelle Saint-Joseph.",
		facts:["1881","Néogothique","Siège de l'Université"],
		pin:[0,27,-12], target:[0,6,-4], cam:[16,30,46]
	},
	falise: {
		icon:"🧱", name:"Bâtiment Michel Falise", kicker:"13 rue de Toul · campus Vauban",
		links:[{ label:"Le campus Vauban de la FGES", url:"https://www.fges.fr/campus-vauban/" }],
		text:"La FGES s'y est installée en juin 2024 : 10 000 m², 30 salles et 15 amphis autour d'un grand atrium vitré. C'est ici que vivent les licences FGES et toutes les formations de l'ISEA.",
		facts:["10 000 m²","30 salles · 15 amphis","FGES & ISEA"],
		pin:[-52,20,-1], target:[-52,5,0], cam:[-38,28,46]
	},
	wenov: {
		icon:"💡", name:"Campus Wenov", kicker:"Euratechnologies · 177 av. Clémentine Deman",
		links:[{ label:"L'École du Numérique", url:"https://www.fges.fr/cursus-universitaire/licence-sts/ecole-du-numerique/" }, { label:"Le campus Wenov", url:"https://lidd.univ-catholille.fr/campus/le-campus-wenov/" }],
		text:"Le campus de l'École du Numérique, au cœur d'Euratechnologies, à 2 km de Vauban : informatique, data, cyber et réalité virtuelle. Un ensemble de 23 000 m² inauguré en 2022 (architectes Lalou+Lebec), avec le Campus Cyber Hauts-de-France, des start-up et une résidence étudiante. Plusieurs masters FGES en alternance y ont aussi leurs cours.",
		facts:["École du Numérique","Euratechnologies","Masters en alternance"]
	}
};

/* Les lieux de vie du campus (pas de formation, mais tout ce qui fait la vie étudiante). */
export const LIFE = {
	/* ----- Quartier Euratechnologies (scène js/eura.js) : zone:"eura", pas d'épingle sur la carte de Vauban ----- */
	cyber: {
		zone:"eura", icon:"🛡️", name:"Campus Cyber Hauts-de-France", kicker:"Dans le bâtiment Wenov",
		links:[{ label:"Euratechnologies", url:"https://euratechnologies.com/" }],
		text:"Le Campus Cyber Hauts-de-France Lille Métropole est installé dans Wenov, à quelques mètres des salles de l'École du Numérique. Entreprises, experts et formations de la cybersécurité y travaillent côte à côte : c'est avec lui qu'est conçu le DU Renseignement & Investigation Cyber.",
		facts:["Cybersécurité","Dans Wenov","Master Cyber · DU"]
	},
	blan: {
		zone:"eura", icon:"🏭", name:"Le Blan-Lafont", kicker:"Siège d'Euratechnologies · Bois-Blancs",
		links:[{ label:"Euratechnologies", url:"https://euratechnologies.com/" }],
		text:"Une filature de coton construite en 1896, qui a employé jusqu'à 2 500 ouvriers. Réhabilitée sur 20 000 m², elle accueille depuis 2009 Euratechnologies, l'un des plus grands pôles d'innovation numérique d'Europe : incubateur, accélérateur, start-up et grands groupes, à deux pas de tes cours.",
		facts:["Filature de 1896","20 000 m² réhabilités","Euratechnologies depuis 2009"]
	},
	hiptown: {
		zone:"eura", icon:"☕", name:"Coworking et café Hiptown", kicker:"Rez-de-chaussée de Wenov",
		text:"Au pied des salles de cours, Wenov accueille des espaces de coworking et de bureaux Hiptown, des start-up et un café : on y croise des étudiants, des développeurs et des entrepreneurs, autour d'un patio planté.",
		facts:["Coworking","Start-up","Patio planté"]
	},
	factory: {
		zone:"eura", icon:"🛏️", name:"Student Factory", kicker:"Résidence étudiante · îlot Wenov",
		text:"Une résidence étudiante de 206 logements, livrée en 2021 au cœur de l'îlot Wenov : on y descend en chaussons pour aller en cours, ou presque.",
		facts:["206 logements","Livrée en 2021","Au pied de Wenov"]
	},
	metro: {
		zone:"eura", icon:"🚇", name:"Métro Canteleu – Euratechnologies", kicker:"Ligne 2 du métro de Lille",
		text:"La station de la ligne 2 est à quelques minutes à pied de Wenov. Deux stations plus loin, Port de Lille ; trois stations plus loin, Cormontaigne : les deux stations du campus Vauban. Les deux campus sont sur la même ligne.",
		facts:["Ligne 2","Port de Lille · 2 stations","Cormontaigne · 3 stations"], action:{ label:"🚇 Reprendre la ligne 2 vers Vauban", go:"vauban" }
	},
	frenchtech: {
		zone:"eura", icon:"🚀", name:"La French Tech Lille", kicker:"Pôle Euratechnologies",
		text:"Autour de Wenov, les immeubles de bureaux du pôle accueillent start-up, scale-up et équipes numériques de grands groupes : autant d'entreprises où décrocher un stage ou une alternance sans changer de quartier.",
		facts:["Start-up et scale-up","Stages et alternances","À 2 minutes de Wenov"]
	},
	pionnieres: {
		zone:"eura", icon:"👩‍💻", name:"Les squares des pionnières", kicker:"Square Ada Lovelace, square Katherine Johnson, jardin Hedy Lamarr",
		text:"Les jardins du quartier portent les noms de pionnières du numérique : Ada Lovelace, autrice du premier programme informatique (1843) ; Katherine Johnson, qui calculait les trajectoires des missions de la NASA ; Hedy Lamarr, dont l'invention a inspiré le Wi-Fi et le Bluetooth.",
		facts:["Ada Lovelace","Katherine Johnson","Hedy Lamarr"]
	},
	berges: {
		zone:"eura", icon:"🌊", name:"Les berges de la Deûle", kicker:"Jardin Le Blan-Lafont",
		text:"Le quartier est bordé par la Deûle : quais piétons, jardin Le Blan-Lafont et pistes cyclables le long de l'eau. Le bon endroit pour une pause entre deux cours, ou pour rejoindre Vauban à vélo en longeant la rivière.",
		facts:["Bord de Deûle","Jardin Le Blan-Lafont","Pistes cyclables"]
	},
	cormontaigne: {
		metro:true, icon:"🚇", name:"Métro Cormontaigne", kicker:"Ligne 2 · place Cormontaigne, rue de Turenne",
		text:"Une des deux stations de métro du campus Vauban, à environ 800 m de l'Hôtel Académique. Trois stations de ligne 2 plus loin, Canteleu – Euratechnologies te dépose au pied de Wenov, le campus de l'École du Numérique.",
		facts:["Ligne 2","3 stations jusqu'à Wenov","Place Cormontaigne"], action:{ label:"🚇 Prendre la ligne 2 vers Wenov", go:"eura:cormontaigne" }
	},
	portdelille: {
		metro:true, icon:"🚇", name:"Métro Port de Lille", kicker:"Ligne 2 · rue de Turenne",
		text:"L'autre station de métro du campus Vauban, elle aussi à environ 800 m de l'Hôtel Académique. Deux stations de ligne 2 suffisent pour rejoindre Canteleu – Euratechnologies et Wenov.",
		facts:["Ligne 2","2 stations jusqu'à Wenov","Rue de Turenne"], action:{ label:"🚇 Prendre la ligne 2 vers Wenov", go:"eura:portdelille" }
	},
	chapelle: {
		icon:"⛪", name:"Chapelle universitaire", kicker:"Hôtel Académique · aile sud",
		text:"Construite dans les années 1920 dans un style néogothique d'influence anglo-saxonne, unique en France. Restaurée en 2020 : voûtes blanches et dorées, vitraux remis en lumière. Concerts, conférences et célébrations s'y tiennent toute l'année.",
		facts:["Années 1920","Restaurée en 2020","Vitraux"], action:{ label:"✨ Entrer dans la chapelle", go:"chapelle" }
	},
	rizomm: {
		icon:"☀️", name:"Bâtiment Rizomm", kicker:"41 rue du Port · FGES",
		links:[{ label:"Le campus Vauban de la FGES", url:"https://www.fges.fr/campus-vauban/" }],
		text:"Un bâtiment « intelligent » de 6 500 m², rénové de 2016 à 2018 : ses panneaux solaires produisent environ 73 % de son électricité. Il accueille des masters de la FGES et une terrasse expérimentale dédiée à la transition énergétique.",
		facts:["6 500 m²","73 % d'électricité solaire","Masters FGES"]
	},
	bu: {
		icon:"📚", name:"BU Vauban", kicker:"Bâtiment Robert Schuman · rue du Port",
		links:[{ label:"Portail des bibliothèques", url:"https://bibliotheque.univ-catholille.fr/" }],
		text:"La bibliothèque universitaire du campus : environ 300 000 ouvrages, 3 300 revues imprimées et 338 places pour travailler au calme.",
		facts:["338 places","300 000 ouvrages","Lun-ven 8 h 30-20 h · sam 8 h 30-17 h"], action:{ label:"📖 Entrer dans la BU", go:"bibli" }
	},
	resto: {
		icon:"🍽️", name:"Restaurant universitaire", kicker:"All Resto · boulevard Vauban",
		links:[{ label:"All Resto : points de vente et services", url:"https://all-lacatho.fr/fr/restauration" }],
		text:"Le resto U du campus, géré par All. Avec ses selfs, cafétérias, sandwicheries et points click & collect, All sert environ 3 500 repas par jour.",
		facts:["3 500 repas par jour","Selfs & cafétérias","Click & collect"]
	},
	all: {
		icon:"🏠", name:"All · services étudiants", kicker:"Logement · restauration · sport · santé",
		links:[{ label:"Le site d'All", url:"https://www.all-lacatho.fr/fr" }, { label:"Logement", url:"https://all-lacatho.fr/fr/logement" }, { label:"Restauration", url:"https://all-lacatho.fr/fr/restauration" }, { label:"Santé (CPSU)", url:"https://all-lacatho.fr/fr/sante" }, { label:"Sport", url:"https://all-lacatho.fr/fr/sport" }],
		text:"Depuis 1930, All accompagne la vie étudiante de l'Université : près de 1 480 chambres en résidences, le centre de santé universitaire (13 500 consultations par an), le sport et la solidarité.",
		facts:["Depuis 1930","1 480 chambres","Centre de santé"]
	},
	maison: {
		icon:"🎭", name:"Maison de l'étudiant", kicker:"Boulevard Vauban",
		links:[{ label:"Les associations étudiantes", url:"https://www.univ-catholille.fr/en/student-associations/" }],
		text:"Le QG de la vie associative : la plupart des plus de 300 associations étudiantes de l'Université y sont rattachées (chorale, orchestres, théâtre, clubs de sport…), avec la Fédération des étudiants.",
		facts:["300+ associations","Fédé des étudiants","Théâtre, musique, sport"]
	},
	sport: {
		icon:"🏀", name:"Salle omnisports Norbert Segard", kicker:"Sport sur le campus",
		links:[{ label:"All Sport : salle et cours", url:"https://all-lacatho.fr/fr/sport" }],
		text:"La salle omnisports du campus. All Sport propose aussi un espace cardio et musculation et plus de 24 cours collectifs par semaine.",
		facts:["24 cours par semaine","Cardio & muscu","Clubs étudiants"]
	},
	residence: {
		icon:"🛏️", name:"Résidences étudiantes", kicker:"All logement",
		links:[{ label:"Trouver une résidence All", url:"https://all-lacatho.fr/fr/logement/rechercher" }, { label:"Le logement étudiant All", url:"https://all-lacatho.fr/fr/logement" }],
		text:"Une vingtaine de résidences au cœur du campus Vauban et dans la métropole, de la chambre au studio, de 350 à 750 € par mois tout compris (laverie, petit-déjeuner, service technique).",
		facts:["350 à 750 € / mois","Au cœur du campus","Chambres & studios"]
	},
	jardin: {
		icon:"🌿", name:"Jardin botanique Nicolas Boulay", kicker:"Rue du Port",
		text:"Le jardin botanique de l'Université, en plein cœur du campus : un vrai poumon vert entre deux cours, pour réviser au soleil.",
		facts:["Jardin botanique","En plein campus"]
	},
	rameau: {
		icon:"🌱", name:"Palais Rameau", kicker:"Junia · agriculture urbaine",
		links:[{ label:"Le Palais Rameau (Junia)", url:"https://www.junia.com/fr/junia/palais-rameau/" }],
		text:"Palais horticole du XIXe siècle restauré par Junia et rouvert en février 2025 : un lieu d'enseignement et de recherche sur l'agriculture et l'alimentation de demain, entouré d'un parc pédagogique de 6 000 m².",
		facts:["Rouvert en 2025","Parc de 6 000 m²","Agriculture urbaine"]
	},
	citadelle: {
		icon:"🏰", name:"Citadelle de Lille", kicker:"À deux pas du campus",
		links:[{ label:"La Citadelle de Lille", url:"https://fr.wikipedia.org/wiki/Citadelle_de_Lille" }],
		text:"La « reine des citadelles », bâtie par Vauban au XVIIe siècle et entourée du Bois de Boulogne et du Jardin Vauban : le grand parc des joggings et des pique-niques entre deux cours. On y entre par la Porte Royale (1670), ornée du soleil de Louis XIV.",
		facts:["Vauban, XVIIe siècle","Porte Royale (1670)","Bois de Boulogne"]
	}
};

/* Saisons : végétation, sol, particules + éclairage de jour */
export const SEASONS = {
	automne: {
		icon:"🍂", label:"Automne",
		grass:"#a9b05c", lawn:"#9cb257", path:"#dec59c", water:"#6e9aa4", slate:"#4f5767",
		trees:["#c97f34","#d9a043","#b05532","#a8893a","#8e4630","#d6b04f","#8a9440","#a3a24a"], conifer:"#4d6a44", bush:["#7c8f3e","#b0602e","#97a046"],
		parts:{ n:70, near:true, colors:["#d9822b","#c4532f","#e6a43c","#b98a2f"], w:.38, h:.26, speed:1.3, sway:1.3 },
		day:{ skyTop:"#86aed3", skyBot:"#eef0ea", fog:"#dfe3e1", hemiSky:"#d2dce6", hemiGround:"#7a6048", hemiI:.98, sun:"#ffe6c2", sunI:3.7, sunPos:[-70,62,50], cloud:"#fbf9f4", exposure:1.02,
			gSat:.97, gCon:1.07, gLift:"#04080f", gGain:"#fffaf2" }
	},
	hiver: {
		icon:"❄️", label:"Hiver",
		grass:"#dfe6f1", lawn:"#e9eff7", path:"#c4bfcc", water:"#4d6a8a", slate:"#c8d1df",
		trees:["#eef3f9","#dde6f1","#d0dae8"], conifer:"#35503f", bush:["#dfe7f0","#cbd6e2","#e9eef5"], snowy:true,
		parts:{ n:400, colors:["#ffffff","#eef3ff"], w:.17, h:.17, speed:1.7, sway:.7 },
		day:{ skyTop:"#8eaacd", skyBot:"#eaf0f6", fog:"#dde5ee", hemiSky:"#e2ecfa", hemiGround:"#7a8296", hemiI:.85, sun:"#fff0dc", sunI:2.7, sunPos:[-60,50,55], cloud:"#f6f8fb", exposure:.97,
			gSat:.95, gCon:1.06, gLift:"#050a14", gGain:"#fdfdff" }
	},
	printemps: {
		icon:"🌸", label:"Printemps",
		grass:"#8dc463", lawn:"#80c05a", path:"#e3d4b1", water:"#79b5c9", slate:"#4f5767",
		trees:["#7dbb4f","#93c95a","#f3b3c6","#6aa848","#f7c9d6","#5f9e43"], conifer:"#466f48", bush:["#6aa848","#e88fb0","#f2c94c"],
		parts:{ n:60, near:true, colors:["#f8c3d3","#fbd7e1","#ffffff"], w:.27, h:.2, speed:.8, sway:1.5 },
		day:{ skyTop:"#7fb6dd", skyBot:"#e8f3f2", fog:"#d6e7ea", hemiSky:"#d6e9fa", hemiGround:"#6b7b4a", hemiI:.86, sun:"#fff2d6", sunI:3.3, sunPos:[-55,80,55], cloud:"#ffffff", exposure:1.02,
			gSat:1, gCon:1.06, gLift:"#03080c", gGain:"#fffcf4" }
	}
};
// heure dorée : soleil bas à l'ouest, ombres longues, ciel rose ; les premières fenêtres s'allument (nightK)
export const GOLDEN = { skyTop:"#7d8cc6", skyBot:"#ffb487", fog:"#efb894", hemiSky:"#ffcaa0", hemiGround:"#6a4733", hemiI:.78, sun:"#ff9a4f", sunI:3.5, sunPos:[-95,17,28], cloud:"#ffc2a0", exposure:1.1, nightK:.3,
	gSat:1.04, gCon:1.08, gLift:"#0b0716", gGain:"#fff3e4" };
// nuit : la lune éclaire les façades du campus (côté cour d'honneur), les ombres restent lisibles
export const NIGHT = { skyTop:"#141a38", skyBot:"#4f4b7c", fog:"#33375f", hemiSky:"#93a4dc", hemiGround:"#3b3d62", hemiI:.9, sun:"#b4c3ff", sunI:.95, sunPos:[48,62,58], cloud:"#4f5684", exposure:1.16,
	gSat:.94, gCon:1.02, gLift:"#070c20", gGain:"#f4f5ff" };
export const SEASON_ORDER = ["automne","hiver","printemps"];
