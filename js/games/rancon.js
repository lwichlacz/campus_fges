/* « Lundi, 6 h 12 » — mini-jeu du Master Cyber (École du Numérique, Wenov), clé « rancon ».
   Le métier : alternant·e en réponse à incident chez Vigie Nord (prestataire fictif installé au Campus Cyber).
   Un seul dossier : lundi à l'aube, un rançongiciel chiffre les postes de Transports Verlinde (transporteur fictif
   de Tourcoing, 80 camions). À 9 h, la cellule de crise veut savoir par où ils sont entrés, ce qu'ils ont pris,
   s'il faut payer 180 000 €, et ce qu'on dit à la CNIL. Les gestes du métier, sur un seul fil :
     0 · ouverture à chaud (une minute) : à la baie de brassage, arracher les câbles des postes qui chiffrent
         (leur voyant clignote orange) avant que le rançongiciel n'atteigne le serveur de facturation — réseaux ;
     1 · forensic : copier le disque du poste zéro par un bloqueur d'écriture (pas en le branchant au portable),
         puis superposer les deux empreintes SHA-256 pour sceller la preuve — forensic, cryptographie ;
     2 · chronologie : sur le ruban des journaux, remonter de ligne en ligne par un compte ou une adresse commune,
         du chiffrement jusqu'au mail piégé ; le prestataire Nordinfo, soupçonné par le patron, est une fausse piste ;
     3 · hameçonnage et OSINT : passer la loupe sur le mail pour lire le vrai expéditeur et le vrai lien,
         puis retrouver sur le post LinkedIn public ce qui a permis de viser Sandrine ;
     4 · identités : tamponner l'annuaire (désactiver, ou imposer double authentification et nouveau mot de passe)
         sans enfermer l'exploitation ni casser le compte de sauvegarde ;
     5 · malware et pare-feu : faire exploser l'échantillon dans le bac à sable, relever sa balise, puis trancher
         d'un geste les seuls flux de l'attaquant sur le schéma du pare-feu ;
     6 · code : changer le numéro client dans l'adresse de l'extranet (la fuite), poser le contrôle d'accès
         à la bonne ligne du code, puis rejouer l'attaque ;
     7 · la cellule de crise (9 h, en visio) : à chaque objection, poser la bonne pièce du dossier sur l'écran.
   Entreprise, personnes, domaines, adresses et chiffres sont fictifs ; contenu à relire par l'équipe du master
   (docs/validation-master-cyber.md). */
import { guideGeste, modele, meuble, grain } from "./rendu.js?v=41ad44ac9b";
import { stage3d, THREE } from "./stage3d.js?v=41ad44ac9b";
import { jpoCard } from "./jpo.js?v=41ad44ac9b";
import { palier } from "./palier.js?v=41ad44ac9b";

const COURSES = {
	reseau:  ["M1", "Réseaux · architecture et sécurité des réseaux", "Lire un switch, repérer le poste qui chiffre, l'isoler : couper au bon endroit sans arrêter l'entreprise."],
	incident:["M2", "Simulation cyber & réponse aux incidents", "Contenir, préserver les preuves, éradiquer, restaurer : la méthode s'entraîne sur le Cyber-Range, avec le Campus Cyber."],
	forensic:["M2", "Cybersécurité · forensic", "Copier un disque sans le modifier, avec un bloqueur d'écriture, puis reconstituer la chronologie d'une attaque dans les journaux."],
	crypto:  ["M1", "Cryptographie et protection des données", "Une empreinte SHA-256 change au moindre bit modifié : c'est elle qui rend une preuve incontestable."],
	osint:   ["M1 · M2", "OSINT · ingénierie sociale et cyber intelligence", "Ce qu'un attaquant apprend de vous en ligne, et comment il s'en sert pour un hameçonnage taillé sur mesure."],
	iam:     ["M2", "Gestion des identités et contrôle d'accès", "Compte créé par l'attaquant, compte dormant, double authentification : fermer les portes sans enfermer les équipes."],
	malware: ["M2", "Analyse de malware & honeypot", "Faire exploser un échantillon dans un bac à sable, et relever ses indicateurs : domaine contacté, rythme de la balise."],
	fw:      ["M1 · M2", "Protection opérationnelle des réseaux · pare-feu", "Bloquer un flux sans couper les autres. Le master prépare la certification Stormshield (CSNA)."],
	web:     ["M1", "Sécurisation des applications web · pentesting web", "Changer un numéro dans l'adresse et lire les colis d'un autre client : la faille d'accès la plus répandue sur le web."],
	dev:     ["M1 · M2", "Java EE, Spring Boot · DevSecOps", "Corriger le code à la bonne ligne, puis rejouer l'attaque pour le prouver : la double compétence sécurité et développement."],
	droit:   ["M1 · M2", "Droit et réglementation des données et de la cyber", "RGPD : 72 heures pour notifier à la CNIL une fuite de données personnelles."],
	ethique: ["M1 · M2", "Éthique du numérique · risk management", "Payer la rançon ? Sanctionner la personne qui a cliqué ? Des décisions qui se défendent, preuves en main."],
	alt:     ["Après le master", "Alternance rémunérée, deux ans, à Wenov", "Pentester, analyste en sécurité, RSSI, développeur·se en sécurité applicative, ingénieur·e DevOps… Lundi et mardi à l'école, le reste en entreprise."]
};
const STEPS_UI = [["baie", "Baie"], ["disque", "Disque"], ["journaux", "Journaux"], ["mail", "Mail"], ["comptes", "Comptes"], ["parefeu", "Pare-feu"], ["code", "Code"], ["crise", "Cellule"]];
const PEOPLE = {
	ines:   ["Inès Carpentier", "cheffe d'équipe · Vigie Nord", "IC", "#96711a"],
	patrick:["Patrick Verlinde", "dirigeant · Transports Verlinde", "PV", "#8a2a2a"],
	claire: ["Claire Hennion", "assureuse cyber", "CH", "#5b4a8a"],
	karim:  ["Karim Ouali", "délégué à la protection des données", "KO", "#2f6b45"],
	me:     ["Toi", "alternant·e en réponse à incident", "★", "#0f3168"]
};
const MENTIONS = ["De justesse", "Assez bien", "Bien", "Très bien"];
const INK = "#0c2340", GREY = "#4f5c69", LIGHT = "#848487", RED = "#c62828", NAVY = "#0f3168", GOLD = "#cb971a", DGOLD = "#96711a", GREEN = "#2f7d4a", ORANGE = "#e8890c";
const SANS = "Inter,Arial,sans-serif", SERIF = "'Tiempos Headline', Newsreader, Times New Roman,serif", MONO = "Consolas,'Courier New',monospace";
const PXU = 240;
const T0 = 6*60 + 12, T9 = 9*60;     // l'horloge : de 6 h 12 à la cellule de crise de 9 h

/* ---------- 0 · la baie : 9 prises sur le switch (5 en haut, 4 en bas) ---------- */
const HOSTS = [
	{ k:"compta", n:"COMPTA", who:"Sandrine" }, { k:"accueil", n:"ACCUEIL" }, { k:"rh", n:"RH" }, { k:"direction", n:"DIRECTION" }, { k:"exploit", n:"EXPLOIT." },
	{ k:"atelier", n:"ATELIER" }, { k:"quai1", n:"QUAI 1" }, { k:"quai2", n:"QUAI 2" }, { k:"srv", n:"SRV FACT.", server:true }
];
const DESKS = { compta:[-30, -30], accueil:[-12, -30], rh:[6, -30], direction:[24, -30], exploit:[-30, -46], atelier:[-12, -46], quai1:[6, -46], quai2:[24, -46] };
const SPREAD = 2.2, ENC = 2.3, ENC_SRV = 3.2;

/* ---------- 2 · le ruban des journaux ---------- */
const LOGS = [
	{ id:"mail",  d:"ven. 16:47", src:"Messagerie", acc:"s.lefebvre", ip:"", ev:"Mail reçu : « Facture DHL en attente »" },
	{ id:"cred",  d:"ven. 16:48", src:"Proxy web",  acc:"s.lefebvre", ip:"", ev:"Mot de passe saisi sur microsoft-verlinde-login.com" },
	{ id:"bkp",   d:"ven. 19:00", src:"Sauvegarde", acc:"svc_backup", ip:"", ev:"Sauvegarde complète, disque externe débranché" },
	{ id:"nord1", d:"dim. 23:12", src:"SRV-FACT",   acc:"nordinfo-support", ip:"82.64.12.30", ev:"Prise en main à distance : mise à jour planifiée" },
	{ id:"nord2", d:"dim. 23:40", src:"SRV-FACT",   acc:"nordinfo-support", ip:"82.64.12.30", ev:"Fin de session, serveur redémarré" },
	{ id:"vpn",   d:"lun. 03:04", src:"VPN",        acc:"s.lefebvre", ip:"185.220.101.7", ev:"Connexion réussie, sans double authentification" },
	{ id:"adm",   d:"lun. 03:19", src:"Annuaire",   acc:"s.lefebvre", ip:"185.220.101.7", ev:"Compte svc_backup2 créé, ajouté aux Admins", extra:"svc_backup2" },
	{ id:"api",   d:"lun. 03:51", src:"Extranet",   acc:"",           ip:"185.220.101.7", ev:"4 812 requêtes GET /api/colis?client=…" },
	{ id:"av",    d:"lun. 05:58", src:"Antivirus",  acc:"svc_backup2", ip:"", ev:"Protection désactivée sur tous les postes" },
	{ id:"enc",   d:"lun. 06:12", src:"9 postes",   acc:"svc_backup2", ip:"", ev:"Fichiers chiffrés, demande de rançon" }
];
const idsOf = L => [L.acc, L.ip, L.extra].filter(Boolean);
const shared = (a, b) => idsOf(a).filter(v => idsOf(b).includes(v));

/* ---------- 4 · l'annuaire ---------- */
const ACCOUNTS = [
	{ k:"p.verlinde",  role:"Dirigeant",               grp:"Direction",              mfa:"oui", last:"lun. 06:31", made:"2014" },
	{ k:"s.lefebvre",  role:"Comptable (depuis nov.)", grp:"Compta",                 mfa:"non", last:"lun. 03:04 · VPN", made:"2026", need:"mfa" },
	{ k:"j.dumont",    role:"Chef d'exploitation",     grp:"Exploitation",           mfa:"oui", last:"lun. 05:40", made:"2017", keep:"Sans lui, les tournées des 80 camions ne partent pas ce matin." },
	{ k:"admin",       role:"Compte d'origine du réseau", grp:"Admins du domaine",   mfa:"non", last:"mars 2021", made:"2019", need:"off" },
	{ k:"svc_backup",  role:"Service de sauvegarde",   grp:"Opérateurs de sauvegarde", mfa:"—", last:"ven. 19:00", made:"2020", keep:"C'est lui qui fera la restauration : le couper, c'est perdre la sauvegarde." },
	{ k:"svc_backup2", role:"Service de sauvegarde ?", grp:"Admins du domaine",      mfa:"—", last:"lun. 06:12", made:"lun. 03:19", need:"off" },
	{ k:"nordinfo-support", role:"Prestataire Nordinfo", grp:"Admins serveur",       mfa:"oui", last:"dim. 23:40", made:"2022" }
];

/* ---------- 5 · les flux du pare-feu ---------- */
const FLOWS = [
	{ k:"tms",  n:"tms-transport.fr", s:"planning des 80 camions", rate:6, keep:"Coupé : les tournées n'arrivent plus dans les camions. Patrick appelle, furieux. Tu rétablis le flux." },
	{ k:"maj",  n:"update.microsoft.com", s:"mises à jour", rate:2, burst:true },
	{ k:"c2",   n:"cdn-telemetry-sync.net", s:"?", beacon:true, bad:true },
	{ k:"bank", n:"banque · télétransmission", s:"virements", rate:1 },
	{ k:"vpn",  n:"185.220.101.7", s:"connexion VPN entrante", rate:1.4, inbound:true, bad:true },
	{ k:"dhl",  n:"api.dhl.com", s:"suivi des colis partenaire", rate:2.4 }
];

/* ---------- 6 · l'extranet de suivi des colis ---------- */
const CLIENTS = {
	1045:["Menuiserie Caron", "Roubaix", "03 20 •• •• 14", 3],
	1046:["Pharmacie Delmotte", "Lille", "03 20 •• •• 82", 6],
	1047:["Brasserie du Vieux-Lille", "Lille", "03 20 •• •• 37", 4],
	1048:["Garage Vandenbussche", "Tourcoing", "03 20 •• •• 05", 2],
	1049:["Fromagerie Leclercq", "Armentières", "03 20 •• •• 61", 5],
	1050:["Studio Akira", "Villeneuve-d'Ascq", "07 •• •• •• 19", 1]
};
const OWN = 1047;

/* ---------- 7 · la cellule de crise ---------- */
const PIECES = {
	G:["Sauvegarde", "Disque de vendredi 19 h, débranché : intact. Restauration en 2 jours."],
	A:["Copie scellée", "Copie par bloqueur d'écriture, empreintes SHA-256 identiques."],
	B:["Chronologie", "Mail piégé ven. 16 h 47 → VPN 3 h 04 → admin 3 h 19 → chiffrement 6 h 12."],
	C:["Hameçonnage", "Faux mail DHL, ciblé grâce au post LinkedIn de l'arrivée de Sandrine."],
	D:["Comptes", "Compte de l'attaquant et compte dormant coupés, MFA imposée."],
	E:["Pare-feu", "Balise de l'attaquant et son adresse bloquées."],
	F:["Fuite", "4 812 fiches clients aspirées par l'API de l'extranet, faille corrigée."]
};
const QUESTIONS = [
	{ who:"patrick", q:"C'est Nordinfo ! Leur technicien était sur le serveur cette nuit. J'appelle l'avocat et je résilie leur contrat.", ok:"B",
		yes:"La chronologie le montre : Nordinfo s'est déconnecté à 23 h 40, depuis son adresse habituelle. L'attaquant est entré à 3 h 04 par le VPN, avec le mot de passe de Sandrine volé vendredi.", end:"Bon… J'annule l'appel à l'avocat." },
	{ who:"patrick", q:"Et Sandrine a cliqué. C'est une faute grave, je vais la sanctionner.", ok:"C",
		yes:"Le mail était taillé pour elle, à partir du post LinkedIn de son arrivée : n'importe qui aurait pu tomber dedans. Ce qui a manqué, c'est la double authentification sur le VPN, et une formation à l'arrivée.", end:"D'accord. On forme tout le monde. Moi compris." },
	{ who:"claire", q:"Pour vous indemniser, il me faut une preuve qui tienne devant un juge. Le disque a-t-il été modifié ?", ok:"A",
		yes:"Non : copie bit à bit par un bloqueur d'écriture, et les deux empreintes SHA-256 sont identiques. Le disque d'origine est sous scellé.", end:"Parfait, je transmets au service sinistres." },
	{ who:"patrick", q:"Bon. On paie les 180 000 €. Sans ça, les camions restent au dépôt et on a tout perdu.", ok:"G",
		yes:"Le disque de sauvegarde de vendredi soir était débranché : le rançongiciel ne l'a pas atteint. On restaure en deux jours. Payer ne garantit pas la clé, et finance la prochaine attaque.", end:"Deux jours… Je préviens les clients qu'on aura du retard." },
	{ who:"karim", q:"Des données personnelles sont-elles sorties ? Je dois savoir si l'on notifie la CNIL.", ok:"F",
		yes:"Oui : 4 812 fiches clients aspirées par l'API de l'extranet à 3 h 51. On notifie la CNIL avant jeudi 6 h 12, dans les 72 heures, et on prévient les clients. La faille est corrigée.", end:"Je lance la notification ce matin." }
];
const SAND = 25;

const CSS = `
.rc{position:fixed;inset:0;z-index:40;background:#d9dde3;font-family:Inter,Arial,sans-serif;font-weight:300;color:${INK};overflow:hidden;user-select:none;-webkit-user-select:none;animation:rcIn .4s ease both}
@keyframes rcIn{from{opacity:0}}
.rc canvas.rc-3d{position:absolute;inset:0;display:block;touch-action:none}
.rc-x{position:absolute;right:12px;top:10px;z-index:6;width:44px;height:44px;border-radius:50%;border:1px solid rgba(15,49,104,.3);background:rgba(255,255,255,.85);color:${NAVY};font-size:24px;line-height:1;cursor:pointer}
.rc-top{position:absolute;left:16px;top:10px;z-index:4;display:flex;align-items:center;gap:14px;pointer-events:none}
.rc-clock{display:flex;flex-direction:column;gap:3px;background:${NAVY};color:#fff;border-radius:6px;padding:5px 12px 7px;box-shadow:0 6px 18px rgba(12,35,64,.25)}
.rc-clock b{font:300 26px/1.05 'Tiempos Headline',Newsreader,Times New Roman,serif;font-variant-numeric:tabular-nums}
.rc-bat{display:flex;align-items:center;gap:6px;font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#f3dfae}
.rc-bat i{position:relative;display:block;width:44px;height:11px;border:1.5px solid #f3dfae;border-radius:3px;box-sizing:border-box}
.rc-bat i:after{content:"";position:absolute;right:-4px;top:2px;width:2px;height:4px;background:#f3dfae;border-radius:0 1px 1px 0}
.rc-bat u{position:absolute;left:1px;top:1px;bottom:1px;width:var(--b,100%);max-width:calc(100% - 2px);background:${GOLD};border-radius:1px;transition:width .6s ease,background .6s}
.rc-bat.low u{background:#e8644a}
.rc-steps{display:flex;gap:4px;list-style:none;margin:0;padding:0}
.rc-steps li{font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;padding:4px 7px;border-radius:3px;color:${LIGHT};background:rgba(255,255,255,.78);border:1px solid rgba(15,49,104,.15)}
.rc-steps li.done{color:${NAVY};border-color:${GOLD}}
.rc-steps li.now{background:${NAVY};border-color:${NAVY};color:#fff}
.rc-lost{position:absolute;left:150px;top:18px;z-index:5;font-weight:700;font-size:15px;color:${RED};opacity:0;pointer-events:none}
.rc-lost.rc-on{animation:rcLost 1.4s ease both}
@keyframes rcLost{0%{opacity:0;transform:translateY(6px)}15%{opacity:1;transform:none}75%{opacity:1}100%{opacity:0;transform:translateY(-10px)}}
.rc-msg{position:absolute;left:16px;top:84px;z-index:4;width:min(450px,calc(100% - 410px));display:flex;gap:11px;align-items:flex-start;background:#fff;border-left:5px solid ${GOLD};border-radius:4px;padding:11px 14px;box-shadow:0 12px 30px rgba(12,35,64,.22)}
.rc-msg:empty{display:none}
.rc-msg.pop{animation:rcPop .35s ease both}
@keyframes rcPop{from{opacity:0;transform:translateY(-6px)}}
.rc-av{flex:none;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;font-weight:700;font-size:12.5px;color:#fff}
.rc-mt{flex:1;min-width:0}
.rc-mt small{display:block;font-size:10.5px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:${NAVY};margin-bottom:2px}
.rc-mt small i{font-style:normal;font-weight:300;letter-spacing:.02em;text-transform:none;color:${LIGHT}}
.rc-mt p{margin:0;font-size:14.5px;line-height:1.45;color:${INK}}
.rc-mt p b{font-weight:700}
.rc-task{margin-top:8px!important;padding:6px 10px;border-radius:4px;background:#fbf3df;color:${NAVY}!important;font-weight:700;font-size:13.5px!important}
.rc-task:before{content:"→ ";color:${GOLD}}
.rc-task.ko{background:#fdecea;color:#8e1f1f!important}.rc-task.ko:before{content:"! ";color:${RED}}
.rc-btn{margin-top:9px;border:0;border-radius:4px;padding:10px 18px;min-height:44px;background:${NAVY};color:#fff;font:700 14px Inter,Arial,sans-serif;cursor:pointer}
.rc-btn:focus-visible{outline:3px solid ${GOLD}}
.rc-sand{height:5px;border-radius:3px;background:#e3e8ee;margin-top:8px;overflow:hidden}
.rc-sand i{display:block;height:100%;background:linear-gradient(90deg,${RED},${GOLD});transform-origin:left;animation:rcSand linear both}
@keyframes rcSand{from{transform:scaleX(1)}to{transform:scaleX(0)}}
.rc-shout{position:absolute;left:50%;top:14px;z-index:5;transform:translateX(-50%);background:#8e1f1f;color:#fff;font-weight:700;font-size:14px;border-radius:999px;padding:8px 16px;box-shadow:0 8px 22px rgba(80,0,0,.35);pointer-events:none;opacity:0;white-space:nowrap}
.rc-shout.on{animation:rcShout 2.2s ease both}
@keyframes rcShout{0%{opacity:0;transform:translate(-50%,-6px)}10%{opacity:1;transform:translate(-50%,0)}80%{opacity:1}100%{opacity:0}}
.rc-note{position:absolute;right:14px;top:64px;z-index:3;width:310px;max-height:calc(100% - 80px);overflow:auto;background:#fff;color:${INK};border-radius:4px;box-shadow:0 18px 44px rgba(12,35,64,.3);scrollbar-width:thin}
.rc-note-hd{display:block;width:100%;text-align:left;border:0;background:${NAVY};color:#fff;padding:12px 16px 10px;cursor:default;font:inherit}
.rc-note-hd .k{display:block;font-size:10.5px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#f3dfae}
.rc-note-hd b{display:block;font:300 19px/1.2 'Tiempos Headline',Newsreader,Times New Roman,serif;margin-top:3px}
.rc-note-hd em{display:none}
.rc-note.flash .rc-note-hd{animation:rcFlash .9s ease}
@keyframes rcFlash{30%{background:${DGOLD}}}
.rc-note-bd{padding:10px 14px 14px}
.rc-q{font-size:12.5px;line-height:1.45;color:${GREY};margin:0 0 8px}
.rc-q b{color:${INK}}
.rc-pcs{list-style:none;margin:0;padding:0}
.rc-pcs li{display:flex;gap:9px;align-items:flex-start;border-top:1px solid #e6e9ee;padding:7px 0}
.rc-pcs li span{flex:none;width:22px;height:22px;border-radius:3px;display:grid;place-items:center;font-weight:700;font-size:12px;background:#eef0f3;color:#aab2bc}
.rc-pcs li div{flex:1;min-width:0;font-size:12px;line-height:1.35;color:#aab2bc}
.rc-pcs li div b{display:block;font-size:12.5px;color:#aab2bc}
.rc-pcs li.ok span{background:${GOLD};color:#fff}
.rc-pcs li.ok div{color:${GREY}}.rc-pcs li.ok div b{color:${NAVY}}
.rc-ov{position:absolute;inset:0;z-index:8;display:grid;place-items:center;padding:14px;background:rgba(12,35,64,.45)}
.rc-ov[hidden]{display:none}
.rc-card{width:100%;max-width:580px;max-height:100%;overflow:auto;box-sizing:border-box;background:#fff;color:${INK};border-radius:6px;border-top:8px solid ${GOLD};padding:20px 20px 16px;box-shadow:0 26px 70px rgba(0,0,0,.45);user-select:text;-webkit-user-select:text}
.rc-card .k{font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:${DGOLD};margin:0 0 4px}
.rc-card h2{font:300 30px/1.12 'Tiempos Headline',Newsreader,Times New Roman,serif;color:${NAVY};margin:2px 0 8px}
.rc-card p{font-size:14.5px;line-height:1.5;margin:0 0 10px;color:${INK}}
.rc-stamp{display:inline-block;border:3px solid currentColor;border-radius:6px;padding:3px 10px;font:700 13px Inter,Arial,sans-serif;letter-spacing:.16em;transform:rotate(-3deg);margin:2px 0 10px}
.rc-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:6px 0 12px}
.rc-stats div{background:#f7f1e2;border-radius:4px;padding:7px 10px;font-size:12px;font-weight:700;color:${GREY}}
.rc-stats b{display:block;font:300 20px 'Tiempos Headline',Newsreader,Times New Roman,serif;color:${NAVY}}
.rc-list{list-style:none;margin:0 0 10px;padding:0}
.rc-list li{font-size:13px;line-height:1.4;padding:6px 0;border-bottom:1px solid #e3e8ee}
.rc-list li span{display:inline-block;background:${NAVY};color:#fff;border-radius:3px;padding:1px 6px;font-size:10.5px;font-weight:700;margin-right:6px}
.rc-go{display:block;width:100%;border:0;border-radius:4px;padding:13px;margin-top:8px;min-height:48px;background:${NAVY};color:#fff;font:700 15px Inter,Arial,sans-serif;cursor:pointer}
.rc-alt{display:block;width:100%;box-sizing:border-box;text-align:center;text-decoration:none;border:1.5px solid #cdd6e0;border-radius:4px;padding:11px;margin-top:8px;min-height:46px;background:#fff;color:${NAVY};font:700 14px Inter,Arial,sans-serif;cursor:pointer}
@media (max-width:759px){
	.rc-top{left:10px;top:8px}
	.rc-clock{padding:4px 9px 6px}
	.rc-clock b{font-size:21px}
	.rc-bat{font-size:9.5px}
	.rc-steps{display:none}
	.rc-lost{left:130px;top:14px}
	.rc-x{right:8px;top:6px;width:40px;height:40px}
	.rc-msg{left:8px;right:8px;top:72px;width:auto;padding:9px 11px;gap:9px}
	.rc-av{width:30px;height:30px;font-size:11px}
	.rc-mt p{font-size:13.5px;line-height:1.4}
	.rc-task{font-size:13px!important;margin-top:6px!important}
	.rc-btn{margin-top:7px;min-height:42px;padding:9px 16px}
	.rc-shout{top:auto;bottom:70px;font-size:13px}
	.rc-note{left:0;right:0;top:auto;bottom:0;width:auto;max-height:52%;border-radius:10px 10px 0 0}
	.rc-note-hd{display:flex;align-items:center;gap:10px;padding:10px 14px;cursor:pointer;min-height:48px;box-sizing:border-box}
	.rc-note-hd .k{display:none}
	.rc-note-hd b{flex:1;font-size:16px;margin:0}
	.rc-note-hd em{display:block;font-style:normal;font-size:12px;font-weight:700;color:${NAVY};background:#fff;border-radius:999px;padding:4px 10px;white-space:nowrap}
	.rc-note:not(.open) .rc-note-bd{display:none}
	.rc-card{padding:16px 14px 12px}
	.rc-card h2{font-size:25px}
}
@media (prefers-reduced-motion:reduce){.rc,.rc-msg.pop,.rc-shout.on{animation:none}}
`;

export function openRancon({ formation, audio, isFav, toggleFav, onClose, onEvent, openLead }){
	const play = n => audio && audio.play(n);
	const ev = (...a) => onEvent && onEvent(...a);
	if(!document.getElementById("rc-css")){ const st = document.createElement("style"); st.id = "rc-css"; st.textContent = CSS; document.head.appendChild(st); }
	const root = document.createElement("div"); root.className = "rc";
	root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true"); root.setAttribute("aria-label", "Mini-jeu Lundi, 6 h 12");
	root.innerHTML = `<canvas class="rc-3d" aria-hidden="true"></canvas>
		<div class="rc-top"><div class="rc-clock"><b>Lun. 06:12</b><span class="rc-bat"><i><u></u></i><span>Cellule de crise 9 h</span></span></div>
		<ol class="rc-steps">${STEPS_UI.map(([k, t]) => `<li data-s="${k}">${t}</li>`).join("")}</ol></div>
		<div class="rc-lost">−10 min</div>
		<div class="rc-shout" aria-live="polite"></div>
		<button class="rc-x" aria-label="Quitter le jeu">×</button>
		<div class="rc-msg" aria-live="polite"></div>
		<aside class="rc-note" aria-label="Ton carnet d'intervention"><button class="rc-note-hd" type="button"></button><div class="rc-note-bd"></div></aside>
		<div class="rc-ov" hidden><div class="rc-card"></div></div>`;
	document.body.appendChild(root);
	const $ = s => root.querySelector(s);
	const cv = $("canvas"), msg = $(".rc-msg"), note = $(".rc-note"), noteHd = $(".rc-note-hd"), noteBd = $(".rc-note-bd"), clockEl = $(".rc-clock b"), batEl = $(".rc-bat"), lostEl = $(".rc-lost"), shoutEl = $(".rc-shout");
	const MOB = () => innerWidth < 760;

	const S = { pts:{}, errs:{}, errors:0, lost:0, learned:[], pieces:new Set(), step:null, time:T0, answers:[], net:null, chain:[], clues:new Set(), stamps:{}, cuts:new Set(), seen:new Set(), slot:null, fixed:false };
	let closed = false, GEN = 0, input = null, btnAuto = null;
	const timers = new Set();
	const P = ex => { const g = GEN; return new Promise(res => ex(v => { if(!closed && g === GEN) res(v); })); };
	const wait = ms => P(r => { const t = setTimeout(() => { timers.delete(t); r(); }, ms); timers.add(t); });

	/* ================= la scène : l'open space de Transports Verlinde, à l'aube ================= */
	const W = stage3d(cv, { panel:note, side:"right", panelW:330, bg:"#cfd6df", minD:1, maxD:600, maxPolar:1.6, minPolar:0, rotate:false, fov:38, soin:{ env:.42 } });
	const { scene, camera, M, G, mesh, box, cyl, canvasTex, label } = W;
	const hemi = new THREE.HemisphereLight("#eef3ff", "#8c8276", .78); scene.add(hemi);
	const sun = new THREE.DirectionalLight("#ffd9b0", 1.2); sun.position.set(30, 30, -40); sun.castShadow = true;
	sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left:-70, right:70, top:70, bottom:-70, near:1, far:200 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 4; scene.add(sun);
	const fill = new THREE.DirectionalLight("#dfe8ff", .45); fill.position.set(-20, 40, 40); scene.add(fill);
	const hitM = new THREE.MeshBasicMaterial({ transparent:true, opacity:0, depthWrite:false });

	const FY = -11;
	// le sol : une moquette de bureau grise, des dalles
	mesh(G(new THREE.PlaneGeometry(240, 140)), M("#ffffff", { map:grain(W.renderer, "#8e939b", { w:2, h:2, n:5200, tilt:3, flecks:["rgba(0,0,0,.08)", "rgba(255,255,255,.08)"], repeat:[18, 10] }), roughness:.95 }), 0, FY, -20).rotation.x = -Math.PI/2;
	// le mur du fond, et ses fenêtres sur la cour des camions, à l'aube
	box(240, 36, .6, "#e9e7e1", 0, FY, -66);
	const dawn = canvasTex(1024, 512, (x, w, h) => {
		const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#5d6f9c"); g.addColorStop(.55, "#e7a47d"); g.addColorStop(.8, "#f6d3a6"); g.addColorStop(1, "#c9c3b6"); x.fillStyle = g; x.fillRect(0, 0, w, h);
		x.fillStyle = "#4b4f58"; x.fillRect(0, h*.78, w, h*.22);
		for(let i = 0; i < 6; i++){ const X = 40 + i*165; x.fillStyle = "#e9ecef"; x.fillRect(X, h*.62, 120, 70); x.fillStyle = "#c9d1da"; x.fillRect(X + 120, h*.68, 36, 46); x.fillStyle = "#26292f"; x.beginPath(); x.arc(X + 25, h*.62 + 72, 11, 0, 7); x.arc(X + 128, h*.62 + 72, 11, 0, 7); x.fill(); x.fillStyle = DGOLD; x.fillRect(X + 10, h*.62 + 20, 100, 8); }
	});
	for(const wx of [-60, -20, 20, 60]){
		mesh(G(new THREE.PlaneGeometry(32, 15)), new THREE.MeshBasicMaterial({ map:dawn, toneMapped:false }), wx, 9, -65.6);
		box(33, .6, .8, "#f4f4f2", wx, 1.2, -65.4); box(33, .6, .8, "#f4f4f2", wx, 16.5, -65.4); box(.5, 15.5, .6, "#f4f4f2", wx, 1.5, -65.3);
	}
	// un panneau au mur : le nom de l'entreprise
	{ const t = canvasTex(1024, 220, (x, w, h) => { x.fillStyle = NAVY; x.fillRect(0, 0, w, h); x.fillStyle = "#fff"; x.font = `300 96px ${SERIF}`; x.textAlign = "center"; x.fillText("Transports Verlinde", w/2, 126); x.fillStyle = GOLD; x.font = `700 34px ${SANS}`; x.fillText("TOURCOING · DEPUIS 1962", w/2, 182); });
		mesh(G(new THREE.PlaneGeometry(26, 5.6)), new THREE.MeshBasicMaterial({ map:t, toneMapped:false }), 0, 19.5, -65.6); }

	/* --- les postes de travail : un écran par service, qui vire au rouge --- */
	const SCR = {};
	function drawScreen(k){
		const H = net.hosts[k], T = SCR[k]; if(!T) return;
		T.redraw((x, w, h) => {
			const st = H.st;
			if(st === "red"){
				x.fillStyle = "#7a0d0d"; x.fillRect(0, 0, w, h); x.fillStyle = "#fff"; x.textAlign = "center";
				x.font = `700 40px ${SANS}`; x.fillText("VOS FICHIERS SONT CHIFFRÉS", w/2, 96);
				x.font = `300 30px ${SANS}`; x.fillText("Payez 180 000 € en bitcoins", w/2, 160); x.fillText("avant mercredi 6 h 12", w/2, 200);
				x.fillStyle = "#ffcf6b"; x.font = `700 28px ${MONO}`; x.fillText("71:59:42", w/2, 262);
			} else if(st === "enc"){
				x.fillStyle = "#24364f"; x.fillRect(0, 0, w, h); x.fillStyle = "#fff"; x.textAlign = "center"; x.font = `700 34px ${SANS}`; x.fillText(HOSTS.find(z => z.k === k).n, w/2, 70);
				x.fillStyle = ORANGE; x.font = `700 30px ${MONO}`; x.fillText("chiffrement… " + Math.round(H.prog*100) + " %", w/2, 170);
				x.fillStyle = "#33465f"; x.fillRect(60, 200, w - 120, 22); x.fillStyle = ORANGE; x.fillRect(60, 200, (w - 120)*H.prog, 22);
			} else {
				const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#1d5fa8"); g.addColorStop(1, "#3c8fd6"); x.fillStyle = g; x.fillRect(0, 0, w, h);
				x.fillStyle = "rgba(255,255,255,.9)"; for(let i = 0; i < 4; i++) x.fillRect(30, 30 + i*56, 40, 40);
				x.fillStyle = "#fff"; x.textAlign = "center"; x.font = `700 36px ${SANS}`; x.fillText(HOSTS.find(z => z.k === k).n, w/2 + 30, 160);
				if(!H.plugged){ x.fillStyle = "#ffe7a8"; x.font = `700 24px ${SANS}`; x.fillText("réseau débranché", w/2 + 30, 210); }
			}
		});
	}
	for(const [k, [dx, dz]] of Object.entries(DESKS)){
		const g = new THREE.Group(); g.position.set(dx, FY, dz); scene.add(g);
		box(13, .5, 6.5, "#cbb698", 0, 7.4, 0, g); for(const sx of [-1, 1]) box(.5, 7.4, 6, "#5b5f66", sx*6, 0, 0, g);
		box(1.4, .3, 1.2, "#2b2f36", 0, 7.9, -1.4, g); box(.4, 2.2, .4, "#2b2f36", 0, 8.1, -1.4, g);
		box(7.4, 4.6, .35, "#1f2329", 0, 9.6, -1.4, g);
		const t = canvasTex(512, 320); SCR[k] = t;
		mesh(G(new THREE.PlaneGeometry(7, 4.2)), new THREE.MeshBasicMaterial({ map:t, toneMapped:false }), 0, 11.9, -1.21, g);
		box(4.2, .2, 1.4, "#e5e6e8", 0, 7.9, 1.2, g);
		const l = label(HOSTS.find(z => z.k === k).n, { size:.022, bg:"#ffffff", fg:NAVY }); l.position.set(0, 16, -1.4); g.add(l); l.visible = false; SCR[k].tag = l;
	}

	/* --- la baie de brassage, contre le mur de gauche --- */
	const RX = -46, RZ = -14, RF = RZ + 3.1;
	box(18, 29, 6, "#22262c", RX, FY, RZ);
	box(17, .5, 6.4, "#30353d", RX, FY + 29, RZ);
	for(let i = 0; i < 9; i++) box(16, .12, .1, "#3a4048", RX, FY + 1.5 + i*1.1, RF);
	// le serveur de facturation, sous le switch
	const srvT = canvasTex(1200, 300);
	mesh(G(new THREE.PlaneGeometry(15, 3.6)), new THREE.MeshBasicMaterial({ map:srvT, toneMapped:false }), RX, -2.2, RF + .02);
	// le switch : ses prises et ses étiquettes, dessinés à plat ; les fiches sont en 3D
	const swT = canvasTex(1500, 860);
	const SWW = 15.6, SWH = 8.9, SWY = 5.6;
	box(SWW + .4, SWH + .3, .5, "#2b2f36", RX, SWY - SWH/2 - .15, RF - .2);
	mesh(G(new THREE.PlaneGeometry(SWW, SWH)), new THREE.MeshBasicMaterial({ map:swT, toneMapped:false }), RX, SWY, RF + .07);
	const PORTS = HOSTS.map((h, i) => { const row = i < 5 ? 0 : 1, col = row ? i - 5 : i; return { x:RX + (row ? (col - 1.5)*3.2 : (col - 2)*3.1), y:SWY + (row ? -1.45 : 2.75) }; });
	const swPx = (wx, wy) => [((wx - RX)/SWW + .5)*1500, (.5 - (wy - SWY)/SWH)*860];
	const TRAY = new THREE.Vector3(0, FY + 27, RF + .6);
	const cableM = M("#2c6fd1", { roughness:.5 }), srvCableM = M("#d8a21a", { roughness:.5 });
	const plugs = PORTS.map((p, i) => {
		const g = new THREE.Group(); g.position.set(p.x, p.y, RF + .7); scene.add(g);
		mesh(G(new THREE.BoxGeometry(1, 1, 1.3)), HOSTS[i].server ? srvCableM : cableM, 0, 0, 0, g);
		mesh(G(new THREE.BoxGeometry(.7, .2, .5)), M("#dfe3e8"), 0, .55, -.2, g);
		const cable = new THREE.Mesh(G(new THREE.CylinderGeometry(.16, .16, 1, 8)), HOSTS[i].server ? srvCableM : cableM); cable.castShadow = true; scene.add(cable);
		// une prise large pour le pouce : 2,9 × 3,3 unités, sans chevauchement entre voisines
		const hit = new THREE.Mesh(G(new THREE.BoxGeometry(2.9, 3.3, 2.4)), hitM); hit.position.set(0, -.5, 0); g.add(hit);
		return { g, cable, hit, home:g.position.clone(), out:0, i };
	});
	function setCable(P){
		const a = new THREE.Vector3(P.home.x, TRAY.y, TRAY.z), b = P.g.position.clone().add(new THREE.Vector3(0, .3, .2));
		const mid = a.clone().add(b).multiplyScalar(.5), len = a.distanceTo(b);
		P.cable.position.copy(mid); P.cable.scale.set(1, len, 1);
		P.cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
	}
	plugs.forEach(setCable);
	// le disque de sauvegarde de vendredi : débranché, sur l'étagère à côté de la baie
	const shelf = new THREE.Group(); shelf.position.set(RX + 13.5, FY, RZ + .5); scene.add(shelf);
	box(7, .4, 4, "#8a6a48", 0, 12, 0, shelf); for(const sx of [-1, 1]) box(.4, 12, 3.6, "#6f5236", sx*3.2, 0, 0, shelf);
	const bkDisk = new THREE.Group(); bkDisk.position.set(-.8, 12.4, .3); shelf.add(bkDisk);
	box(2.4, .9, 3.2, "#2b2f36", 0, 0, 0, bkDisk); box(1.8, .05, 1.2, "#f2f2f2", 0, .9, .6, bkDisk);
	const bkTag = label("SAUVEGARDE · ven. 19 h · débranchée", { size:.02, bg:"#fff8e6", fg:NAVY }); bkTag.position.set(0, 2.6, 0); bkDisk.add(bkTag); bkTag.visible = false;
	{ const coil = mesh(G(new THREE.TorusGeometry(.6, .12, 8, 20)), "#1b1e23", 1.9, 12.6, .6, shelf); coil.rotation.x = Math.PI/2; }

	/* --- le bureau d'intervention : la table de réunion, devant l'open space --- */
	box(32, .6, 17, M("#ffffff", { map:grain(W.renderer, "#bfa27c", { w:90, h:1.4, tilt:.015, n:1800, flecks:["rgba(0,0,0,.10)", "rgba(255,240,220,.07)", "rgba(0,0,0,.05)"] }), roughness:.45 }), 0, -.6, 0);
	for(const sx of [-1, 1]) for(const sz of [-1, 1]) box(.7, 10.4, .7, "#3a3f47", sx*15, FY, sz*7.6);
	// la mallette ouverte, le gobelet de café
	{ const g = new THREE.Group(); g.position.set(-12.5, 0, -5.2); g.rotation.y = .2; scene.add(g); box(6, .9, 4, "#1d2129", 0, 0, 0, g); box(5.5, .1, 3.5, "#3a2f24", 0, .9, 0, g); const lid = box(6, 4, .4, "#1d2129", 0, .7, -2.1, g); lid.rotation.x = -.25; }
	{ const g = new THREE.Group(); g.position.set(13.5, 0, 5.5); scene.add(g); cyl(.7, .55, 1.9, "#f4efe6", 0, 0, 0, g); cyl(.66, .66, .05, "#3b2416", 0, 1.8, 0, g); }

	// le portable d'intervention
	const LX = 5.6, LZ = -3.4;
	const lap = new THREE.Group(); lap.position.set(LX, 0, LZ); lap.rotation.y = -.18; lap.scale.setScalar(.8); scene.add(lap);
	box(8.6, .35, 5.6, "#2a2e35", 0, 0, 0, lap); box(7.8, .03, 3, "#1b1e23", 0, .35, .6, lap);
	const lapLid = new THREE.Group(); lapLid.position.set(0, .35, -2.75); lapLid.rotation.x = -.22; lap.add(lapLid);
	box(8.6, 5.6, .25, "#2a2e35", 0, 0, 0, lapLid);
	const lapT = canvasTex(1024, 640);
	const lapScr = mesh(G(new THREE.PlaneGeometry(8.1, 5.1)), new THREE.MeshBasicMaterial({ map:lapT, toneMapped:false }), 0, 2.8, .14, lapLid);
	const lapHit = new THREE.Mesh(G(new THREE.BoxGeometry(9.4, 6.6, 6)), hitM); lapHit.position.set(0, 2.4, 0); lap.add(lapHit);
	const LAP = { mode:"idle", k:0, lines:[], who:null, piece:null };
	function drawLap(){
		lapT.redraw((x, w, h) => {
			x.fillStyle = "#101820"; x.fillRect(0, 0, w, h);
			const m = LAP.mode;
			const title = s => { x.fillStyle = "#1f2c3a"; x.fillRect(0, 0, w, 64); x.fillStyle = "#e8eef5"; x.font = `700 32px ${SANS}`; x.textAlign = "left"; x.fillText(s, 24, 44); };
			if(m === "idle"){ title("Vigie Nord · poste d'intervention"); x.fillStyle = "#7f93a8"; x.font = `300 38px ${SANS}`; x.fillText("En attente d'un périphérique…", 24, 150); return; }
			if(m === "mount"){ title("Windows · nouveau disque détecté"); x.fillStyle = "#ffcf6b"; x.font = `700 34px ${SANS}`; x.fillText("Disque monté : E:\\", 24, 140); x.fillStyle = "#e8eef5"; x.font = `300 28px ${MONO}`;
				["Indexation des fichiers…", "Écriture : System Volume Information", "Dates de dernier accès mises à jour", "Empreinte du disque : MODIFIÉE"].forEach((s, i) => x.fillText(s, 24, 210 + i*52)); return; }
			if(m === "copy"){ title("Copie bit à bit · lecture seule"); x.fillStyle = "#e8eef5"; x.font = `300 28px ${SANS}`; x.fillText("SSD PC-COMPTA-01 → image disque", 24, 140);
				x.fillStyle = "#26384c"; x.fillRect(24, 190, w - 48, 40); x.fillStyle = GOLD; x.fillRect(24, 190, (w - 48)*LAP.k, 40);
				x.fillStyle = "#fff"; x.font = `700 30px ${MONO}`; x.fillText(Math.round(LAP.k*512) + " / 512 Go", 24, 290);
				x.fillStyle = "#7f93a8"; x.font = `300 24px ${SANS}`; x.fillText(LAP.k < 1 ? "Maintiens le bouton du bloqueur pour copier" : "Copie terminée · empreinte calculée", 24, 350); return; }
			if(m === "sandbox"){ title("Bac à sable · machine isolée du réseau"); x.font = `300 33px ${MONO}`;
				LAP.lines.forEach((s, i) => { x.fillStyle = s.includes("cdn-telemetry") ? "#ffcf6b" : "#cfe0f0"; x.fillText(s, 24, 124 + i*54); });
				if(!LAP.lines.length){ x.fillStyle = "#7f93a8"; x.font = `300 36px ${SANS}`; x.fillText("Échantillon prêt : locker.exe (poste COMPTA)", 24, 150); x.fillText("Maintiens le portable pour le faire exploser ici,", 24, 230); x.fillText("loin du réseau de l'entreprise.", 24, 280); }
				return; }
			if(m === "visio"){
				title("Cellule de crise · visio · 9 h 00");
				if(LAP.piece){ const D = docs[LAP.piece]; const k = Math.min((w - 60)/D.W, (h - 110)/D.H); x.drawImage(D.c, (w - D.W*k)/2, 80 + (h - 90 - D.H*k)/2, D.W*k, D.H*k); return; }
				["patrick", "claire", "karim"].forEach((p, i) => {
					const [n, role, ini, col] = PEOPLE[p], X = 24 + i*330, Y = 86, ww = 310, hh = 520;
					x.fillStyle = LAP.who === p ? "#2a3a4e" : "#1a2430"; x.fillRect(X, Y, ww, hh);
					if(LAP.who === p){ x.strokeStyle = GOLD; x.lineWidth = 8; x.strokeRect(X + 4, Y + 4, ww - 8, hh - 8); }
					x.fillStyle = col; x.beginPath(); x.arc(X + ww/2, Y + 200, 90, 0, 7); x.fill();
					x.fillStyle = "#fff"; x.font = `700 64px ${SANS}`; x.textAlign = "center"; x.fillText(ini, X + ww/2, Y + 222);
					x.font = `700 26px ${SANS}`; x.fillText(n, X + ww/2, Y + 370); x.fillStyle = "#9fb0c2"; x.font = `300 22px ${SANS}`; x.fillText(role.split(" · ")[0], X + ww/2, Y + 408);
					x.textAlign = "left";
				});
			}
		});
	}
	drawLap();

	// le bloqueur d'écriture et le disque du poste zéro
	const blk = new THREE.Group(); blk.position.set(-1.6, 0, -4.2); scene.add(blk);
	box(4, 1.1, 2.6, "#c9a227", 0, 0, 0, blk);
	{ const t = canvasTex(400, 260, (x, w, h) => { x.fillStyle = "#e3c45a"; x.fillRect(0, 0, w, h); x.fillStyle = NAVY; x.font = `700 40px ${SANS}`; x.textAlign = "center"; x.fillText("BLOQUEUR", w/2, 70); x.fillText("D'ÉCRITURE", w/2, 118); x.font = `700 28px ${SANS}`; x.fillStyle = RED; x.fillText("LECTURE SEULE", w/2, 176); });
		const f = mesh(G(new THREE.PlaneGeometry(3.6, 2.3)), new THREE.MeshBasicMaterial({ map:t }), 0, 1.12, 0, blk); f.rotation.x = -Math.PI/2; }
	const blkBtn = cyl(.55, .55, .35, "#b3261e", 1.3, 1.1, .7, blk);
	const blkLed = mesh(G(new THREE.SphereGeometry(.16, 10, 8)), new THREE.MeshStandardMaterial({ color:"#333", emissive:"#000" }), -1.5, 1.2, .9, blk);
	const blkHit = new THREE.Mesh(G(new THREE.BoxGeometry(5, 3, 3.6)), hitM); blkHit.position.y = .8; blk.add(blkHit);
	const disk = new THREE.Group(); scene.add(disk); disk.visible = false;
	box(2.4, .4, 3.4, "#3b4048", 0, 0, 0, disk);
	{ const t = canvasTex(300, 420, (x, w, h) => { x.fillStyle = "#f2f2f2"; x.fillRect(0, 0, w, h); x.fillStyle = NAVY; x.font = `700 46px ${SANS}`; x.textAlign = "center"; x.fillText("SSD", w/2, 80); x.font = `700 34px ${SANS}`; x.fillText("512 Go", w/2, 140); x.fillStyle = RED; x.font = `700 30px ${SANS}`; x.fillText("PC-COMPTA-01", w/2, 250); x.fillStyle = GREY; x.font = `300 26px ${SANS}`; x.fillText("poste zéro", w/2, 300); });
		const f = mesh(G(new THREE.PlaneGeometry(2.1, 3)), new THREE.MeshBasicMaterial({ map:t }), 0, .41, 0, disk); f.rotation.x = -Math.PI/2; }
	const diskHit = new THREE.Mesh(G(new THREE.BoxGeometry(3.6, 2, 4.4)), hitM); disk.add(diskHit);
	const DISK0 = new THREE.Vector3(-5.5, .25, 2.2);

	// la loupe
	const loupe = new THREE.Group(); scene.add(loupe); loupe.visible = false;
	mesh(G(new THREE.TorusGeometry(1.25, .14, 12, 40)), M("#2b2f36", { metalness:.6, roughness:.3 }), 0, 0, 0, loupe).rotation.x = Math.PI/2;
	{ const h = mesh(G(new THREE.CylinderGeometry(.22, .26, 2.6, 12)), M("#5a3a22"), 1.9, 0, 1.9, loupe); h.rotation.order = "YXZ"; h.rotation.set(Math.PI/2, Math.PI/4, 0); }
	const loupeHit = new THREE.Mesh(G(new THREE.CylinderGeometry(2.2, 2.2, 1.2, 16)), hitM); loupe.add(loupeHit);

	// les deux tampons de l'annuaire
	function stampObj(col, txt, x, z){
		const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); g.visible = false;
		cyl(1.1, 1.1, .5, col, 0, 0, 0, g); cyl(.35, .45, 1.6, "#4a3424", 0, .5, 0, g); mesh(G(new THREE.SphereGeometry(.65, 14, 10)), "#4a3424", 0, 2.4, 0, g);
		g.scale.setScalar(.72);
		const l = label(txt, { size:.034, bg:col, fg:"#fff" }); l.position.set(0, .4, 2.2); g.add(l);
		const hit = new THREE.Mesh(G(new THREE.CylinderGeometry(1.8, 1.8, 4.4, 12)), hitM); hit.position.y = 1.6; g.add(hit);
		return { g, hit, col, txt, home:g.position.clone() };
	}
	const STAMPS = { off:stampObj("#b3261e", "DÉSACTIVER", 12.5, 1.2), mfa:stampObj("#1f5fa8", "MFA + NOUVEAU MDP", 12.5, 5.6) };

	/* --- le mobilier (modeles/mobilier.glb, Kenney CC0) : il arrive après la scène, le jeu n'en dépend pas --- */
	modele("modeles/mobilier.glb").then(gl => {
		if(closed) return;
		const put = (n, o) => meuble(gl, n, { parent:scene, ...o });
		const tone = col => m => { const hsl = {}; m.color.getHSL(hsl); if(hsl.s < .25) return m; const c = m.clone(); c.color.set(col); return c; };
		for(const [dx, dz] of Object.values(DESKS)){ put("chairDesk", { h:11, x:dx, y:FY, z:dz + 5, ry:Math.PI, tint:tone("#2a3346") }); put("computerKeyboard", { w:4, x:dx, y:FY + 7.9, z:dz + 1.2 }); }
		put("chairDesk", { h:12, x:-4, y:FY, z:10.5, ry:Math.PI, tint:tone("#2a3346") }); put("chairDesk", { h:12, x:6, y:FY, z:10.5, ry:Math.PI, tint:tone("#2a3346") });
		put("pottedPlant", { h:13, x:40, y:FY, z:-60 }); put("pottedPlant", { h:11, x:-62, y:FY, z:-60 });
		put("kitchenFridgeLarge", { h:18, x:52, y:FY, z:-62 }); put("coatRackStanding", { h:17, x:34, y:FY, z:-12 });
		put("cardboardBoxClosed", { w:5, x:-34, y:FY, z:-6, ry:.4 }); put("trashcan", { h:4, x:-17, y:FY, z:5 });
	}).catch(() => {});

	/* ================= les pièces de papier ================= */
	const docs = {};
	function makeDoc(id, w, h, draw, o = {}){
		const k = o.px || PXU;
		const c = document.createElement("canvas"); c.width = Math.round(w*k); c.height = Math.round(h*k);
		const x = c.getContext("2d"), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = W.renderer.capabilities.getMaxAnisotropy();
		const g = new THREE.Group(); scene.add(g);
		if(!o.film) mesh(G(new THREE.BoxGeometry(w, .06, h)), M("#efece4"), 0, .03, 0, g);
		const face = new THREE.Mesh(G(new THREE.PlaneGeometry(w, h)), new THREE.MeshBasicMaterial({ map:t, toneMapped:false, transparent:!!o.film })); face.rotation.x = -Math.PI/2; face.position.y = .065; g.add(face);
		if(o.film) face.renderOrder = 5;
		G(face.material);
		const D = { id, g, face, c, x, t, w, h, W:c.width, H:c.height, zones:{}, dirty:true, draw, film:o.film, k };
		docs[id] = D; g.visible = false;
		return D;
	}
	function redraw(D){
		const x = D.x; D.zones = {};
		x.save();
		if(D.film){ x.clearRect(0, 0, D.W, D.H); x.fillStyle = "rgba(255,250,230,.42)"; x.fillRect(0, 0, D.W, D.H); }
		else { x.fillStyle = "#fbfaf6"; x.fillRect(0, 0, D.W, D.H); }
		D.draw(x, D); x.restore();
		D.t.needsUpdate = true; D.dirty = false;
	}
	function txt(x, s, X, Y, size, o = {}){ x.font = `${o.i ? "italic " : ""}${o.w || 300} ${size}px ${o.mono ? MONO : o.serif ? SERIF : SANS}`; x.fillStyle = o.c || INK; x.textAlign = o.a || "left"; x.textBaseline = "alphabetic"; x.fillText(s, X, Y); return x.measureText(s).width; }
	function head(x, D, k, title){ x.fillStyle = NAVY; x.fillRect(0, 0, D.W, 12); txt(x, k, 34, 64, 24, { w:700, c:DGOLD }); txt(x, title, 34, 110, 40, { serif:true, c:NAVY }); }
	const inZ = (z, p) => z && p.x >= z[0] && p.x <= z[0] + z[2] && p.y >= z[1] && p.y <= z[1] + z[3];

	/* --- 1 · les deux empreintes --- */
	const HASH = "9f2c 41ab 77e0 d3c5 08b1 6fa2 e94d 5c13 2a7e b806 f15d 3390 c4e8 71af 0d26 be5b";
	const HS = { aligned:false, sealed:false };
	const H1 = makeDoc("H1", 6.6, 1.3, (x, D) => {
		txt(x, "EMPREINTE SHA-256 · DISQUE D'ORIGINE (lue par le bloqueur)", 30, 52, 24, { w:700, c:DGOLD });
		txt(x, HASH.slice(0, 39), 30, 150, 44, { mono:true, w:700, c:NAVY }); txt(x, HASH.slice(40), 30, 212, 44, { mono:true, w:700, c:NAVY });
		D.cross = [30, 150];
		if(HS.aligned){ x.strokeStyle = GREEN; x.lineWidth = 5; x.strokeRect(18, 104, D.W - 36, 130); }
	});
	const H2 = makeDoc("H2", 6.6, 1.0, (x, D) => {
		txt(x, "COPIE · image disque", 30, 44, 24, { w:700, c:RED });
		txt(x, HASH.slice(0, 39), 30, 140, 44, { mono:true, w:700, c:RED }); txt(x, HASH.slice(40), 30, 202, 44, { mono:true, w:700, c:RED });
		D.cross = [30, 140];
	}, { film:true });
	H1.cross = [30, 150]; H2.cross = [30, 140];      // les repères existent avant le premier dessin

	/* --- 2 · le ruban des journaux --- */
	const RL = { cur:"enc", hl:{} };
	const R = makeDoc("R", 7.2, 8.6, (x, D) => {
		head(x, D, "JOURNAUX CROISÉS · VPN, ANNUAIRE, PROXY, MESSAGERIE", "Du vendredi au lundi matin");
		const top = 150, rh = (D.H - top - 20)/LOGS.length;
		D.rows = {};
		LOGS.forEach((L, i) => {
			const y = top + i*rh, inChain = S.chain.includes(L.id) || L.id === "enc", cur = RL.cur === L.id;
			x.fillStyle = cur ? "#fff1cc" : inChain ? "#fdf6e4" : i % 2 ? "#f3f1ea" : "#fbfaf6"; x.fillRect(0, y, D.W, rh);
			x.fillStyle = "#e1ddd2"; x.fillRect(0, y + rh - 2, D.W, 2);
			D.rows[L.id] = [0, y, D.W, rh];
			const hot = RL.hl[L.id] || [];
			let X = 110;
			X += txt(x, L.d, X, y + 66, 46, { w:700, c:NAVY }) + 30;
			X += txt(x, L.src, X, y + 66, 36, { c:GREY }) + 30;
			for(const v of [L.acc, L.ip]){ if(!v) continue; const wv = txt(x, v, X, y + 66, 42, { mono:true, w:700, c:hot.includes(v) ? RED : INK }); if(hot.includes(v)){ x.fillStyle = RED; x.fillRect(X, y + 76, wv, 5); } X += wv + 30; }
			let ev = L.ev; txt(x, ev, 110, y + 138, 40, { c:INK });
			if(L.extra && hot.includes(L.extra)){ x.font = `300 40px ${SANS}`; const a = x.measureText("Compte ").width, b = x.measureText(L.extra).width; x.fillStyle = RED; x.fillRect(110 + a, y + 148, b, 5); }
			// la punaise
			if(inChain){ x.fillStyle = RED; x.beginPath(); x.arc(56, y + rh/2, 16, 0, 7); x.fill(); x.fillStyle = "#fff"; x.beginPath(); x.arc(51, y + rh/2 - 5, 5, 0, 7); x.fill(); }
			else { x.strokeStyle = "#c9c3b4"; x.lineWidth = 3; x.beginPath(); x.arc(56, y + rh/2, 12, 0, 7); x.stroke(); }
		});
		// le fil rouge, d'une punaise à l'autre
		const pts = ["enc", ...S.chain].map(id => { const r = D.rows[id]; return [56, r[1] + r[3]/2]; });
		x.strokeStyle = RED; x.lineWidth = 6; x.lineJoin = "round";
		for(let i = 1; i < pts.length; i++){ const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; x.beginPath(); x.moveTo(x0, y0); x.bezierCurveTo(x0 - 40 - i*6, y0, x1 - 40 - i*6, y1, x1, y1); x.stroke(); }
	});

	/* --- 3 · le mail et le post public, sous la loupe --- */
	const LP = { M:null, L:null };
	function lensDraw(x, D, base, under){
		base(x, D);
		const l = LP[D.id]; if(!l) return;
		x.save(); x.beginPath(); x.arc(l.x, l.y, l.r, 0, 7); x.clip();
		x.fillStyle = "#fffbe8"; x.fillRect(l.x - l.r, l.y - l.r, l.r*2, l.r*2);
		base(x, D, true); under(x, D);
		x.restore();
		x.strokeStyle = "rgba(43,47,54,.5)"; x.lineWidth = 6; x.beginPath(); x.arc(l.x, l.y, l.r, 0, 7); x.stroke();
	}
	const Mm = makeDoc("M", 5.8, 4.6, (x, D) => lensDraw(x, D, (x, D, ghost) => {
		x.fillStyle = "#f0f2f5"; x.fillRect(0, 0, D.W, 120); x.fillStyle = "#fff"; x.fillRect(0, 120, D.W, D.H - 120);
		txt(x, "Boîte de réception · s.lefebvre@verlinde.fr", 30, 44, 24, { w:700, c:GREY });
		txt(x, "Facture DHL en attente – action requise", 30, 96, 34, { w:700, c:INK });
		txt(x, "De :", 30, 176, 28, { c:GREY }); txt(x, "DHL Express", 100, 176, 30, { w:700, c:"#d40511" });
		D.zones.from = [90, 140, 520, 56];
		txt(x, "ven. 7 nov., 16:47", D.W - 30, 176, 24, { c:LIGHT, a:"right" });
		txt(x, "Bonjour Sandrine,", 30, 260, 30, { c:INK });
		txt(x, "et bienvenue au service comptable de Verlinde !", 30, 304, 30, { c:INK });
		D.zones.perso = [24, 226, 760, 96];
		txt(x, "Une facture de 1 284,60 € est en attente de règlement.", 30, 366, 28, { c:INK });
		txt(x, "Merci de la valider avant 17 h pour éviter des frais.", 30, 406, 28, { c:INK });
		x.fillStyle = "#ffcc00"; x.beginPath(); x.roundRect(30, 450, 380, 76, 8); x.fill(); txt(x, "Voir la facture", 220, 500, 32, { w:700, c:"#d40511", a:"center" });
		D.zones.link = [24, 440, 400, 96];
		txt(x, "DHL Express France · service facturation", 30, 600, 22, { c:LIGHT });
		for(const k of S.clues) if(D.zones[k]){ const z = D.zones[k]; x.strokeStyle = RED; x.lineWidth = 5; x.beginPath(); x.ellipse(z[0] + z[2]/2, z[1] + z[3]/2, z[2]/2 + 14, z[3]/2 + 10, 0, 0, 7); x.stroke(); }
		if(S.clues.has("from")) txt(x, "facturation@dhl-express-suivi.co", 30, 214, 24, { mono:true, w:700, c:RED });
		if(S.clues.has("link")) txt(x, "→ microsoft-verlinde-login.com", 430, 498, 24, { mono:true, w:700, c:RED });
		if(S.clues.has("perso")) txt(x, "Comment le savent-ils ?", D.W - 30, 340, 24, { i:true, w:700, c:RED, a:"right" });
	}, (x, D) => {
		txt(x, "<facturation@dhl-express-suivi.co>", 100, 214, 26, { mono:true, w:700, c:RED });
		txt(x, "https://microsoft-verlinde-login.com/dhl", 30, 560, 26, { mono:true, w:700, c:RED });
		x.fillStyle = "rgba(255,214,0,.45)"; x.fillRect(24, 226, 760, 96);
	}));
	const Ll = makeDoc("L", 4.2, 4.6, (x, D) => lensDraw(x, D, (x, D) => {
		x.fillStyle = "#fff"; x.fillRect(0, 0, D.W, D.H);
		x.fillStyle = "#0a66c2"; x.fillRect(0, 0, D.W, 70); txt(x, "Réseau social pro · page publique", 26, 46, 24, { w:700, c:"#fff" });
		x.fillStyle = NAVY; x.beginPath(); x.arc(70, 140, 40, 0, 7); x.fill(); txt(x, "TV", 70, 152, 30, { w:700, c:"#fff", a:"center" });
		txt(x, "Transports Verlinde", 130, 132, 30, { w:700 }); txt(x, "3 nov. · 1 240 vues", 130, 168, 22, { c:LIGHT });
		txt(x, "Bienvenue à Sandrine Lefebvre,", 26, 250, 30, { c:INK });
		txt(x, "notre nouvelle comptable ! 🎉", 26, 292, 30, { c:INK });
		D.zones.post = [20, 214, 520, 96];
		txt(x, "Écrivez-lui : prenom.nom@verlinde.fr", 26, 352, 26, { c:INK });
		x.fillStyle = "#e9eef3"; x.fillRect(26, 390, D.W - 52, 280); txt(x, "[photo de l'équipe au dépôt]", D.W/2, 540, 24, { c:LIGHT, a:"center" });
		txt(x, "👍 86   💬 12", 26, 730, 24, { c:GREY });
		D.zones.mailfmt = [20, 320, 520, 50];
		for(const k of S.clues) if(D.zones[k]){ const z = D.zones[k]; x.strokeStyle = RED; x.lineWidth = 5; x.beginPath(); x.ellipse(z[0] + z[2]/2, z[1] + z[3]/2, z[2]/2 + 12, z[3]/2 + 10, 0, 0, 7); x.stroke(); }
		if(S.clues.has("post")) txt(x, "Publié 4 jours avant le mail", D.W - 26, 200, 22, { i:true, w:700, c:RED, a:"right" });
	}, (x, D) => {
		x.fillStyle = "rgba(255,214,0,.45)"; x.fillRect(20, 214, 520, 96);
		txt(x, "public · visible sans compte", D.W - 26, 200, 22, { w:700, c:RED, a:"right" });
	}));
	const CLUES = { from:["M", "Le vrai expéditeur : un domaine qui imite DHL (dhl-express-suivi.co)."], link:["M", "Le vrai lien : une fausse page de connexion Microsoft, au nom de Verlinde."], perso:["M", "Le mail sait que Sandrine vient d'arriver : il a été écrit pour elle."], post:["L", "Le post public du 3 novembre : nom, poste, date d'arrivée, et le format des adresses."] };

	/* --- 4 · l'annuaire --- */
	const Aa = makeDoc("A", 7.4, 6.2, (x, D) => {
		head(x, D, "ANNUAIRE · COMPTES DU DOMAINE VERLINDE", "Qui garde ses accès ?");
		const top = 150, rh = (D.H - top - 16)/ACCOUNTS.length; D.rows = {};
		ACCOUNTS.forEach((A, i) => {
			const y = top + i*rh; x.fillStyle = i % 2 ? "#f3f1ea" : "#fbfaf6"; x.fillRect(0, y, D.W, rh); D.rows[A.k] = [0, y, D.W, rh];
			txt(x, A.k, 30, y + 48, 32, { mono:true, w:700, c:NAVY }); txt(x, A.role, 30, y + 92, 25, { c:GREY });
			txt(x, A.grp, 560, y + 48, 26, { w:700, c:A.grp.startsWith("Admins") ? RED : INK }); txt(x, "créé " + A.made, 560, y + 92, 24, { c:GREY });
			txt(x, "MFA " + A.mfa, 1000, y + 48, 26, { w:700, c:A.mfa === "non" ? RED : GREY }); txt(x, A.last, 1000, y + 92, 24, { c:GREY });
			const s = S.stamps[A.k];
			if(s){ x.save(); x.translate(D.W - 210, y + rh/2); x.rotate(-.08); x.strokeStyle = x.fillStyle = s === "off" ? "#b3261e" : "#1f5fa8"; x.lineWidth = 5; x.globalAlpha = .85;
				x.strokeRect(-150, -36, 300, 72); x.font = `700 ${s === "off" ? 34 : 26}px ${SANS}`; x.textAlign = "center"; x.fillText(s === "off" ? "DÉSACTIVÉ" : "MFA + NOUVEAU MDP", 0, 12); x.restore(); }
		});
	});

	/* --- 5 · les flux du pare-feu (redessinés en direct) --- */
	const FW = { t:0, path:null, flash:{} };
	const Ff = makeDoc("F", 7.4, 5.4, (x, D) => {
		head(x, D, "PARE-FEU · FLUX EN DIRECT", "Tranche les flux de l'attaquant");
		const lan = [40, 0, 240, 0]; const top = 170, rh = (D.H - top - 30)/FLOWS.length;
		lan[1] = top + 20; lan[3] = D.H - top - 60;
		x.fillStyle = NAVY; x.beginPath(); x.roundRect(lan[0], lan[1], lan[2], lan[3], 12); x.fill();
		txt(x, "RÉSEAU", lan[0] + lan[2]/2, lan[1] + lan[3]/2 - 10, 30, { w:700, c:"#fff", a:"center" }); txt(x, "VERLINDE", lan[0] + lan[2]/2, lan[1] + lan[3]/2 + 30, 30, { w:700, c:"#fff", a:"center" });
		D.lines = {};
		FLOWS.forEach((f, i) => {
			const yc = top + i*rh + rh/2, x0 = lan[0] + lan[2], y0 = lan[1] + 30 + i*(lan[3] - 60)/(FLOWS.length - 1), x1 = 700;
			D.lines[f.k] = [x0, y0, x1, yc];
			const cut = S.cuts.has(f.k), fl = FW.flash[f.k] > 0;
			x.strokeStyle = cut ? "#d7d2c6" : fl ? RED : "#9aa6b4"; x.lineWidth = cut ? 4 : 6; x.setLineDash(cut ? [12, 10] : []);
			x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, yc); x.stroke(); x.setLineDash([]);
			if(!cut){
				const dots = [];
				if(f.beacon){ const ph = (FW.t % 1.2)/1.2; if(ph < .6) dots.push(ph/.6); }
				else { const n = Math.round(f.rate*1.6); for(let j = 0; j < n; j++){ let ph = (FW.t*(.35 + f.rate*.05) + j/n + i*.13) % 1; if(f.burst && Math.floor(FW.t*.8 + j) % 3) continue; dots.push(ph); } }
				for(let ph of dots){ if(f.inbound) ph = 1 - ph; const px = x0 + (x1 - x0)*ph, py = y0 + (yc - y0)*ph; x.fillStyle = f.inbound ? "#7b4fb8" : GOLD; x.beginPath(); x.arc(px, py, 11, 0, 7); x.fill(); }
			} else { const mx = (x0 + x1)/2, my = (y0 + yc)/2; x.strokeStyle = RED; x.lineWidth = 7; x.beginPath(); x.moveTo(mx - 22, my - 22); x.lineTo(mx + 22, my + 22); x.moveTo(mx + 22, my - 22); x.lineTo(mx - 22, my + 22); x.stroke(); }
			x.fillStyle = cut ? "#efece4" : "#fff"; x.strokeStyle = f.inbound ? "#7b4fb8" : "#c9c3b4"; x.lineWidth = 3; x.beginPath(); x.roundRect(x1 + 10, yc - 42, D.W - x1 - 40, 84, 10); x.fill(); x.stroke();
			txt(x, (f.inbound ? "⇠ " : "") + f.n, x1 + 28, yc - 6, 27, { mono:true, w:700, c:cut ? LIGHT : INK });
			txt(x, f.s, x1 + 28, yc + 28, 22, { c:GREY });
		});
		if(FW.path && FW.path.length > 1){ x.strokeStyle = "rgba(198,40,40,.75)"; x.lineWidth = 10; x.lineCap = "round"; x.beginPath(); FW.path.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); }
	}, { px:180 });

	/* --- 6 · l'extranet et le code --- */
	const XT = { id:OWN, fixed:false, hint:false };
	const Xx = makeDoc("X", 6.4, 4.0, (x, D) => {
		x.fillStyle = "#e8ebef"; x.fillRect(0, 0, D.W, 110); x.fillStyle = "#fff"; x.beginPath(); x.roundRect(24, 24, D.W - 48, 64, 32); x.fill();
		const pre = "suivi.verlinde.fr/api/colis?client=";
		const w0 = txt(x, "🔒 " + pre, 50, 68, 30, { mono:true, c:GREY });
		x.fillStyle = "#fff1cc"; x.strokeStyle = GOLD; x.lineWidth = 4; x.beginPath(); x.roundRect(50 + w0 - 4, 30, 140, 54, 8); x.fill(); x.stroke();
		txt(x, String(XT.id), 50 + w0 + 66, 70, 34, { mono:true, w:700, c:NAVY, a:"center" });
		txt(x, "▲", 50 + w0 + 66, 26, 20, { c:GOLD, a:"center" }); txt(x, "▼", 50 + w0 + 66, 106, 20, { c:GOLD, a:"center" });
		D.zones.id = [50 + w0 - 40, 0, 220, 130];
		txt(x, "Connecté·e : compte de test de la Brasserie du Vieux-Lille (client " + OWN + ")", 40, 160, 24, { c:GREY });
		const c = CLIENTS[XT.id];
		if(XT.fixed && XT.id !== OWN){ x.fillStyle = "#fdecea"; x.fillRect(30, 200, D.W - 60, D.H - 230); txt(x, "403 · Accès refusé", D.W/2, 420, 56, { w:700, c:RED, a:"center" }); txt(x, "Ce client n'est pas le vôtre.", D.W/2, 480, 30, { c:GREY, a:"center" }); return; }
		if(!c){ txt(x, "404 · client inconnu", 40, 300, 40, { w:700, c:GREY }); return; }
		const mine = XT.id === OWN;
		x.fillStyle = mine ? "#f2f8f3" : "#fdecea"; x.fillRect(30, 196, D.W - 60, D.H - 226);
		txt(x, c[0], 50, 262, 40, { w:700, c:mine ? NAVY : RED }); txt(x, c[1] + " · tél. " + c[2], 50, 310, 28, { c:INK });
		for(let i = 0; i < Math.min(4, c[3]); i++) txt(x, `Colis VRL-${(XT.id*37 + i*911) % 90000 + 10000} · ${["livré", "en tournée", "au dépôt", "livré"][i]} · ${["12 kg", "3 kg", "48 kg", "7 kg"][i]}`, 50, 372 + i*50, 27, { mono:true, c:INK });
		if(!mine) txt(x, "Ce ne sont pas tes colis.", D.W - 50, 262, 28, { i:true, w:700, c:RED, a:"right" });
	});
	const CODE = [
		["@PostMapping(\"/login\")", 0], ["public Session login(String email, String mdp) {", 0], ["SLOT:A", 1], ["return auth.verifier(email, mdp);", 1], ["}", 0], ["", 0],
		["@GetMapping(\"/api/colis\")", 0], ["public List<Colis> colis(@RequestParam int client,", 0], ["                         Session s) {", 0], ["SLOT:B", 1], ["return depot.colisDuClient(client);", 1], ["SLOT:C", 1], ["}", 0]
	];
	const GUARD = "if (client != s.client()) throw new Interdit(403);";
	const Cc = makeDoc("C", 7.0, 4.9, (x, D) => {
		x.fillStyle = "#1e2430"; x.fillRect(0, 0, D.W, D.H);
		txt(x, "ColisController.java · extranet de suivi", 30, 54, 34, { w:700, c:"#8fa3b8" });
		const lh = (D.H - 80)/CODE.length; D.slots = {};
		CODE.forEach(([s, ind], i) => {
			const y = 80 + i*lh + lh*.72;
			txt(x, String(i + 1).padStart(2, " "), 22, y, 32, { mono:true, c:"#56657a" });
			if(s.startsWith("SLOT:")){
				const k = s.slice(5); D.slots[k] = [100 + ind*60, 80 + i*lh + 6, D.W - 130 - ind*60, lh - 12];
				if(S.slot === k){ txt(x, GUARD, 100 + ind*60, y, 38, { mono:true, w:700, c:"#ffcf6b" }); }
				else { x.strokeStyle = "rgba(203,151,26,.55)"; x.setLineDash([10, 8]); x.lineWidth = 3; x.strokeRect(...D.slots[k]); x.setLineDash([]); const z = D.slots[k]; x.fillStyle = "#cb971a"; x.fillRect(z[0] + z[2] - 64, z[1] + 8, 52, z[3] - 16); txt(x, k, z[0] + z[2] - 38, y, 38, { w:700, c:"#1e2430", a:"center" }); }
				return;
			}
			const col = s.startsWith("@") ? "#c792ea" : s.startsWith("return") ? "#82aaff" : s.startsWith("public") ? "#7fdbca" : "#d6deeb";
			txt(x, s, 100 + ind*60, y, 38, { mono:true, c:col });
		});
	});
	const Kk = makeDoc("K", 6.6, .62, (x, D) => { x.clearRect(0, 0, D.W, D.H); x.fillStyle = "#ffd772"; x.fillRect(0, 0, D.W, D.H); x.strokeStyle = "#cb971a"; x.lineWidth = 8; x.strokeRect(4, 4, D.W - 8, D.H - 8); txt(x, GUARD, 30, 92, 42, { mono:true, w:700, c:"#3b2a00" }); D.cross = [24, 70]; }, { film:true });

	/* --- 7 · les pièces du dossier, pour la cellule de crise --- */
	for(const [id, [t, s]] of Object.entries(PIECES)){
		makeDoc("P" + id, 3.4, 2.2, (x, D) => {
			x.fillStyle = GOLD; x.fillRect(0, 0, D.W, 14);
			x.fillStyle = NAVY; x.beginPath(); x.arc(70, 96, 50, 0, 7); x.fill(); txt(x, id, 70, 114, 52, { w:700, c:"#fff", a:"center" });
			txt(x, t, 140, 118, 64, { serif:true, w:700, c:NAVY });
			const words = s.split(" "); let line = "", y = 222;
			x.font = `300 38px ${SANS}`;
			for(const w of words){ const tl = line ? line + " " + w : w; if(x.measureText(tl).width > D.W - 70){ txt(x, line, 34, y, 38); line = w; y += 50; } else line = tl; }
			if(line) txt(x, line, 34, y, 38);
		});
	}

	/* ================= animations ================= */
	const tweens = new Set();
	const tween = (dur, fn) => P(r => tweens.add({ t:0, dur, fn, r }));
	function moveTo(obj, to, o = {}){
		const from = obj.position.clone(), r0 = obj.rotation.y, r1 = o.ry ?? 0, lift = o.lift ?? 1.4;
		obj.visible = true;
		return tween(o.dur || .55, k => { obj.position.lerpVectors(from, to, k); obj.position.y += lift*4*k*(1 - k); obj.rotation.y = r0 + (r1 - r0)*k; });
	}

	/* ================= le réseau : propagation du rançongiciel ================= */
	const net = { hosts:{}, t:0, spread:0, on:false, srvLost:false, idle:0 };
	function resetNet(){
		net.t = 0; net.spread = 0; net.on = false; net.srvLost = false; net.idle = 0;
		HOSTS.forEach((h, i) => { net.hosts[h.k] = { st:"ok", plugged:true, prog:0, i, saved:false, cut:false }; plugs[i].out = 0; plugs[i].g.position.copy(plugs[i].home); plugs[i].g.rotation.set(0, 0, 0); setCable(plugs[i]); });
		for(const k in DESKS) drawScreen(k);
		drawSwitch(); drawSrv();
	}
	function drawSwitch(){
		swT.redraw((x, w, h) => {
			x.fillStyle = "#3a4048"; x.fillRect(0, 0, w, h);
			x.fillStyle = "#cfd5dc"; x.font = `700 30px ${SANS}`; x.textAlign = "left"; x.fillText("SWITCH 1 · RDC", 30, 48);
			const blink = Math.floor(performance.now()/140) % 2;
			HOSTS.forEach((hh, i) => {
				const H = net.hosts[hh.k], [px, py] = swPx(PORTS[i].x, PORTS[i].y);
				x.fillStyle = "#15181c"; x.fillRect(px - 66, py - 56, 132, 104);
				// le voyant : vert fixe (trafic normal), orange qui s'affole (le poste chiffre et contamine), éteint (débranché)
				let led = "#2fd06a"; if(!H.plugged) led = "#3a3f45"; else if(H.st !== "ok") led = blink ? "#ffae1a" : "#5a3a00";
				x.fillStyle = led; x.beginPath(); x.arc(px + 92, py - 34, 16, 0, 7); x.fill();
				if(H.plugged && H.st !== "ok"){ x.fillStyle = "rgba(255,174,26,.25)"; x.beginPath(); x.arc(px + 92, py - 34, 30, 0, 7); x.fill(); }
				// l'étiquette de brassage : elle rougit quand le poste affiche la rançon
				const bg = H.st === "red" ? "#c62828" : H.st === "enc" ? "#e8890c" : H.plugged ? "#f4f1e6" : "#8a8f96";
				x.fillStyle = bg; x.beginPath(); x.roundRect(px - 100, py + 66, 200, 64, 8); x.fill();
				x.fillStyle = H.st === "ok" && H.plugged ? NAVY : "#fff"; x.font = `700 ${hh.n.length > 8 ? 30 : 34}px ${SANS}`; x.textAlign = "center"; x.fillText(hh.n, px, py + 110);
			});
		});
	}
	function drawSrv(){
		srvT.redraw((x, w, h) => {
			x.fillStyle = "#2a2e35"; x.fillRect(0, 0, w, h);
			for(let i = 0; i < 3; i++){ x.fillStyle = "#1a1d22"; x.fillRect(20, 20 + i*90, w - 40, 76); }
			const H = net.hosts.srv, lost = H && H.st === "red";
			x.fillStyle = "#e8eef5"; x.font = `700 40px ${SANS}`; x.textAlign = "left"; x.fillText("SRV-FACT · facturation et paie", 50, 86);
			x.fillStyle = lost ? "#ff4d4d" : H && H.st === "enc" ? ORANGE : "#2fd06a"; x.font = `700 34px ${MONO}`;
			x.fillText(lost ? "CHIFFRÉ" : H && H.st === "enc" ? "chiffrement " + Math.round(H.prog*100) + " %" : H && !H.plugged ? "isolé · intact" : "en service", 50, 176);
			for(let i = 0; i < 8; i++){ x.fillStyle = i % 3 ? "#2fd06a" : "#1e6fdc"; x.beginPath(); x.arc(w - 60 - i*36, 240, 9, 0, 7); x.fill(); }
		});
	}
	function infect(k){ const H = net.hosts[k]; H.st = "enc"; H.prog = 0; drawScreen(k); drawSwitch(); drawSrv(); }
	let lastShout = 0;
	function shout(s){ shoutEl.textContent = s; shoutEl.classList.remove("on"); void shoutEl.offsetWidth; shoutEl.classList.add("on"); lastShout = performance.now(); }
	function netTick(dt){
		if(!net.on) return;
		net.t += dt; net.idle += dt;
		for(const [k, H] of Object.entries(net.hosts)){
			if(H.st !== "enc") continue;
			H.prog = Math.min(1, H.prog + dt/(k === "srv" ? ENC_SRV : ENC));
			if(H.prog >= 1){
				H.st = "red"; play("alarm");
				const name = HOSTS.find(z => z.k === k).n;
				if(k === "srv"){ net.srvLost = true; shout("Le serveur de facturation est chiffré !"); }
				else shout(`${name} : « Mon écran est devenu rouge ! »`);
				drawSwitch(); drawSrv();
			}
			if(SCR[k]) drawScreen(k); else drawSrv();
		}
		net.spread += dt;
		if(net.spread >= SPREAD){
			net.spread = 0;
			const src = Object.entries(net.hosts).filter(([, H]) => H.plugged && H.st === "red");
			const tgt = Object.keys(net.hosts).filter(k => net.hosts[k].plugged && net.hosts[k].st === "ok" && (k !== "srv" || net.t > 12));
			if(src.length && tgt.length){
				const pick = tgt.includes("srv") && Math.random() < .45 ? "srv" : tgt.filter(k => k !== "srv")[Math.floor(Math.random()*tgt.filter(k => k !== "srv").length)] || tgt[0];
				infect(pick); play("bad");
			}
		}
		if(Math.floor(net.t*7) !== Math.floor((net.t - dt)*7)) drawSwitch();
	}

	/* ================= la boucle ================= */
	W.onFrame(tick);
	function tick(now, dt){
		if(!isFinite(camera.position.x + W.controls.target.x)){ camera.position.set(0, 30, 12); W.controls.target.set(0, 0, 0); W.resize(); refit(); }
		for(const tw of [...tweens]){ tw.t += dt; const k = Math.min(1, tw.t/tw.dur); tw.fn(W.ease(k)); if(k >= 1){ tweens.delete(tw); tw.r(); } }
		netTick(dt);
		plugs.forEach(p => { if(p.out > 0 && p.out < 1) setCable(p); });
		if(Ff.g.visible && S.step === "parefeu"){ FW.t += dt; for(const k in FW.flash) FW.flash[k] = Math.max(0, FW.flash[k] - dt); Ff.dirty = true; }
		for(const D of Object.values(docs)) if(D.dirty && D.g.visible) redraw(D);
		blkLed.material.emissive.set(LAP.mode === "copy" && LAP.k < 1 && holdOn ? (Math.floor(now/150) % 2 ? "#ffae1a" : "#552f00") : LAP.k >= 1 && LAP.mode === "copy" ? "#2fd06a" : "#000000");
	}
	let holdOn = false;

	/* ================= cadrer la caméra ================= */
	let lastFit = null, fitTop = 0;
	function area(){
		const vw = innerWidth, vh = innerHeight, mob = MOB(), d = mob ? Math.min(vh*.55, note.offsetHeight + 8) : 0;
		const mb = msg.innerHTML ? msg.getBoundingClientRect().bottom : 0;
		const top = Math.max(mob ? 150 : 110, mb + 10);
		return { top, aw:mob ? vw - 12 : vw - 330 - 40, ah:(mob ? vh - d : vh) - top - (mob ? 8 : 24) };
	}
	function fit(cx, cz, w, h, polar = .1, dur = 1){
		lastFit = [cx, cz, w, h, polar]; lastFront = null; lastView = null;
		const vh = innerHeight, mob = MOB(), th = Math.tan(camera.fov*Math.PI/360);
		const d = mob ? Math.min(vh*.55, note.offsetHeight + 8) : 0, fullH = vh + d;
		const { top, aw, ah } = area(); fitTop = top;
		const Dd = fullH/(2*th)*Math.max(w/aw, h/ah);
		const visC = (mob ? vh - d : vh)/2, want = top + ah/2, wpp = 2*Dd*th/fullH;
		const k = camera.aspect < 1 ? Math.min(3.6, 1.1/camera.aspect) : 1;
		W.fly(new THREE.Vector3(cx, 0, cz - (want - visC)*wpp*Math.cos(polar)), Dd/k, polar, 0, dur);
	}
	let lastView = null, lastFront = null;
	const view = (t, dist, polar, az, dur = 1.2) => { lastFit = null; lastFront = null; lastView = [t, dist, polar, az]; W.fly(t, dist, polar, az, dur); };
	function fitFront(cx, cy, cz, w, h, dur = 1.4){
		const vh = innerHeight, mob = MOB(), th = Math.tan(camera.fov*Math.PI/360);
		const d = mob ? Math.min(vh*.55, note.offsetHeight + 8) : 0, fullH = vh + d;
		const { top, aw, ah } = area();
		const Dd = fullH/(2*th)*Math.max(w/aw, h/ah);
		const visC = (mob ? vh - d : vh)/2, want = top + ah/2, wpp = 2*Dd*th/fullH;
		const k = camera.aspect < 1 ? Math.min(3.6, 1.1/camera.aspect) : 1;
		view(new THREE.Vector3(cx, cy + (want - visC)*wpp, cz), Dd/k, 1.5, 0, dur);
		lastFront = [cx, cy, cz, w, h];
	}
	function refit(){ if(lastFit) fit(...lastFit, .35); else if(lastFront) fitFront(...lastFront, .35); else if(lastView) W.fly(...lastView, .35); }
	addEventListener("resize", refit);
	noteHd.addEventListener("click", () => { if(!MOB()) return; note.classList.toggle("open"); play("pop"); setTimeout(refit, 60); });

	/* ================= poser des pièces sur la table ================= */
	const PILE = new THREE.Vector3(-13, 0, 5);
	let onDesk = [];
	function hideDocs(){ for(const D of Object.values(docs)){ D.g.visible = false; D.g.scale.setScalar(1); D.g.rotation.set(0, 0, 0); } onDesk = []; }
	async function lay(ids, o = {}){
		const gap = .45, list = ids.map(i => docs[i]), { aw, ah } = area();
		const rowW = list.reduce((s, D) => s + D.w, 0) + gap*(list.length - 1), rowH = Math.max(...list.map(D => D.h));
		const colW = Math.max(...list.map(D => D.w)), colH = list.reduce((s, D) => s + D.h, 0) + gap*(list.length - 1);
		const tall = o.tall ?? (Math.min(aw/colW, ah/colH) > Math.min(aw/rowW, ah/rowH));
		for(const D of onDesk) if(!ids.includes(D.id)) D.g.visible = false;
		const tw = tall ? colW : rowW, th = tall ? colH : rowH;
		const cz = o.cz ?? 1.2, cx = o.cx ?? -2;
		let cur = tall ? cz - th/2 : cx - tw/2;
		const moves = list.map((D, i) => {
			let p;
			if(tall){ p = new THREE.Vector3(cx, .1 + i*.01, cur + D.h/2); cur += D.h + gap; }
			else { p = new THREE.Vector3(cur + D.w/2, .1 + i*.01, cz); cur += D.w + gap; }
			if(!D.g.visible){ D.g.position.copy(PILE).setY(.1); D.g.rotation.set(0, .4, 0); }
			D.dirty = true; D.g.visible = true; D.home = p.clone();
			return moveTo(D.g, p, { ry:0, dur:.6 });
		});
		onDesk = [...new Set([...onDesk, ...list])];
		if(!o.nofit) fit(cx, cz, tw + (o.padW ?? .6), th + .6, o.polar ?? .1);
		await Promise.all(moves);
		return tall;
	}

	/* ================= les gestes ================= */
	const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
	const setRay = e => { const r = cv.getBoundingClientRect(); ndc.set((e.clientX - r.left)/r.width*2 - 1, -(e.clientY - r.top)/r.height*2 + 1); ray.setFromCamera(ndc, camera); };
	function docPt(D){
		const n = new THREE.Vector3(0, 1, 0).applyQuaternion(D.g.getWorldQuaternion(new THREE.Quaternion()));
		const o = D.g.localToWorld(new THREE.Vector3(0, .065, 0));
		const hit = ray.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(n, o), new THREE.Vector3());
		if(!hit) return { x:-1e4, y:-1e4, in:false, w:null };
		const l = D.g.worldToLocal(hit.clone());
		const x = (l.x/D.w + .5)*D.W, y = (l.z/D.h + .5)*D.H;
		return { x, y, in:D.g.visible && x >= 0 && x <= D.W && y >= 0 && y <= D.H, w:hit };
	}
	const worldToDoc = (D, p) => { const l = D.g.worldToLocal(p.clone()); return { x:(l.x/D.w + .5)*D.W, y:(l.z/D.h + .5)*D.H, s:D.W/D.w }; };
	const groundPt = y => ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), new THREE.Vector3());
	const hits = o => ray.intersectObject(o, true).length > 0;
	let ptr = null;
	cv.addEventListener("pointerdown", e => {
		if(!input || e.button > 0) return;
		setRay(e); ptr = { x:e.clientX, y:e.clientY, cap:false };
		if(input.down && input.down(e, ptr)){ ptr.cap = true; W.controls.enabled = false; try{ cv.setPointerCapture(e.pointerId); } catch(_){} }
	});
	cv.addEventListener("pointermove", e => { if(!ptr || !ptr.cap || !input) return; setRay(e); input.move && input.move(e, ptr); });
	const endPtr = e => {
		if(!ptr) return;
		const p = ptr; ptr = null; W.controls.enabled = true;
		if(!input) return; setRay(e);
		const moved = Math.hypot(e.clientX - p.x, e.clientY - p.y);
		if(p.cap) input.up && input.up(e, moved, p); else if(moved < 12 && input.tap) input.tap(e);
	};
	cv.addEventListener("pointerup", endPtr); cv.addEventListener("pointercancel", endPtr);
	const guide = guideGeste(root, camera, cv); W.onFrame(guide.update);
	const pin = (D, px, py) => D.g.localToWorld(new THREE.Vector3((px/D.W - .5)*D.w, .1, (py/D.H - .5)*D.h));
	cv.addEventListener("pointerdown", () => guide.hide());
	const task = make => P(res => { const T = make(() => { if(input === T) input = null; res(); }); input = T; });

	/* ================= l'interface ================= */
	let lastSay = null;
	function say(who, html, o = {}){
		if(o.hint){ if(lastSay) render(lastSay.who, lastSay.html, { ...lastSay.o, ko:o.hint }); return; }
		lastSay = { who, html, o }; return render(who, html, o);
	}
	function render(who, html, o){
		const [n, role, ini, col] = PEOPLE[who];
		msg.innerHTML = `<div class="rc-av" style="background:${col}">${ini}</div><div class="rc-mt"><small>${n} <i>· ${role}</i></small><p>${html}</p>
			${o.ko ? `<p class="rc-task ko">${o.ko}</p>` : o.task ? `<p class="rc-task">${o.task}</p>` : ""}
			${o.sand ? `<div class="rc-sand"><i style="animation-duration:${o.sand}s;animation-delay:-${o.t0 ? Math.min(o.sand, (performance.now() - o.t0)/1000).toFixed(2) : 0}s"></i></div>` : ""}
			${o.btn ? `<button class="rc-btn" type="button">${o.btn}</button>` : ""}</div>`;
		msg.classList.remove("pop"); void msg.offsetWidth; msg.classList.add("pop");
		if(lastFit && msg.getBoundingClientRect().bottom + 10 - fitTop > 30) fit(...lastFit, .5);
		if(o.btn) return P(r => { const b = msg.querySelector(".rc-btn"); const go = () => { btnAuto = null; play("pop"); r(); }; b.onclick = go; btnAuto = go; setTimeout(() => b.focus({ preventScroll:true }), 300); });
	}
	const next = (who, html, btn = "Continuer →") => say(who, html, { btn });
	function stage(k, title, time){ guide.hide();
		S.step = k; ev("stage", title); input = null; btnAuto = null; blk.visible = k === "disque";
		root.querySelectorAll(".rc-steps li").forEach(li => { const i = STEPS_UI.findIndex(s => s[0] === li.dataset.s), n = STEPS_UI.findIndex(s => s[0] === k); li.className = i < n ? "done" : i === n ? "now" : ""; });
		S.time = Math.max(time, S.time); showClock();
	}
	const fmt = m => { m = Math.round(m); return `Lun. ${String(Math.floor(m/60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
	function showClock(){
		clockEl.textContent = fmt(Math.min(S.time, T9));
		const left = Math.max(0, Math.min(1, (T9 - S.time)/(T9 - T0)));
		batEl.style.setProperty("--b", Math.round(left*100) + "%"); batEl.classList.toggle("low", left < .2);
		batEl.querySelector("span").textContent = S.time >= T9 ? "La cellule t'attend" : "Cellule de crise 9 h";
	}
	// une erreur coûte 10 minutes de la matinée : la batterie baisse, mais la cellule se tient quand même
	function err(why, k){
		S.errors++; S.lost += 10; S.time += 10; showClock(); play("bad"); ev("err", why);
		if(k) S.errs[k] = (S.errs[k] || 0) + 1;
		lostEl.classList.remove("rc-on"); void lostEl.offsetWidth; lostEl.classList.add("rc-on");
	}
	function learn(...ks){ for(const k of ks) if(!S.learned.includes(k)) S.learned.push(k); }
	const score = (k, v, max) => { S.pts[k] = [Math.max(0, Math.min(max, v)), max]; };
	function gain(id){ S.pieces.add(id); renderNote(); note.classList.remove("flash"); void note.offsetWidth; note.classList.add("flash"); docs["P" + id].dirty = true; }
	function renderNote(){
		const n = S.pieces.size;
		noteHd.innerHTML = `<span class="k">Carnet d'intervention · Transports Verlinde</span><b>Lundi, 6 h 12</b><em>${n} / 7 ▾</em>`;
		noteBd.innerHTML = `<p class="rc-q"><b>Pour</b> la cellule de crise de 9 h · <b>Questions</b> par où sont-ils entrés ? qu'ont-ils pris ? faut-il payer 180 000 € ? que dire à la CNIL ?</p>
			<ul class="rc-pcs">${Object.entries(PIECES).map(([id, [t, s]]) => { const ok = S.pieces.has(id); return `<li class="${ok ? "ok" : ""}"><span>${id}</span><div><b>${t}</b>${ok ? s : "à trouver"}</div></li>`; }).join("")}</ul>`;
	}

	/* ================= 0 · la baie (scène d'ouverture) ================= */
	async function baie(){
		stage("baie", "0 · La baie de brassage", T0);
		hideDocs(); resetNet(); for(const k in DESKS) SCR[k].tag.visible = false; bkTag.visible = false;
		net.hosts.compta.st = "red"; drawScreen("compta"); infect("accueil"); net.hosts.accueil.prog = .3; infect("rh"); net.spread = SPREAD - 1.2;
		play("alarm");
		say("ines", `<b>6 h 12, Transports Verlinde.</b> Les écrans de la compta affichent une demande de rançon, et le rançongiciel saute de poste en poste par le réseau. Tu es devant la baie : coupe-lui la route avant qu'il n'atteigne le <b>serveur de facturation</b>.`, { task:"Arrache le câble de chaque poste qui chiffre : son voyant clignote orange" });
		fitFront(RX, SWY + .6, RF, SWW + 2.4, SWH + 3.4, .01);
		net.on = true;
		let pulling = null, hinted = false;
		await task(done => ({
			down(e){ const P0 = plugs.find(p => p.out === 0 && hits(p.hit)); if(!P0) return false; pulling = { P:P0, x:e.clientX, y:e.clientY }; return true; },
			move(e){
				if(!pulling) return; const d = Math.hypot(e.clientX - pulling.x, e.clientY - pulling.y);
				pulling.P.g.position.z = pulling.P.home.z + Math.min(1, d/40)*.6;
				if(d > 34){ const P0 = pulling.P; pulling = null; pull(P0, done); }
			},
			up(e, moved, p){ if(pulling){ const P0 = pulling.P; pulling.P.g.position.copy(P0.home); pulling = null; if(moved < 12){ say(null, null, { hint:"Attrape la fiche et <b>tire-la vers toi</b> d'un coup de doigt : elle sort de la prise." }); guide.show(P0.g, "down"); } } },
			auto(){ for(const p of plugs){ const H = net.hosts[HOSTS[p.i].k]; if(p.out === 0 && H.st !== "ok") pull(p, done); } }
		}));
		net.on = false;
		function pull(P0, done){
			const k = HOSTS[P0.i].k, H = net.hosts[k]; if(!H.plugged) return;
			H.plugged = false; P0.out = .01; net.idle = 0; play("clic");
			const to = new THREE.Vector3(P0.home.x + (P0.i % 2 ? .5 : -.5), FY + 4 + P0.i % 3*.5, P0.home.z + 2.4);      // elle tombe sous le switch : elle ne cache aucune autre prise
			tween(.45, kk => { P0.g.position.lerpVectors(P0.home, to, kk); P0.g.rotation.x = kk*1.2; P0.out = Math.max(.01, kk*.99); }).then(() => { P0.out = 1; setCable(P0); });
			if(H.st === "enc"){ H.st = "ok"; H.saved = true; play("good"); shout(`${HOSTS[P0.i].n} : chiffrement interrompu !`); }
			else if(H.st === "red") play("good");
			else if(k === "srv"){ play("chime"); say(null, null, { hint:"Serveur isolé : il est à l'abri. La facturation attendra, il reste les postes qui chiffrent." }); }
			else { H.cut = true; err("baie : poste sain débranché", "cut"); say(null, null, { hint:k === "exploit" ? "Exploitation était sain : sans réseau, les tournées n'arrivent plus dans les camions. Regarde les voyants avant de tirer." : `${HOSTS[P0.i].n} était sain (voyant vert) : tu l'as coupé pour rien.` }); }
			if(k === "srv") drawSrv(); if(SCR[k]) drawScreen(k); drawSwitch();
			const live = Object.values(net.hosts).some(h => h.plugged && h.st !== "ok");
			if(!live || net.srvLost) done();
		}
		// fin : le rançongiciel n'a plus de route, ou le serveur est tombé
		const hs = Object.entries(net.hosts), lostN = hs.filter(([k, h]) => k !== "srv" && h.st === "red").length, saved = hs.filter(([, h]) => h.saved).length;
		S.net = { lost:lostN, saved, cut:hs.filter(([, h]) => h.cut).length, srv:!net.srvLost };
		score("baie", (S.net.srv ? 3 : 0) + (lostN <= 3 ? 2 : lostN <= 5 ? 1 : 0) - S.net.cut, 5); learn("reseau", "incident");
		await wait(700);
		for(const k in DESKS) SCR[k].tag.visible = true;
		view(new THREE.Vector3(-2, FY + 8, -40), 92, 1.08, -.12, 2.2);
		await wait(900);
		say("ines", `${S.net.srv ? "<b>Le serveur de facturation est sauf.</b>" : "<b>Le serveur de facturation est tombé.</b>"} ${lostN} poste${lostN > 1 ? "s" : ""} chiffré${lostN > 1 ? "s" : ""}${saved ? `, ${saved} sauvé${saved > 1 ? "s" : ""} en plein chiffrement` : ""}. Le rançongiciel n'a plus de route : <b>il est contenu</b>. Et regarde l'étagère à côté de la baie…`);
		await wait(2600);
		bkTag.visible = true; fitFront(RX + 12.7, FY + 13.6, RZ + .8, 8, 5.2, 1.4);
		await next("ines", "Le <b>disque de sauvegarde de vendredi soir</b>, débranché comme chaque week-end. Hors du réseau, le rançongiciel n'a pas pu l'atteindre. Mets-le au dossier : ça va compter à 9 h.", "Au dossier →");
		gain("G"); bkTag.visible = false;
	}

	/* ================= 1 · le disque du poste zéro ================= */
	async function disque(){
		stage("disque", "1 · La copie du disque", 6*60 + 25);
		hideDocs(); LAP.mode = "idle"; LAP.k = 0; drawLap(); HS.aligned = false; HS.sealed = false;
		disk.visible = true; disk.position.copy(DISK0); disk.rotation.set(0, .3, 0);
		view(new THREE.Vector3(1.6, 0, -3.4), 28, .62, 0, 1.4);
		say("ines", "Le patron veut savoir qui a fait ça, et l'assureur exigera des preuves. On a sorti le <b>disque du poste de Sandrine</b>, le poste zéro. Avant de l'analyser, il faut en faire une copie… <b>sans changer un seul bit</b> de l'original.", { task:"Branche le disque pour le copier" });
		guide.show(disk, "drag", { to:blk });
		let drag = null, done1 = false;
		while(!done1){
			const where = await P(res => { input = {
				down(){ if(!hits(diskHit)) return false; const g = groundPt(1); if(!g) return false; drag = disk.position.clone().sub(g).setY(0); play("swipe"); return true; },
				move(){ const g = groundPt(1); if(g && drag) disk.position.copy(g.add(drag)).setY(1); },
				up(){
					drag = null; const p = disk.position;
					const dB = Math.hypot(p.x - blk.position.x, p.z - blk.position.z), dL = Math.hypot(p.x - LX, p.z - (LZ + 1.2));
					if(dB < 3.4){ input = null; res("blk"); } else if(dL < 4.6){ input = null; res("lap"); } else { disk.position.y = .25; }
				},
				auto(){ input = null; res("blk"); }
			}; });
			if(where === "lap"){
				moveTo(disk, new THREE.Vector3(LX - 4.6, .25, LZ + 2.6), { dur:.3, lift:.4 });
				LAP.mode = "mount"; drawLap(); play("bad");
				err("disque branché directement au portable", "mount");
				await next("ines", "Stop ! Branché directement, <b>Windows écrit sur le disque</b> dès qu'il le monte : index, dates de dernier accès… L'empreinte change, et l'avocat de l'attaquant dira que la preuve a été trafiquée. Heureusement, tu as débranché à temps. On recommence, proprement.", "Recommencer");
				LAP.mode = "idle"; drawLap(); moveTo(disk, DISK0, { dur:.4 });
				say("ines", "Il faut que l'original reste en <b>lecture seule</b>.", { task:"Branche le disque pour le copier" });
				continue;
			}
			moveTo(disk, blk.position.clone().add(new THREE.Vector3(-3.1, .25, .6)), { dur:.3, lift:.4 }); play("clic"); done1 = true;
		}
		LAP.mode = "copy"; LAP.k = 0; drawLap();
		say("ines", "Le bloqueur laisse lire le disque, mais bloque toute écriture. Lance la <b>copie bit à bit</b> : 512 Go, octet par octet.", { task:"Maintiens le bouton rouge du bloqueur jusqu'à la fin de la copie" });
		guide.show(blkBtn, "hold");
		await task(done => {
			let last = 0, raf = 0;
			const step = now => { if(!holdOn || closed) return; const dt = last ? (now - last)/1000 : 0; last = now; LAP.k = Math.min(1, LAP.k + dt/2.6); drawLap(); if(LAP.k >= 1){ holdOn = false; play("good"); done(); return; } raf = requestAnimationFrame(step); };
			return {
				down(){ if(!hits(blkHit) && !hits(blkBtn)) return false; holdOn = true; last = 0; blkBtn.position.y = 1.0; play("clic"); raf = requestAnimationFrame(step); return true; },
				up(){ holdOn = false; blkBtn.position.y = 1.1; cancelAnimationFrame(raf); if(LAP.k < 1) say(null, null, { hint:"Garde le doigt <b>appuyé</b> : la copie s'arrête dès que tu lâches." }); },
				auto(){ LAP.k = 1; drawLap(); done(); }
			};
		});
		blkBtn.position.y = 1.1;
		// les deux empreintes : superposer la bande de la copie sur celle de l'original
		await wait(300);
		const tall = camera.aspect < 1;
		await lay(["H1"], { cx:-3, cz:2.2, nofit:true });
		H2.g.visible = true; H2.dirty = true; H2.g.position.set(-3 + (tall ? .2 : 1.4), .4, 2.2 + 2.1); H2.g.rotation.set(0, .08, 0);
		fit(-3, 3.2, 9.2, 5.6, .1);
		say("ines", "Copie finie. Le bloqueur a calculé l'<b>empreinte SHA-256</b> de l'original, le portable celle de la copie. Un seul bit différent, et tout change. Vérifie qu'elles sont identiques.", { task:"Fais glisser la bande de la copie sur celle de l'original" });
		const crossAt = D => { const o = new THREE.Object3D(); o.position.set((D.cross[0]/D.W - .5)*D.w, .1, (D.cross[1]/D.H - .5)*D.h); D.g.add(o); return o; };
		const c2 = crossAt(H2), c1 = crossAt(H1);
		guide.show(c2, "drag", { to:c1 });
		const crossW = D => D.g.localToWorld(new THREE.Vector3((D.cross[0]/D.W - .5)*D.w, .1, (D.cross[1]/D.H - .5)*D.h));
		let dr = null;
		await task(done => ({
			down(){ const p = docPt(H2); if(!p.in) return false; const g = groundPt(.4); if(!g) return false; H2.g.rotation.y = 0; dr = H2.g.position.clone().sub(g).setY(0); play("swipe"); return true; },
			move(){ const g = groundPt(.4); if(g && dr) H2.g.position.copy(g.add(dr)).setY(.4); },
			up(){ dr = null; const gap = crossW(H2).sub(crossW(H1)).setY(0); if(gap.length() < .5){ moveTo(H2.g, H2.g.position.clone().sub(gap).setY(.2), { dur:.25, lift:0 }); HS.aligned = true; H1.dirty = true; play("good"); done(); } else if(gap.length() < 1.6) say(null, null, { hint:"Presque : les deux premières lettres doivent tomber l'une sur l'autre." }); },
			auto(){ H2.g.position.copy(H1.g.position).add(new THREE.Vector3(0, .2, .1)); HS.aligned = true; H1.dirty = true; done(); }
		}));
		c1.removeFromParent(); c2.removeFromParent();
		await wait(500); play("tampon"); HS.sealed = true;
		gain("A"); score("disque", 3 - (S.errs.mount || 0)*2, 3); learn("forensic", "crypto");
		await next("ines", "<b>Les 64 caractères sont identiques</b> : la copie est parfaite, et l'original n'a pas bougé. Le disque part sous scellé. On travaille désormais sur la copie, jamais sur l'original.");
		disk.visible = false; H2.g.visible = false;
	}

	/* ================= 2 · la chronologie ================= */
	async function journaux(){
		stage("journaux", "2 · Les journaux", 6*60 + 40);
		hideDocs(); LAP.mode = "idle"; drawLap(); S.chain = []; RL.cur = "enc"; RL.hl = {};
		await lay(["R"], { cx:-2, cz:1.2 });
		await next("patrick", "C'est <b>Nordinfo</b>, notre prestataire informatique ! Leur technicien était sur le serveur cette nuit, je l'ai vu dans les mails. Je les appelle tout de suite.", "Vérifier d'abord");
		say("ines", "Pas si vite. Les journaux de la nuit sont là. Pars du chiffrement de <b>6 h 12</b>, et remonte le temps : à chaque fois, trouve la ligne d'avant qui partage le <b>même compte</b> ou la <b>même adresse</b>. Jusqu'à l'origine.", { task:"Touche la ligne qui mène au chiffrement de 6 h 12" });
		await task(done => ({
			tap(){
				const p = docPt(R); if(!p.in) return;
				const id = Object.keys(R.rows).find(k => inZ(R.rows[k], p)); if(!id) return;
				const cur = LOGS.find(L => L.id === RL.cur), L = LOGS.find(z => z.id === id), ci = LOGS.indexOf(cur), li = LOGS.indexOf(L);
				if(id === RL.cur || S.chain.includes(id)) return;
				const sh = shared(cur, L);
				if(li > ci){ err("journaux : ligne plus tardive", "log"); say(null, null, { hint:`${L.d}, c'est <b>après</b> ${cur.d} : on remonte le temps.` }); return; }
				if(!sh.length){
					err("journaux : aucun lien", "log");
					if(id.startsWith("nord")) say("ines", `La session Nordinfo : compte <b>nordinfo-support</b>, adresse <b>82.64.12.30</b>, leur adresse habituelle. Rien de commun avec la ligne de ${cur.d}. Fin de session à 23 h 40, trois heures avant l'intrusion : <b>fausse piste</b>, pour l'instant.`, { task:`Trouve la ligne qui partage un compte ou une adresse avec celle de ${cur.d}` });
					else if(id === "bkp") say(null, null, { hint:"<b>svc_backup</b> n'est pas <b>svc_backup2</b> : un caractère, et ce n'est plus le même compte. L'attaquant a choisi ce nom exprès." });
					else say(null, null, { hint:`Aucun compte ni adresse commun avec la ligne de ${cur.d}.` });
					return;
				}
				RL.hl[cur.id] = [...new Set([...(RL.hl[cur.id] || []), ...sh])]; RL.hl[id] = [...new Set([...(RL.hl[id] || []), ...sh])];
				S.chain.push(id); RL.cur = id; R.dirty = true; play("good");
				if(id === "mail"){ done(); return; }
				const nx = { av:"<b>svc_backup2</b> a coupé l'antivirus. Mais qui a créé ce compte ?", adm:"Le compte <b>svc_backup2</b> a été créé à 3 h 19… par <b>s.lefebvre</b>, depuis <b>185.220.101.7</b>. Sandrine, à 3 h du matin ?", vpn:"Connexion VPN de <b>s.lefebvre</b>, depuis les Pays-Bas, <b>sans double authentification</b>. Quelqu'un avait son mot de passe. Depuis quand ?", cred:"Vendredi 16 h 48 : Sandrine a tapé son mot de passe sur une fausse page Microsoft. Encore une ligne avant ?" }[id];
				say("ines", nx || "Continue à remonter.", { task:"Remonte jusqu'à l'origine" });
			},
			auto(){ S.chain = ["adm", "vpn", "cred", "mail"]; RL.cur = "mail"; R.dirty = true; done(); }
		}));
		gain("B"); score("journaux", 4 - (S.errs.log || 0), 4); learn("forensic");
		await next("ines", "<b>L'origine : un mail, vendredi à 16 h 47.</b> Sandrine a donné son mot de passe sans le savoir, l'attaquant l'a utilisé lundi à 3 h 04 sur le VPN, s'est créé un compte d'administrateur, puis a tout chiffré à 6 h 12. Nordinfo n'y est pour rien. Et tu as vu la ligne de 3 h 51 ? Même adresse… on y reviendra.");
	}

	/* ================= 3 · le mail et la loupe ================= */
	async function mail(){
		stage("mail", "3 · Le mail piégé", 7*60 + 5);
		hideDocs(); S.clues = new Set(); LP.M = LP.L = null;
		const tall = await lay(["M", "L"], { cx:-2, cz:1.2 });
		loupe.visible = true; loupe.position.set(Mm.g.position.x + (tall ? 3.4 : 2.4), .45, Mm.g.position.z + (tall ? 0 : 2.1));
		say("ines", "Voilà le mail que Sandrine a reçu vendredi, et la page publique de Verlinde. Sous la loupe, on lit ce que l'écran cache : <b>le vrai expéditeur, la vraie adresse du lien</b>… et ce que l'attaquant savait d'elle.", { task:"Promène la loupe : trouve les 4 indices" });
		guide.show(loupe, "drag", { to:Mm.g });
		let drag = null, dwell = { k:null, t:0 }, raf = 0, lastT = 0, fin = false;
		const clueAt = () => {
			for(const D of [Mm, Ll]){ const p = worldToDoc(D, loupe.position); LP[D.id] = { x:p.x, y:p.y, r:1.15*p.s }; D.dirty = true;
				for(const [k, [did]] of Object.entries(CLUES)) if(did === D.id && !S.clues.has(k) && inZ(D.zones[k], p)) return k; }
			return null;
		};
		await task(done => {
			const step = now => {
				if(closed || fin || S.step !== "mail"){ return; }
				const dt = lastT ? (now - lastT)/1000 : 0; lastT = now;
				const k = clueAt();
				if(k && k === dwell.k){ dwell.t += dt; if(dwell.t > .45){ S.clues.add(k); play("good"); Mm.dirty = Ll.dirty = true; dwell = { k:null, t:0 };
					say("ines", CLUES[k][1] + (S.clues.size < 4 ? "" : ""), { task:S.clues.size < 4 ? `Encore ${4 - S.clues.size} indice${4 - S.clues.size > 1 ? "s" : ""}` : "" });
					if(S.clues.size >= 4){ drag = null; fin = true; done(); return; } } }
				else dwell = { k, t:0 };
				raf = requestAnimationFrame(step);
			};
			raf = requestAnimationFrame(step);
			return {
				down(){ const g = groundPt(.45); if(!g) return false; if(!hits(loupeHit) && g.distanceTo(loupe.position) > 2.6) return false; drag = loupe.position.clone().sub(g).setY(0); play("swipe"); return true; },
				move(){ const g = groundPt(.45); if(g && drag){ loupe.position.copy(g.add(drag)).setY(.45); } },
				up(){ drag = null; },
				auto(){ fin = true; cancelAnimationFrame(raf); for(const k in CLUES) S.clues.add(k); Mm.dirty = Ll.dirty = true; done(); }
			};
		});
		loupe.visible = false; LP.M = LP.L = null; Mm.dirty = Ll.dirty = true;
		gain("C"); score("mail", 2, 2); learn("osint");
		await next("ines", "Un <b>hameçonnage ciblé</b> : l'attaquant a lu le post du 3 novembre, deviné l'adresse de Sandrine, et visé une nouvelle venue qui ne connaît pas encore les fournisseurs. Le mail était parfait. Le vrai trou, c'est un VPN <b>sans double authentification</b>.");
	}

	/* ================= 4 · l'annuaire ================= */
	async function comptes(){
		stage("comptes", "4 · Les comptes", 7*60 + 30);
		hideDocs(); S.stamps = {}; Aa.dirty = true;
		await lay(["A"], { cx:-2.5, cz:1.2, nofit:true });
		fit(-2.5 + 1.9, 1.2, 7.4 + 4.6, 6.8, .1);
		STAMPS.off.home.set(-2.5 + 5.6, 0, 1.2 - 1.5); STAMPS.mfa.home.set(-2.5 + 5.6, 0, 1.2 + 1.7);
		for(const s of Object.values(STAMPS)){ s.g.visible = true; s.g.position.copy(s.home); }
		let held = null;
		say("ines", "Avant de redémarrer quoi que ce soit, on ferme les portes. Voici les comptes du domaine. <b>Tamponne</b> ceux qu'il faut couper, et ceux qui doivent changer de mot de passe avec double authentification. Attention : on ne doit pas <b>enfermer</b> l'entreprise.", { task:"Prends un tampon, puis tamponne les lignes ; « Appliquer » quand c'est prêt", btn:null });
		guide.show(STAMPS.off.g, "tap", { gy:2 });
		const btnRow = () => { const b = document.createElement("button"); b.className = "rc-btn"; b.type = "button"; b.textContent = "Appliquer les changements"; msg.querySelector(".rc-mt").appendChild(b); return b; };
		await P(res => {
			let applyBtn = null;
			const showApply = () => { if(!applyBtn || !applyBtn.isConnected){ applyBtn = btnRow(); applyBtn.onclick = () => { play("pop"); check(); }; btnAuto = () => { autoFill(); check(); }; } };
			const check = () => {
				const miss = ACCOUNTS.filter(A => A.need && !(S.stamps[A.k] === A.need || (A.need === "mfa" && S.stamps[A.k] === "off")));
				const bad = ACCOUNTS.filter(A => A.keep && S.stamps[A.k] === "off");
				if(bad.length){ const A = bad[0]; err("comptes : compte vital coupé", "iam"); delete S.stamps[A.k]; Aa.dirty = true; say("ines", `<b>${A.k}</b> désactivé ? ${A.keep} Je l'ai réactivé.`, { task:"Corrige, puis applique" }); showApply(); return; }
				if(miss.length){ err("comptes : porte restée ouverte", "iam"); const A = miss[0];
					say("ines", A.k === "svc_backup2" ? "Un compte créé <b>cette nuit</b>, à 3 h 19, est encore actif. Relis la colonne « créé »." : A.k === "admin" ? "Un vieux compte d'administrateur, <b>sans double authentification</b>, dort depuis 2021. C'est une porte idéale pour revenir." : "Le mot de passe de <b>s.lefebvre</b> est entre les mains de l'attaquant : il ne peut pas rester tel quel.", { task:"Corrige, puis applique" }); showApply(); return; }
				input = null; btnAuto = null; res();
			};
			const autoFill = () => { S.stamps = { "svc_backup2":"off", admin:"off", "s.lefebvre":"mfa" }; Aa.dirty = true; };
			showApply();
			input = {
				tap(){
					for(const [k, s] of Object.entries(STAMPS)) if(hits(s.hit)){
						if(held && held !== k){ const o = STAMPS[held]; moveTo(o.g, o.home, { dur:.25, lift:.6 }); }
						held = held === k ? null : k; moveTo(s.g, s.home.clone().setY(held === k ? 1.4 : 0), { dur:.2, lift:0 }); play("clic"); return;
					}
					const p = docPt(Aa); if(!p.in) return;
					const row = Object.keys(Aa.rows).find(k => inZ(Aa.rows[k], p)); if(!row) return;
					if(!held){ say(null, null, { hint:"Prends d'abord un tampon : rouge pour <b>désactiver</b>, bleu pour imposer <b>double authentification et nouveau mot de passe</b>." }); showApply(); guide.show(STAMPS.off.g, "tap", { gy:2 }); return; }
					const s = STAMPS[held], r = Aa.rows[row], at = pin(Aa, Aa.W - 210, r[1] + r[3]/2);
					const from = s.g.position.clone();
					tween(.18, kk => { s.g.position.lerpVectors(from, at.clone().setY(2.2), kk); }).then(() => tween(.1, kk => { s.g.position.y = 2.2 - kk*2.05; })).then(() => {
						play("tampon"); S.stamps[row] = S.stamps[row] === held ? undefined : held; if(!S.stamps[row]) delete S.stamps[row]; Aa.dirty = true;
						return tween(.25, kk => { s.g.position.lerpVectors(at.clone().setY(.15), from, kk); });
					});
				},
				auto(){ autoFill(); check(); }
			};
		});
		for(const s of Object.values(STAMPS)) s.g.visible = false;
		gain("D"); score("comptes", 3 - (S.errs.iam || 0), 3); learn("iam");
		const nd = S.stamps["nordinfo-support"];
		await next("ines", `Portes fermées : le compte de l'attaquant et le vieux compte <b>admin</b> sont coupés, Sandrine aura un nouveau mot de passe et la double authentification. L'exploitation et la sauvegarde tournent toujours.${nd === "off" ? " Tu as aussi coupé Nordinfo : pas de preuve contre eux, mais pendant une crise, ça se défend." : ""}`);
	}

	/* ================= 5 · le bac à sable et le pare-feu ================= */
	async function parefeu(){
		stage("parefeu", "5 · Le pare-feu", 7*60 + 50);
		hideDocs(); S.cuts = new Set(); FW.flash = {};
		LAP.mode = "sandbox"; LAP.lines = []; drawLap();
		view(new THREE.Vector3(LX, 3.9, LZ - .9), 13.5, .8, -.12, 1.3);
		say("ines", "Le rançongiciel parle encore à son maître, quelque part. On récupère l'échantillon sur la copie, et on le fait <b>exploser</b> dans un bac à sable : une machine isolée, où il peut tout casser sans danger.", { task:"Maintiens le portable pour lancer l'échantillon" });
		guide.show(lapScr, "hold");
		const LOG = ["00:00  locker.exe lancé", "00:01  lit 41 208 fichiers (.xlsx, .pdf…)", "00:02  DNS → cdn-telemetry-sync.net", "00:03  chiffre, renomme en .vrl", "00:32  DNS → cdn-telemetry-sync.net", "01:02  DNS → cdn-telemetry-sync.net", "→ balise régulière toutes les 30 s"];
		await task(done => {
			let raf = 0, last = 0, k = 0, on = false;
			const step = now => { if(!on || closed) return; const dt = last ? (now - last)/1000 : 0; last = now; k += dt/2.6; const n = Math.min(LOG.length, Math.floor(k*LOG.length) + 1); if(n !== LAP.lines.length){ LAP.lines = LOG.slice(0, n); drawLap(); play("clic"); } if(k >= 1){ on = false; done(); return; } raf = requestAnimationFrame(step); };
			return {
				down(){ if(!hits(lapHit)) return false; on = true; last = 0; raf = requestAnimationFrame(step); return true; },
				up(){ on = false; cancelAnimationFrame(raf); if(k < 1) say(null, null, { hint:"Garde le doigt <b>appuyé</b> sur le portable pendant que l'échantillon s'exécute." }); },
				auto(){ LAP.lines = LOG; drawLap(); done(); }
			};
		});
		learn("malware");
		await next("ines", "Toutes les 30 secondes, comme un cœur qui bat : <b>cdn-telemetry-sync.net</b>. C'est sa <b>balise</b> vers le serveur de commande de l'attaquant. Maintenant, au pare-feu.", "Au pare-feu →");
		await lay(["F"], { cx:-2, cz:1.2 });
		say("ines", "Les flux de Verlinde, en direct. Tranche d'un geste <b>ceux de l'attaquant</b>, et seulement ceux-là : le reste fait tourner l'entreprise. Tu as vu deux de ses traces ce matin.", { task:"Trace un trait à travers chaque flux à couper" });
		guide.show(pin(Ff, 640, Ff.H*.55), "vert");
		const segX = (a, b, c, d) => { const r = (p, q, s) => (q[0] - p[0])*(s[1] - p[1]) - (q[1] - p[1])*(s[0] - p[0]); return r(a, b, c)*r(a, b, d) < 0 && r(c, d, a)*r(c, d, b) < 0; };
		await task(done => ({
			down(){ const p = docPt(Ff); if(!p.in) return false; FW.path = [[p.x, p.y]]; play("swipe"); return true; },
			move(){ const p = docPt(Ff); if(p.w && FW.path) FW.path.push([p.x, p.y]); },
			up(){
				const path = FW.path || []; FW.path = null;
				const hit = FLOWS.filter(f => !S.cuts.has(f.k) && path.some((p, i) => i && segX(path[i - 1], p, [Ff.lines[f.k][0], Ff.lines[f.k][1]], [Ff.lines[f.k][2], Ff.lines[f.k][3]])));
				if(!hit.length){ if(path.length > 3) say(null, null, { hint:"Ton trait doit <b>traverser</b> la ligne du flux, d'un côté à l'autre." }); return; }
				for(const f of hit){
					if(f.bad){ S.cuts.add(f.k); play("good"); }
					else { err("pare-feu : flux légitime coupé", "fw"); FW.flash[f.k] = 1.2; say("ines", f.keep || `<b>${f.n}</b>, c'est un flux normal de l'entreprise (${f.s}). Rétabli.`, { task:"Ne tranche que les flux de l'attaquant" }); }
				}
				const left = FLOWS.filter(f => f.bad && !S.cuts.has(f.k));
				if(!left.length){ done(); return; }
				if(hit.some(f => f.bad)) say("ines", S.cuts.has("c2") ? "La balise est coupée. Il reste une autre trace de l'attaquant : une <b>adresse</b> vue dans les journaux, cette nuit." : "Son adresse est bloquée. Il reste le flux que le bac à sable t'a montré.", { task:"Trace un trait à travers le flux à couper" });
			},
			auto(){ S.cuts.add("c2"); S.cuts.add("vpn"); done(); }
		}));
		Ff.dirty = true;
		gain("E"); score("parefeu", 3 - (S.errs.fw || 0), 3); learn("fw");
		await next("ines", "Bloqués : la <b>balise</b> du rançongiciel et l'<b>adresse 185.220.101.7</b> d'où l'attaquant se connectait. Les camions, la banque et les mises à jour passent toujours. Reste cette ligne de 3 h 51, sur l'extranet…");
	}

	/* ================= 6 · l'extranet et le code ================= */
	async function code(){
		stage("code", "6 · L'extranet", 8*60 + 10);
		hideDocs(); XT.id = OWN; XT.fixed = false; S.slot = null; S.seen = new Set(); LAP.mode = "idle"; drawLap();
		await lay(["X"], { cx:-2, cz:1.2 });
		say("ines", "À 3 h 51, depuis la même adresse, <b>4 812 requêtes</b> sur l'extranet de suivi des colis. Je t'ai connecté·e avec le compte de test d'un client. Regarde l'adresse de la page… et joue avec le numéro.", { task:"Fais glisser le numéro client vers le haut ou le bas" });
		guide.show(pin(Xx, Xx.zones.id ? Xx.zones.id[0] + 110 : Xx.W*.8, 60), "vert");
		let dragId = null;
		const idTask = (onSeen) => task(done => ({
			down(){ const p = docPt(Xx); if(!p.in || !inZ(Xx.zones.id, p)) { if(p.in) say(null, null, { hint:"C'est le <b>numéro</b> dans l'adresse qu'il faut faire glisser." }); return false; } dragId = { y:p.y, id0:XT.id }; play("clic"); return true; },
			move(){ const p = docPt(Xx); if(!dragId || !p.w) return; const id = Math.max(1045, Math.min(1050, dragId.id0 + Math.round((dragId.y - p.y)/70))); if(id !== XT.id){ XT.id = id; Xx.dirty = true; play("clic"); if(id !== OWN) S.seen.add(id); } },
			up(){ dragId = null; if(onSeen(done)) return; },
			auto(){ XT.id = 1046; S.seen.add(1046); S.seen.add(1048); Xx.dirty = true; done(); }
		}));
		await idTask(done => { if(S.seen.size >= 2){ done(); return true; } if(S.seen.size === 1){ play("bad"); say("ines", `Client ${[...S.seen][0]} : ce ne sont pas tes colis… et pourtant tu les vois. Essaie un autre numéro.`, { task:"Change encore de numéro" }); } return false; });
		learn("web");
		await next("ines", "Il suffit de changer le numéro dans l'adresse pour lire les colis, les adresses et les téléphones de <b>n'importe quel client</b>. L'attaquant a fait défiler les 4 812 numéros : <b>le fichier clients est sorti</b>. Le serveur ne vérifie jamais à qui appartient la donnée demandée.", "Ouvrir le code →");
		XT.id = OWN; Xx.dirty = true;
		const tall = camera.aspect < 1;
		await lay(["C"], { cx:-2, cz:1.2, nofit:true });
		Kk.g.visible = true; Kk.dirty = true; Kk.g.position.set(-2 + (tall ? 0 : .3), .4, 1.2 + Cc.h/2 + .9); Kk.g.rotation.set(0, 0, 0); Kk.home = Kk.g.position.clone();
		fit(-2, 1.6, Cc.w + .6, Cc.h + 2.2, .1);
		say("ines", "Le code de l'extranet. La ligne de contrôle est écrite, en jaune : il faut la poser <b>au bon endroit</b>. Trois emplacements possibles, un seul ferme la faille.", { task:"Fais glisser la ligne jaune dans l'emplacement A, B ou C" });
		guide.show(Kk.g, "drag", { to:pin(Cc, Cc.W/2, Cc.H*.75) });
		let dk = null;
		await task(done => ({
			down(){ const p = docPt(Kk); if(!p.in) return false; const g = groundPt(.4); if(!g) return false; dk = Kk.g.position.clone().sub(g).setY(0); play("swipe"); return true; },
			move(){ const g = groundPt(.4); if(g && dk) Kk.g.position.copy(g.add(dk)).setY(.4); },
			up(){
				dk = null;
				const p = worldToDoc(Cc, Kk.g.localToWorld(new THREE.Vector3(-Kk.w/2 + .6, 0, 0)));
				const k = Object.keys(Cc.slots).find(s => { const z = Cc.slots[s]; return p.y > z[1] - 50 && p.y < z[1] + z[3] + 50; });
				if(!k){ moveTo(Kk.g, Kk.home, { dur:.3, lift:.3 }); return; }
				if(k === "A"){ err("code : contrôle dans le login", "code"); moveTo(Kk.g, Kk.home, { dur:.3, lift:.3 }); say("ines", "Dans <b>login</b>, on ne sait pas encore quel client sera demandé : la variable <code>client</code> n'existe même pas ici. Ça ne compile pas.", { task:"Essaie un autre emplacement" }); return; }
				if(k === "C"){ err("code : contrôle après le return", "code"); moveTo(Kk.g, Kk.home, { dur:.3, lift:.3 }); say("ines", "Après le <b>return</b>, la fonction est déjà sortie : la ligne ne s'exécuterait jamais. Les colis partiraient avant le contrôle.", { task:"Essaie un autre emplacement" }); return; }
				S.slot = "B"; Cc.dirty = true; Kk.g.visible = false; play("good"); done();
			},
			auto(){ S.slot = "B"; Cc.dirty = true; Kk.g.visible = false; done(); }
		}));
		learn("dev");
		await next("ines", "Le contrôle passe <b>avant</b> de renvoyer les colis : si le client demandé n'est pas celui qui est connecté, c'est <b>403, interdit</b>. On déploie. Maintenant, rejoue l'attaque : un correctif, ça se prouve.", "Rejouer l'attaque →");
		XT.fixed = true; S.seen = new Set(); await lay(["X"], { cx:-2, cz:1.2 });
		say("ines", "Même geste que l'attaquant : change le numéro.", { task:"Fais glisser le numéro client" });
		await idTask(done => { if(S.seen.size >= 1){ play("good"); done(); return true; } return false; });
		gain("F"); score("code", 3 - (S.errs.code || 0), 3);
		await next("ines", "<b>403.</b> La faille est fermée, preuve à l'appui. Mais les 4 812 fiches, elles, sont déjà sorties : c'est une <b>fuite de données personnelles</b>. Il est 8 h 50 : la cellule de crise nous attend.", "Aller à la cellule →");
	}

	/* ================= 7 · la cellule de crise ================= */
	async function crise(){
		stage("crise", "7 · La cellule de crise", T9);
		hideDocs(); S.answers = [];
		const ids = ["G", "A", "B", "C", "D", "E", "F"];
		const tall = camera.aspect < 1;
		ids.forEach((id, i) => {
			const D = docs["P" + id]; D.dirty = true; D.g.visible = true;
			const col = tall ? i % 3 : i % 4, row = tall ? Math.floor(i/3) : Math.floor(i/4);
			D.home = tall ? new THREE.Vector3(LX - 3.5 + col*3.6, .1, LZ + 4 + row*2.4) : new THREE.Vector3(LX - 5.8 + col*3.85, .1, LZ + 4.1 + row*2.6);
			D.g.position.copy(D.home); D.g.rotation.set(0, 0, 0); D.g.scale.setScalar(1);
		});
		LAP.mode = "visio"; LAP.who = null; LAP.piece = null; drawLap();
		if(tall) fit(LX, LZ + 3, 11.2, 15.4, .55); else fit(LX, LZ + 3.6, 16.2, 12.5, .62);
		await next("patrick", "Bonjour à tous. J'ai 80 camions au dépôt et un écran rouge qui me réclame 180 000 €. <b>Je veux des réponses.</b>", "Commencer");
		const PJ = new THREE.Vector3(LX, 1, LZ + 1);
		let total = 0;
		for(const q of QUESTIONS){
			LAP.who = q.who; LAP.piece = null; drawLap(); play("chime");
			const t0 = performance.now();
			say(q.who, q.q, { task:"Pose sur l'écran la pièce du dossier qui répond", sand:SAND, t0 });
			let tries = 0, res = null, dr = null;
			const pieces = ids.map(id => docs["P" + id]);
			const pick = D => {
				tries++;
				const late = (performance.now() - t0)/1000 > SAND;
				if(D.id === "P" + q.ok){ res = tries === 1 ? (late ? 2 : 3) : 1; play(res >= 2 ? "good" : "chime"); moveTo(D.g, PJ.clone().setY(1.6), { dur:.4, lift:1 }).then(() => { D.g.visible = false; }); LAP.piece = D.id; drawLap(); return true; }
				err("cellule : la pièce ne répond pas", "oral"); moveTo(D.g, D.home, { dur:.35, lift:.4 });
				if(tries >= 2){ res = 0; LAP.piece = "P" + q.ok; drawLap(); say("ines", "Psst… c'était cette pièce-là. Je la partage à l'écran."); return true; }
				say(null, null, { hint:"« Ça ne répond pas à ma question. » Une autre pièce ?" });
				return false;
			};
			const at = () => pieces.find(D => D.g.visible && docPt(D).in);
			await task(done => ({
				down(){ const D = at(); if(!D) return false; const g = groundPt(1.2); if(!g) return false; dr = { D, off:D.g.position.clone().sub(g).setY(0) }; play("swipe"); return true; },
				move(){ if(!dr) return; const g = groundPt(1.2); if(g) dr.D.g.position.copy(g.add(dr.off)).setY(1.2); },
				up(e, moved){
					const d = dr; dr = null; if(!d) return;
					const onPJ = d.D.g.position.z < LZ + 2 && Math.abs(d.D.g.position.x - LX) < 4.8;
					if(onPJ || moved < 12){ if(pick(d.D)) done(); }
					else moveTo(d.D.g, d.D.home, { dur:.3, lift:.3 });
				},
				auto(){ pick(docs["P" + q.ok]); done(); }
			}));
			if(res === 0) await wait(1600);
			S.answers.push(res); total += res;
			await wait(450);
			if(res > 0){ await next("me", q.yes, "Suite →"); say(q.who, res >= 2 ? q.end : "Hmm. Vous avez mis le temps."); }
			else say(q.who, "Je note que ce point n'était pas prêt.");
			await wait(1900);
			const D = docs["P" + q.ok]; D.g.visible = true; moveTo(D.g, D.home, { dur:.4, lift:.4 }); LAP.piece = null; LAP.who = null; drawLap();
		}
		score("crise", total, 15); learn("droit", "ethique");
		S.adopted = total >= 9;
		await next("patrick", S.adopted ? "Bon. <b>On ne paie pas.</b> On restaure depuis la sauvegarde, on prévient la CNIL et les clients, et on met la double authentification partout. Merci… vous m'avez évité la pire décision de ma carrière." : "Je… je vais réfléchir à la rançon avec mon associé. Votre analyse se tenait, mais je n'étais pas sûr de tout. On en reparle à midi.", "Voir le bilan");
	}

	/* ================= déroulé ================= */
	const ORDER = ["baie", "disque", "journaux", "mail", "comptes", "parefeu", "code", "crise"];
	const STEPS = { baie, disque, journaux, mail, comptes, parefeu, code, crise };
	async function run(from = "baie"){
		const g = GEN;
		for(const k of ORDER.slice(ORDER.indexOf(from))){
			await STEPS[k](); if(closed || g !== GEN) return;
			if(k === "baie"){
				await P(r => palier({ id:"rancon", onEvent, openLead, quit:close,
					titre:S.net && S.net.srv ? "Le rançongiciel est contenu, et le serveur est sauf." : "Le rançongiciel est contenu.",
					texte:"Jusqu'à 9 h pour monter le dossier : copier le disque sans le toucher, remonter les journaux jusqu'au mail piégé, fermer les comptes, trancher les flux de l'attaquant, corriger le code… puis convaincre la cellule de crise de ne pas payer.",
					suite:"Mener l'enquête (≈ 8 min)" }).then(r));
				if(closed || g !== GEN) return;
			}
		}
		finish();
	}
	// sauter à une étape (relecture) : les pièces des étapes d'avant sont au dossier
	function jump(k){
		GEN++; input = null; btnAuto = null; tweens.clear(); holdOn = false; net.on = false; $(".rc-ov").hidden = true;
		hideDocs(); disk.visible = false; loupe.visible = false; for(const s of Object.values(STAMPS)) s.g.visible = false;
		const i = ORDER.indexOf(k);
		S.time = T0; S.pieces = new Set(["G", "A", "B", "C", "D", "E", "F"].slice(0, i));
		if(i > 0 && !S.net) S.net = { lost:3, saved:1, cut:0, srv:true };
		if(i > 2) S.chain = ["adm", "vpn", "cred", "mail"];
		if(i > 0 && !Object.keys(net.hosts).length){ resetNet(); for(const h of ["compta", "accueil", "rh"]){ net.hosts[h].st = "red"; net.hosts[h].plugged = false; drawScreen(h); } drawSwitch(); for(const kk in DESKS) SCR[kk].tag.visible = true; }
		renderNote(); run(k);
	}

	/* ================= le verdict ================= */
	function finish(){
		input = null; btnAuto = null; play("win");
		const got = Object.values(S.pts).reduce((s, v) => s + v[0], 0), max = Object.values(S.pts).reduce((s, v) => s + v[1], 0) || 1;
		const sc = Math.round(got/max*100);
		const mention = MENTIONS[sc >= 85 ? 3 : sc >= 65 ? 2 : sc >= 45 ? 1 : 0];
		ev("win", mention);
		const good = S.answers.filter(a => a >= 2).length, n = S.net || { lost:0, srv:true };
		$(".rc-card").innerHTML = `<p class="k">Lundi, 9 h 40 · cellule de crise</p>
			<h2>${S.adopted ? "Verlinde ne paiera pas" : "Le patron hésite encore"}</h2>
			<span class="rc-stamp" style="color:${S.adopted ? GREEN : RED}">${S.adopted ? "INCIDENT MAÎTRISÉ" : "À CONVAINCRE"}</span>
			<p>Mention <b>${mention}</b> (${sc} / 100). En une matinée, tu as fait le métier d'<b>analyste en réponse à incident</b> : contenir l'attaque au switch, copier une preuve sans la toucher, remonter les journaux jusqu'au mail piégé, fermer les comptes, trancher les flux de l'attaquant, corriger le code de l'extranet… puis défendre tes conclusions devant la direction.</p>
			<div class="rc-stats"><div>Postes chiffrés<b>${n.lost} / 8</b></div><div>Serveur de facturation<b>${n.srv ? "sauvé" : "perdu"}</b></div><div>Objections bien défendues<b>${good} / ${QUESTIONS.length}</b></div><div>Matinée perdue en erreurs<b>${S.lost} min</b></div></div>
			<p class="k">Ce que le Master Cyber t'apprend, et que tu viens d'utiliser (${S.learned.length})</p>
			<ul class="rc-list">${S.learned.map(k => `<li><span>${COURSES[k][0]}</span><b>${COURSES[k][1]}</b> · ${COURSES[k][2]}</li>`).join("")}</ul>
			<ul class="rc-list"><li><span>${COURSES.alt[0]}</span><b>${COURSES.alt[1]}</b> · ${COURSES.alt[2]}</li></ul>
			${jpoCard()}${openLead ? `<button class="rc-go" data-a="lead">📄 Recevoir la plaquette du Master Cyber</button>` : ""}
			<a class="rc-alt" href="${formation.url}" target="_blank" rel="noopener">Découvrir le Master Cyber ↗</a>
			<button class="rc-alt" data-a="fav">${isFav() ? "♥ Dans mon carnet" : "♡ Ajouter à mon carnet"}</button>
			<button class="rc-alt" data-a="replay">Rejouer</button>`;
		$(".rc-ov").hidden = false; $(".rc-card").scrollTop = 0; msg.innerHTML = "";
	}
	root.addEventListener("click", e => {
		const a = e.target.closest("[data-a]")?.dataset.a; if(!a) return;
		play("pop");
		if(a === "lead"){ close(); openLead(); }
		if(a === "fav"){ toggleFav(); e.target.textContent = isFav() ? "♥ Dans mon carnet" : "♡ Ajouter à mon carnet"; }
		if(a === "replay"){ close(); openRancon({ formation, audio, isFav, toggleFav, onClose, onEvent, openLead }); }
	});

	function close(){
		if(closed) return; closed = true;
		timers.forEach(clearTimeout); timers.clear(); tweens.clear(); input = null; net.on = false; holdOn = false;
		removeEventListener("resize", refit); document.removeEventListener("keydown", onKey);
		if(window.campus && window.campus.game && window.campus.game.S === S) delete window.campus.game;
		for(const D of Object.values(docs)) D.t.dispose();
		guide.dispose(); W.dispose(); root.remove(); onClose && onClose();
	}
	function onKey(e){ if(e.key === "Escape") close(); }
	document.addEventListener("keydown", onKey);
	$(".rc-x").addEventListener("click", close);

	// ouverture à chaud : pas d'écran de règles, Inès explique chaque geste au moment de le faire
	renderNote(); showClock();
	ev("start");
	ev("missions", STEPS_UI.map(([k, t], i) => [`${i} · ${t}`, () => jump(k)]));
	run();
	if(window.campus) window.campus.game = { S, W, docs, jump, net, plugs, LAP,
		at:o => { const p = (o.getWorldPosition ? o.getWorldPosition(new THREE.Vector3()) : o.clone()).project(camera); return [Math.round((p.x + 1)/2*innerWidth), Math.round((1 - p.y)/2*innerHeight)]; },
		where:(id, px, py) => { const D = docs[id]; const p = D.g.localToWorld(new THREE.Vector3((px/D.W - .5)*D.w, .1, (py/D.H - .5)*D.h)).project(camera); return [Math.round((p.x + 1)/2*innerWidth), Math.round((1 - p.y)/2*innerHeight)]; },
		auto:() => { if(btnAuto) btnAuto(); else if(input && input.auto) input.auto(); } };
}
