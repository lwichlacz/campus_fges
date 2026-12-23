/* « Le comité de 10 h » — mini-jeu du Master Contrôle de Gestion & Audit Organisationnel (ISEA), clé « comite ».
   Le métier : contrôleur de gestion en alternance. Un seul dossier, à la façon de CFA et DGP : l'Atelier Delvaux
   (fabricant fictif de canapés à Halluin) va arrêter sa gamme « Sur-mesure », qui « perd de l'argent » d'après le
   tableau de bord. Le comité de direction se réunit à 10 h. Et si c'était le modèle de coûts qui mentait ?
   Quatre décors (salle du comité, entrepôt à racks, atelier des tapissiers, bureau du contrôle de gestion), un geste
   par étape, aucun repris de CFA ni de CCA :
     A · la salle du comité, 8 h 55 (ouverture à chaud) : tirer la barre du Sur-mesure hors de l'écran pour l'éclater
         en blocs de coûts posés sur la table, et toucher celui qui ne tient pas, avant que la PDG n'appuie sur le bouton ;
     B · l'entrepôt : faire coulisser les deux tables de la requête SQL pour choisir la clé de jointure, puis l'exécuter,
         jusqu'à retrouver les 412 retours de SAP — Power BI, SQL, data management ;
     C · l'atelier : rebrancher les câbles du tableau de répartition, chaque centre de coûts sur son inducteur (méthode
         ABC, prix interne du carbone), et voir les marges basculer en direct ;
     D · le bureau : sur le tableau blanc, faire glisser les aimants de la matrice des habilitations SAP, entre trois
         salariés et le robot RPA, jusqu'à ce que plus rien n'étincelle — contrôle interne, audit des SI ;
     E · le bureau, l'écran : faire glisser la fenêtre d'entraînement du modèle de prévision (IA) le long des années ;
     F · la salle du comité : régler le prix, les interrupteurs de la console, et présenter au comité (PDG, élu du CSE,
         actionnaire néerlandais en anglais, responsable RSE).
   Sociétés, personnes et chiffres sont fictifs ; contenu à relire par l'équipe du master (docs/validation-master-cgao.md). */
import { createBureau, THREE } from "./bureau.js?v=ed4f4a85f4";
import { mountTable, MOBILE } from "./table.js?v=ed4f4a85f4";
import { modele, meuble, grain, guideGeste } from "./rendu.js?v=ed4f4a85f4";
import { jpoCard } from "./jpo.js?v=ed4f4a85f4";
import { palier } from "./palier.js?v=ed4f4a85f4";

const COURSES = {
	cg:     ["M1", "Contrôle de gestion · Comptabilité de gestion", "Coûts complets, clés de répartition : le coût d'un produit dépend de la façon dont on répartit les charges indirectes."],
	data:   ["M1 · M2", "SQL · Power BI · Data management", "Une jointure sur la mauvaise clé multiplie les lignes : un tableau de bord n'est juste que si sa requête l'est."],
	abc:    ["M1", "Contrôle de gestion industriel · Méthode ABC", "Chaque activité (stocker, reprendre un retour, lancer une série, concevoir) a son inducteur : ce qui la fait varier."],
	env:    ["M2", "Contrôle de gestion environnemental", "Un prix interne du carbone fait entrer les émissions dans les coûts, et donc dans les décisions."],
	sap:    ["M1", "SAP · Systèmes d'information de gestion", "Les habilitations d'un ERP se lisent comme une matrice : qui peut faire quoi, et avec qui."],
	ci:     ["M2", "Contrôle interne · Risques opérationnels et IT · Audit des SI", "Séparation des tâches : qui crée un fournisseur ne valide pas son paiement, qui valide ne paie pas."],
	rpa:    ["M2", "RPA et intelligence artificielle appliquée", "Un robot logiciel a des droits comme un salarié ; un modèle prédictif se réentraîne et se surveille."],
	budget: ["M1 · M2", "Contrôle de gestion S1 · S2 · Simulation budgétaire", "Prix, coûts, capacité : on simule avant de décider, et on chiffre chaque scénario."],
	change: ["M2", "Management du changement · Gouvernance", "Une décision de gestion se défend devant un comité : direction, salariés, actionnaires."],
	comfi:  ["M2", "Financial communication", "Les actionnaires étrangers lisent la marge d'EBIT, et ils la lisent en anglais."],
	alt:    ["Après le master", "Alternance · partenariat DFCG", "Deux ans en alternance, et un partenariat avec la DFCG, l'association des directeurs financiers et contrôleurs de gestion."]
};
const TABS = [["A", "Tableau de bord", "dash"], ["B", "Requête", "sql"], ["C", "Coûts", "abc"], ["D", "Habilitations", "sod"], ["E", "Prévision", "prev"], ["F", "Comité", "comite"]];
const TIMELINE = TABS.map(([l, n, k]) => [n, l, [k]]);
const kE = v => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(Math.round(v)).toLocaleString("fr-FR") + " k€";
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" })[c]);
const NAVY = "#0f3168", PRUNE = "#872850", INK = "#1b2433", TEAL = "#1d6f7a", GREEN = "#2f7a4a", RED = "#b3261e", AMBER = "#d89b1d", OAK = "#b48a5a";
const SERIF = "Tiempos Headline, Newsreader, Times New Roman, serif";
const MONO = "Consolas,'Courier New',monospace";

/* ---------- A · la gamme Sur-mesure, au modèle actuel (k€) ---------- */
const SM = { ca:1740, mat:600, mod:360, ind:846 };      // 600 canapés : 2 900 € pièce ; 1 000 € de matière, 25 h de MOD
const CL = { ca:4320, dir:2800 };                         // Classique : 4 000 canapés à 1 080 €, 700 € de coûts directs

/* ---------- B · la requête des retours ---------- */
const COLS_C = ["commande_id", "client_id", "modele", "date_cmd"];
const COLS_R = ["retour_id", "client_id", "commande_id", "motif", "date_retour"];
const JOIN = {
	"client_id=client_id":     { n:1247, c:905, s:342 },
	"commande_id=commande_id": { n:412, c:380, s:32 },
	"retour_id=commande_id":   { n:9, c:7, s:2 },
	"commande_id=client_id":   { n:3, c:3, s:0 },
	"client_id=commande_id":   { n:2, c:2, s:0 },
	"retour_id=client_id":     { n:4, c:3, s:1 },
	"date_retour=date_cmd":    { n:57, c:41, s:16 }
};

/* ---------- C · les centres de coûts, les inducteurs (part du Classique) ---------- */
const POOLS = [
	{ k:"stock", n:"Stockage · 2 entrepôts", v:760, good:"m3" },
	{ k:"sav", n:"SAV · reprise des retours", v:600, good:"ret" },
	{ k:"lanc", n:"Lancements de série", v:300, good:"lanc" },
	{ k:"conc", n:"Conception · bureau d'études", v:400, good:"be" },
	{ k:"co2", n:"Carbone · 2 000 t × 100 €", v:200, good:"co2" }
];
const DRIVERS = [
	{ k:"mod", n:"Heures de MOD", c:24/39, q:"24 000 h · 15 000 h" },
	{ k:"m3", n:"m³·mois en stock", c:.95, q:"95 % · 5 %" },
	{ k:"ret", n:"Retours clients", c:380/412, q:"380 · 32" },
	{ k:"lanc", n:"Lancements", c:.2, q:"30 · 120" },
	{ k:"be", n:"Heures de bureau d'études", c:.25, q:"1 500 h · 4 500 h" },
	{ k:"co2", n:"Tonnes de CO₂", c:.9, q:"1 800 t · 200 t" }
];
const ADMIN = [86, 54];                // administration (140 k€) : reste répartie sur les heures de MOD

/* ---------- D · la matrice des habilitations SAP ---------- */
const ROLES = [
	{ k:"creer", n:"Créer un fournisseur", t:"XK01" },
	{ k:"saisir", n:"Saisir une facture", t:"MIRO" },
	{ k:"valider", n:"Valider le bon à payer", t:"MRBR" },
	{ k:"payer", n:"Émettre le virement", t:"F110" }
];
const HOLDERS = [
	{ k:"bot", n:"BOT_AP01", s:"robot RPA" },
	{ k:"julie", n:"Julie", s:"comptable fournisseurs" },
	{ k:"sonia", n:"Sonia", s:"acheteuse" },
	{ k:"marc", n:"Marc", s:"trésorier" }
];
const SOD0 = { creer:0, saisir:0, valider:0, payer:3 };

/* ---------- E · les ventes du Classique, et le carnet de commandes ---------- */
const YEARS = [2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];
const SALES = [4600, 4700, 4750, 5900, 6600, 4500, 4350, 4200, 4100, 4000];
const CARNET = 3850, WIN = 5;
function forecast(i0){
	const xs = YEARS.slice(i0, i0 + WIN), ys = SALES.slice(i0, i0 + WIN);
	const mx = xs.reduce((a, b) => a + b)/WIN, my = ys.reduce((a, b) => a + b)/WIN;
	let num = 0, den = 0; xs.forEach((x, i) => { num += (x - mx)*(ys[i] - my); den += (x - mx)**2; });
	return Math.round(my + num/den*(2027 - mx));
}

/* ---------- F · le comité ---------- */
function simul(p, stop, cancel){
	const ebit = -100 + 43.2*p + (cancel ? 340 : 0) + (stop ? -240 : 0);
	const ca = CL.ca*(1 + p/100) + (stop ? 0 : SM.ca);
	const co2 = 2000 - (cancel ? 600 : 0) - (stop ? 200 : 0);
	return { ebit, ca, pct:ebit/ca*100, co2, jobs:stop ? -12 : 0 };
}

const EXTRA_CSS = `
/* le carnet du contrôleur de gestion : un cahier à spirale, petits carreaux, les post-it jaunes du DAF */
.tb.cm .tb-tl,.tb.cm .tb-bubble{display:none!important}
.tb.cm .tb-chip{background:${TEAL};color:#fff;box-shadow:0 4px 12px rgba(10,40,45,.3)}
.tb.cm .tb-x{background:${INK};color:#fff}
.tb.cm .tb-m{background:rgba(250,252,252,.95)}
.tb.cm .tb-m.cl b,.tb.cm .tb-m.sm b{color:${TEAL}}.tb.cm .tb-m.err b{color:${RED}}
.tb.cm .tb-hint{background:${TEAL};color:#fff}
.tb.cm .tb-wrap{background:#2d3a3f;padding:24px 14px 12px;box-sizing:border-box;border-radius:10px;box-shadow:0 22px 44px rgba(10,20,25,.45);scrollbar-width:thin;overscroll-behavior:contain}
@media (min-width:${MOBILE}px){ .tb.cm .tb-wrap{top:56px;right:16px;bottom:14px;width:404px} }
@media (max-width:${MOBILE - 1}px){ .tb.cm .tb-wrap{padding:20px 8px 0;border-radius:14px 14px 0 0} }
.tb.cm .tb-card{border:0;border-radius:3px;padding:20px 16px 20px 18px;box-shadow:0 2px 6px rgba(0,0,0,.3);font-variant-numeric:tabular-nums;position:relative;
	background:#fdfdfa;background-image:linear-gradient(rgba(29,111,122,.10) 1px,transparent 1px),linear-gradient(90deg,rgba(29,111,122,.10) 1px,transparent 1px);background-size:10px 10px}
.cm-spiral{position:absolute;left:14px;right:14px;top:-17px;height:26px;display:flex;justify-content:space-between;pointer-events:none}
.cm-spiral i{display:block;width:9px;height:26px;border-radius:5px;border:2.5px solid #b9c0c4;border-bottom-color:#7d868b;background:transparent}
.cm-hd{display:flex;justify-content:space-between;gap:10px;align-items:flex-start;border-bottom:2px solid ${TEAL};padding-bottom:6px;margin-bottom:8px}
.cm-hd b{display:block;font:300 16px/1.2 ${SERIF};color:${INK}}
.cm-hd small{display:block;font-size:11px;font-weight:700;color:#66707a}
.cm-steps{flex:none;display:flex;gap:3px}
.cm-steps span{display:block;width:17px;height:17px;border-radius:50%;font:800 9.5px/17px Inter,Arial,sans-serif;text-align:center;color:#fff;background:#b4bcc2}
.cm-steps span.past{background:${GREEN}}.cm-steps span.now{background:${TEAL};box-shadow:0 0 0 3px rgba(29,111,122,.25)}
.cm-k{font-size:10.5px;font-weight:900;letter-spacing:.12em;text-transform:uppercase;color:${TEAL}}
.cm-h{font:300 21px/1.15 ${SERIF};margin:2px 0 6px;color:${INK}}
.cm-p{margin:0 0 9px;color:#3b434c;font-size:14px;line-height:1.5}
.cm-p b{color:${INK}}
.cm-ok{color:${GREEN};font-weight:800;font-size:13.5px;margin:4px 0}
.cm-tbl{width:100%;border-collapse:collapse;font-size:13px;margin:6px 0;background:rgba(255,255,255,.75)}
.cm-tbl td,.cm-tbl th{padding:4px 3px;border-top:1px solid #d5dcde;text-align:right}
.cm-tbl th{font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:#5f7076;border-top:0}
.cm-tbl td:first-child,.cm-tbl th:first-child{text-align:left}
.cm-tbl .neg{color:${RED};font-weight:800}.cm-tbl .pos{color:${GREEN};font-weight:800}
.cm-log{background:#1f2629;color:#cfe3d8;border-radius:4px;padding:8px 10px;margin:6px 0 10px;font:12px/1.5 ${MONO}}
.cm-log small{display:block;color:#8fb3a3;font:800 10px Inter,Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;margin-bottom:3px}
.cm-quote{background:#fff;border-left:4px solid ${TEAL};border-radius:3px;padding:8px 11px;margin:6px 0 10px;font-size:13.5px;line-height:1.45;color:#323a40}
.cm-quote small{display:block;font-size:10.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:${TEAL};margin-bottom:3px}
.cm-quote[lang=en]{font-style:italic}
.cm-notes:empty{display:none}
.cm-note{margin:12px 6px 10px 4px;padding:10px 12px 12px;background:#fff3a6;box-shadow:0 6px 12px rgba(60,50,0,.18);transform:rotate(-1.2deg);font:500 15px/1.35 "Segoe Print","Comic Sans MS",Inter,sans-serif;color:#3d3510;animation:cmIn .35s both}
.cm-note small{display:block;font:800 9.5px Inter,Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#8a7a1a;margin-bottom:3px}
@keyframes cmIn{from{opacity:0;transform:translateY(6px) rotate(-1.2deg)}to{opacity:1;transform:rotate(-1.2deg)}}
.cm-course{background:#fff;border:1.5px solid ${PRUNE};border-left-width:6px;border-radius:4px;padding:8px 11px;margin:9px 0 4px;animation:cmIn .35s both;transform:none}
.cm-course .tag{display:block;color:${PRUNE};font-weight:800;font-size:11px;letter-spacing:.04em;margin-bottom:2px}
.cm-course b{display:block;font:300 15px/1.25 ${SERIF};margin-bottom:2px;color:${INK}}
.cm-course span{font-size:12.5px;color:#4f4a55}
.cm-list{list-style:none;padding:0;margin:6px 0;display:grid;gap:3px}
.cm-list li{font-size:13px;font-weight:700;border-bottom:1px dashed #cfd6d8;padding:3px 0}
.cm-list li span{color:${PRUNE};font-weight:900;margin-right:6px}
.cm-done{display:inline-block;border:3px solid currentColor;font:700 13px Inter,Arial,sans-serif;letter-spacing:.14em;padding:3px 9px;border-radius:5px;transform:rotate(-3deg);margin:4px 0 8px}
.tb.cm .tb-go{background:${TEAL};border-radius:8px;font-size:15px;padding:12px}
.tb.cm .tb-alt{border-radius:8px;border:1.5px solid #c3ccce;background:#fbfdfd;color:${INK}}
`;

export function openComite({ formation, audio, isFav, toggleFav, onClose, onEvent, openLead }){
	const play = n => audio && audio.play(n);
	const ev = (...a) => onEvent && onEvent(...a);
	const T = mountTable({
		id:"cm", label:"Dossier Delvaux", hint:"",
		theme:{ bg:"#dcdcd6", paper:"#fdfdfa", paper2:"#eef2f2", ink:INK, dark:INK, accent:TEAL, accentInk:TEAL, gold:AMBER, line:"#d5dcde" },
		mentor:{ name:"", svg:"" }, timeline:TIMELINE, extraCSS:EXTRA_CSS, noTimeline:true,
		meters:[
			{ k:"cl", label:"Marge Classique", icon:"🛋️", cls:"cl", fmt:v => kE(v) },
			{ k:"sm", label:"Marge Sur-mesure", icon:"✂️", cls:"sm", fmt:v => kE(v) },
			{ k:"err", label:"Erreurs", icon:"✎", cls:"err", fmt:v => Math.round(v) }
		]
	});
	let closed = false;
	T.onClose(() => { closed = true; guide.dispose(); onClose && onClose(); });
	const { later, meter, card } = T;

	/* ================= l'Atelier Delvaux : quatre lieux sur une seule scène ================= */
	// salle du comité (x ≈ 0) · entrepôt à racks (x ≈ 70) · atelier des tapissiers (x ≈ 140) · bureau du contrôle de gestion (x ≈ 214)
	const VIEWS = {
		dash:[0, 10, 24, 0, 6, -8], tour:[1, 12, 19, 1, 3.5, 0], sql:[70, 21, 12, 70, 0, -.4], abc:[138, 22, 14, 138, 0, -.4],
		sod:[204, 8.5, 17, 204, 7.5, -14], prev:[224, 8.5, 17, 224, 7.5, -14], comite:[0, 19, 21, 0, 3, -5], fin:[0, 13, 26, 0, 6, -8]
	};
	const W = createBureau(T.canvas, { views:VIEWS, bg:"#dcdcd6", fog:[95, 230], sunPos:[10, 28, 14], ring:TEAL });
	T.bind(W);
	{ const v = VIEWS.dash; W.camera.position.set(v[0], v[1], v[2]); W.controls.target.set(v[3], v[4], v[5]); }
	const { scene, M, mesh, box, cyl, tex, hitBox, label, relabel, anim, fly, popIn, wiggle, doc } = W;
	const guide = guideGeste(T.root, W.camera, T.canvas); W.onFrame(guide.update);
	T.canvas.addEventListener("pointerdown", () => guide.hide());
	const FY = -11, WZ = -14.6;                     // le sol ; le mur du fond
	const wallPlane = z => new THREE.Plane(new THREE.Vector3(0, 0, 1), -z);
	const onWall = (D, x, y, z = WZ + .2) => { D.g.rotation.x = Math.PI/2; D.g.position.set(x, y, z); D.g.updateMatrixWorld(true); return D; };
	// les zones à toucher posées par une étape : retirées à la suivante (un objet retiré de la scène resterait touchable)
	const stepTaps = [];
	const tapOn = h => { W.tapHits.push(h); stepTaps.push(h); return h; };

	/* --- le sol : un béton ciré clair, des murs peints --- */
	{ const t = grain(W.renderer, "#a9a79f", { w:3, h:3, tilt:3, n:5200, flecks:["rgba(0,0,0,.06)", "rgba(255,255,255,.07)"], repeat:[40, 10] });
		mesh(new THREE.PlaneGeometry(420, 120), new THREE.MeshStandardMaterial({ map:t, roughness:.9 }), 110, FY, 0).rotation.x = -Math.PI/2; }
	const wood = c => new THREE.MeshStandardMaterial({ map:grain(W.renderer, c, { w:120, h:1.6, tilt:.01, n:2200, flecks:["rgba(0,0,0,.12)", "rgba(255,230,190,.07)"] }), roughness:.45 });
	function table(x, z, w, d, mat, legs = "#2b2f36"){
		const g = new THREE.Group(); scene.add(g);
		g.add(box(w, .6, d, mat, x, -.6, z));
		for(const sx of [-1, 1]) for(const sz of [-1, 1]) g.add(box(.7, 10.4, .7, M(legs, { metalness:.5, roughness:.4 }), x + sx*(w/2 - 1), FY, z + sz*(d/2 - 1)));
		return g;
	}

	/* --- la salle du comité : mur bleu canard, l'écran, la table, le gros bouton rouge --- */
	scene.add(mesh(new THREE.PlaneGeometry(60, 34), M("#dfe6e6"), 0, FY + 17, WZ - .4));
	for(let i = 0; i < 12; i++) scene.add(box(.5, 34, .4, M("#c89d6c", { roughness:.6 }), -27.5 + i*5, FY, WZ - .2));   // les tasseaux de chêne
	table(0, 0, 30, 13, wood("#5b4330"));
	const tvFrame = box(23, 13.4, .8, M("#16191d", { roughness:.35, metalness:.3 }), 0, 2.4, WZ + .2); scene.add(tvFrame);
	{ const t = tex(512, 120, (x, w, h) => { x.fillStyle = "#dfe6e6"; x.fillRect(0, 0, w, h); x.fillStyle = TEAL; x.font = `300 56px ${SERIF}`; x.textAlign = "center"; x.fillText("Atelier Delvaux", w/2, 62); x.fillStyle = "#56656b"; x.font = "700 22px Inter,Arial,sans-serif"; x.fillText("CANAPÉS · HALLUIN · DEPUIS 1962", w/2, 102); });
		scene.add(mesh(new THREE.PlaneGeometry(12, 2.8), new THREE.MeshBasicMaterial({ map:t }), -19, 18.5, WZ + .1)); }
	const TV = { mode:"bars", pull:0, sim:null };
	const tv = onWall(doc(22, 12.4, (x, w, h) => drawTV(x, w, h), { paper:"#101317", thick:.1, px:64 }), 0, 9.1, WZ + .65);
	scene.add(tv.g);
	// le bouton d'arrêt du Sur-mesure, sous la main de la PDG
	const stopBtn = new THREE.Group(); stopBtn.position.set(10, 0, 3.6); scene.add(stopBtn);
	stopBtn.add(cyl(1.6, 1.8, .5, M("#2b2f36", { roughness:.4 }), 0, 0, 0), cyl(1.1, 1.1, .5, M("#c62828", { roughness:.3, emissive:"#3a0505" }), 0, .5, 0));
	const stopRing = mesh(new THREE.TorusGeometry(2.3, .12, 8, 60), new THREE.MeshBasicMaterial({ color:RED })); stopRing.rotation.x = Math.PI/2; stopRing.position.y = .3; stopBtn.add(stopRing);
	const stopLab = label("ARRÊTER LE SUR-MESURE", { size:.5, bg:RED }); stopLab.position.set(0, 2.8, 0); stopBtn.add(stopLab);
	// les chevalets du comité, côté fenêtre : quatre voix, quatre voyants
	const VOICES = [
		{ k:"pdg", n:"Hélène Delvaux", s:"PDG" }, { k:"cse", n:"Rachid Ammar", s:"élu du CSE" },
		{ k:"nl", n:"Pieter de Vries", s:"actionnaire (NL)" }, { k:"rse", n:"Inès Carpentier", s:"responsable RSE" }
	];
	const placards = VOICES.map((v, i) => {
		const g = new THREE.Group(); g.position.set(-10.5 + i*7, 0, -4.6); scene.add(g);
		const D = doc(5.2, 1.6, (x, w, h) => { x.fillStyle = "#fdfdfa"; x.fillRect(0, 0, w, h); W.T(x, v.n, w/2, h*.5, 34, { a:"center", f:SERIF, c:INK }); W.T(x, v.s.toUpperCase(), w/2, h*.86, 20, { a:"center", w:800, c:TEAL }); }, { thick:.08 });
		D.g.rotation.x = Math.PI/2 - .35; D.g.position.set(0, 1.1, 0); g.add(D.g);
		g.add(box(5.4, .3, 1.4, M("#2b2f36"), 0, 0, .2));
		const lamp = mesh(new THREE.SphereGeometry(.42, 16, 12), M("#6b7378", { roughness:.3 }), 2.2, 2.4, -.2); g.add(lamp);
		g.visible = false;
		return { ...v, g, lamp, set(c){ lamp.material = c ? M(c, { emissive:c, emissiveIntensity:.7, roughness:.3 }) : M("#6b7378", { roughness:.3 }); } };
	});

	/* --- A · la tour des coûts du Sur-mesure, et la colonne de verre de son chiffre d'affaires --- */
	const tour = W.group("tour");
	const HK = 1/200;                                   // 200 k€ = 1 unité de hauteur
	const BLOCKS = [
		{ k:"mat", n:"Matière", v:SM.mat, c:"#8a9aa3" },
		{ k:"mod", n:"Main-d'œuvre directe", v:SM.mod, c:"#5f8f86" },
		{ k:"ind", n:"Frais indirects répartis", v:SM.ind, c:"#c98a3a" }
	];
	{
		let y = 0;
		BLOCKS.forEach(b => {
			const h = b.v*HK, g = new THREE.Group(); g.position.set(-2.4, y, 2); tour.add(g);
			g.add(box(3.6, h - .06, 3.6, M(b.c, { roughness:.55 }), 0, 0, 0));
			const l = label(`${b.n} · ${b.v} k€`, { size:.46, bg:INK }); l.position.set(0, h/2, 2.2); g.add(l);
			const hit = hitBox(4, h, 4, 0, h/2, 0); hit.userData.tap = "blk:" + b.k; g.add(hit); W.tapHits.push(hit);
			b.g = g; b.home = g.position.clone(); y += h;
		});
		const ca = mesh(new THREE.BoxGeometry(3.6, SM.ca*HK, 3.6), M("#9fd3d6", { transparent:true, opacity:.38, roughness:.05 }), 2.6, SM.ca*HK/2, 2); tour.add(ca);
		const l = label(`Chiffre d'affaires · ${SM.ca.toLocaleString("fr-FR")} k€`, { size:.46, bg:TEAL }); l.position.set(2.6, SM.ca*HK + 1, 2); tour.add(l);
		const o = label("−66 k€", { size:.5, bg:RED }); o.position.set(-2.4, (SM.mat + SM.mod + SM.ind)*HK + .9, 2); tour.add(o);
	}

	/* --- B · l'entrepôt : racks orange et bleus, canapés filmés, l'établi des données --- */
	{
		const up = M("#e07b1a", { roughness:.5 }), beam = M("#1f4e8c", { roughness:.5 }), film = M("#e9eef0", { transparent:true, opacity:.82, roughness:.15 });
		for(let r = 0; r < 4; r++){
			const x0 = 48 + r*12;
			for(const dx of [0, 10.4]) for(const dz of [-13.6, -10.2]) scene.add(box(.4, 30, .4, up, x0 + dx, FY, dz));
			for(let l = 0; l < 4; l++){
				scene.add(box(10.8, .45, .3, beam, x0 + 5.2, FY + 2 + l*7, -13.6), box(10.8, .45, .3, beam, x0 + 5.2, FY + 2 + l*7, -10.2));
				for(let s = 0; s < 2; s++) if((r + l + s) % 3) scene.add(box(4.4, 3.2, 3, film, x0 + 2.8 + s*5, FY + 2.5 + l*7, -11.9));
			}
		}
		scene.add(mesh(new THREE.PlaneGeometry(56, 34), M("#d5d8d6"), 70, FY + 17, -16));
		for(const z of [5, 12]) { const m = mesh(new THREE.PlaneGeometry(48, .35), M(AMBER), 70, FY + .02, z); m.rotation.x = -Math.PI/2; scene.add(m); }
		table(70, 0, 28, 12, M("#cfd3d6", { metalness:.4, roughness:.35 }), "#e07b1a");
		const l = label("ENTREPÔT 2 · loué en 2022", { size:.6, bg:"#1f4e8c" }); l.position.set(70, 20, -12); scene.add(l);
	}

	/* --- C · l'atelier : carcasses de canapés, rouleaux de mousse, machine à coudre --- */
	{
		scene.add(mesh(new THREE.PlaneGeometry(60, 34), brick(), 140, FY + 17, -16));
		table(141, 0, 30, 12, wood("#a57b4f"), "#3a2a1e");
		const frameM = M(OAK, { roughness:.7 });
		for(const [x, z] of [[122, -9], [160, -8.5]]){
			const g = new THREE.Group(); g.position.set(x, FY, z); scene.add(g);
			g.add(box(9, .6, 4, frameM, 0, 2.2, 0), box(9, 4, .6, frameM, 0, 2.2, -1.7), box(.6, 2.6, 4, frameM, -4.2, 2.8, 0), box(.6, 2.6, 4, frameM, 4.2, 2.8, 0));
			for(const sx of [-4, 4]) for(const sz of [-1.6, 1.6]) g.add(box(.5, 2.2, .5, frameM, sx, 0, sz));
		}
		for(let i = 0; i < 4; i++){ const m = mesh(new THREE.CylinderGeometry(1.4, 1.4, 6, 22), M(["#e8d36a", "#9cc7d8", "#e8d36a", "#f0e6c8"][i], { roughness:.9 }), 166 + (i % 2)*3, FY + 1.4 + Math.floor(i/2)*2.8, -12 + (i % 2)); m.rotation.z = Math.PI/2; scene.add(m); }
		const l = label("ATELIER · 46 tapissiers", { size:.6, bg:INK }); l.position.set(140, 20, -13); scene.add(l);
	}
	function brick(){
		const t = tex(256, 128, (x, w, h) => { x.fillStyle = "#94634a"; x.fillRect(0, 0, w, h); for(let r = 0; r < 8; r++) for(let c = 0; c < 5; c++){ x.fillStyle = ["#a26c51", "#8b5a42", "#ab7559", "#84543e"][(r*3 + c) % 4]; x.fillRect(c*52 + (r % 2)*26 - 26, r*16 + 1, 50, 14); } });
		t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 3);
		return new THREE.MeshStandardMaterial({ map:t, roughness:.9 });
	}

	/* --- D, E · le bureau du contrôle de gestion : tableau blanc et grand écran --- */
	scene.add(mesh(new THREE.PlaneGeometry(56, 34), M("#eef0ec"), 214, FY + 17, WZ - .4));
	scene.add(box(19.4, 11.4, .5, M("#c9ced2", { metalness:.6, roughness:.3 }), 204, 2.3, WZ - .1));      // le cadre du tableau blanc
	scene.add(box(18.6, 11, .8, M("#101317", { roughness:.35, metalness:.3 }), 224, 2.5, WZ - .1));       // l'écran
	table(214, 1, 26, 8, wood("#c9b08a"));

	/* --- le mobilier (Kenney CC0), quand il arrive --- */
	modele("modeles/mobilier.glb").then(gl => {
		if(closed) return;
		const put = (n, o) => meuble(gl, n, { parent:scene, ...o });
		const tone = col => m => { const hsl = {}; m.color.getHSL(hsl); if(hsl.s < .25) return m; const c = m.clone(); c.color.set(col); return c; };
		for(const x of [-10.5, -3.5, 3.5, 10.5]) put("chairModernCushion", { h:12, x, y:FY, z:9.6, ry:Math.PI, tint:tone(TEAL) });
		put("pottedPlant", { h:13, x:-24, y:FY, z:-11 }); put("pottedPlant", { h:12, x:247, y:FY, z:-11 });
		put("chairDesk", { h:11, x:209, y:FY, z:7, ry:Math.PI }); put("chairDesk", { h:11, x:219, y:FY, z:7, ry:Math.PI });
		put("cardboardBoxClosed", { w:4, x:88, y:FY, z:-6, ry:.3 }); put("cardboardBoxClosed", { w:3.2, x:91.5, y:FY, z:-5, ry:-.2 });
		put("lampSquareFloor", { h:15, x:244, y:FY, z:-12 });
	}).catch(() => {});

	/* ================= l'écran du comité ================= */
	function drawTV(x, w, h){
		const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#16202a"); g.addColorStop(1, "#0d1217"); x.fillStyle = g; x.fillRect(0, 0, w, h);
		if(TV.mode === "bars"){
			W.T(x, "Tableau de bord · marge par gamme 2026", 44, 70, 38, { w:700, c:"#eaf2f4" });
			W.T(x, "Modèle actuel : frais indirects répartis au prorata des heures de main-d'œuvre directe", 44, 112, 24, { c:"#8fa4ad" });
			const zero = h*.62, sc = 1.2;
			x.fillStyle = "#3b4a55"; x.fillRect(80, zero, w - 160, 3);
			const bar = (cx, v, name, sub, pull = 0) => {
				const top = v >= 0 ? zero - v*sc - pull : zero, hh = Math.abs(v)*sc + pull;
				x.fillStyle = v >= 0 ? "#3fae6b" : "#e0544a"; x.beginPath(); x.roundRect(cx - 120, top, 240, Math.max(4, hh), 8); x.fill();
				if(pull > 4){ x.strokeStyle = "rgba(255,255,255,.65)"; x.setLineDash([12, 10]); x.lineWidth = 3; x.strokeRect(cx - 124, top - 4, 248, hh + 8); x.setLineDash([]); }
				W.T(x, kE(v), cx, v >= 0 ? top - 18 : top + hh + 46, 40, { a:"center", w:800, c:v >= 0 ? "#8fe0ae" : "#ff9a90" });
				W.T(x, name, cx, h - 70, 34, { a:"center", w:700, c:"#eaf2f4" });
				W.T(x, sub, cx, h - 34, 22, { a:"center", c:"#8fa4ad" });
			};
			bar(w*.3, 166, "Le Classique", "4 000 canapés · série");
			bar(w*.7, -66, "Le Sur-mesure", "600 canapés · à la commande", TV.pull);
			if(!TV.pulled){ W.T(x, "⚠ Proposition au comité : arrêt de la gamme", w*.7, 160, 26, { a:"center", w:800, c:"#ffb4ab" }); }
			return;
		}
		// la simulation du comité
		const s = TV.sim; if(!s) return;
		W.T(x, "Simulation 2027 · comité de direction", 44, 70, 38, { w:700, c:"#eaf2f4" });
		W.T(x, "Coûts ABC, prix interne du carbone compris", 44, 112, 24, { c:"#8fa4ad" });
		const cell = (i, k, v, c) => { const cx = 44 + (i % 2)*(w/2 - 30), cy = 170 + Math.floor(i/2)*230; x.fillStyle = "rgba(255,255,255,.06)"; x.beginPath(); x.roundRect(cx, cy, w/2 - 74, 200, 14); x.fill(); W.T(x, k, cx + 26, cy + 52, 26, { w:700, c:"#8fa4ad" }); W.T(x, v, cx + 26, cy + 150, 76, { w:800, c }); };
		cell(0, "Résultat d'exploitation (EBIT)", kE(s.ebit), s.ebit >= 0 ? "#8fe0ae" : "#ff9a90");
		cell(1, "Marge d'EBIT", s.pct.toLocaleString("fr-FR", { maximumFractionDigits:1, minimumFractionDigits:1 }) + " %", s.pct >= 5 ? "#8fe0ae" : "#ffd27a");
		cell(2, "Émissions de CO₂", Math.round(s.co2).toLocaleString("fr-FR") + " t", "#cfe7ff");
		cell(3, "Emplois à l'atelier", s.jobs ? s.jobs + " postes" : "maintenus", s.jobs ? "#ff9a90" : "#8fe0ae");
	}
	const redrawTV = () => tv.redraw();

	/* ================= le carnet : la fiche du contrôleur de gestion ================= */
	const S = { errors:0, learned:[], dashDone:false, timeout:false, run:0, sodFixed:false, win:null, price:0, stop:false, cancel:false, margins:[166, -66] };
	meter("cl", 166); meter("sm", -66); meter("err", 0);
	let tab = "dash";
	function sheet(step, title, body){
		tab = step;
		const n = TABS.findIndex(t => t[2] === step);
		T.show(`<div class="cm-spiral">${"<i></i>".repeat(14)}</div>
			<header class="cm-hd"><div><b>Atelier Delvaux · comité de direction, 10 h</b><small>Contrôle de gestion · ton carnet d'alternant</small></div><div class="cm-steps">${TABS.map(([l], i) => `<span class="${i < n || step === "fin" ? "past" : i === n ? "now" : ""}">${l}</span>`).join("")}</div></header>
			${title}${body}<div class="cm-notes" data-notes></div><div data-live></div>`);
	}
	const live = html => { const el = card.querySelector("[data-live]"); if(el) el.innerHTML = html; };
	const append = html => { const el = card.querySelector("[data-live]"); if(el){ el.insertAdjacentHTML("beforeend", html); T.scrollEnd(); } };
	function note(text){ const el = card.querySelector("[data-notes]"); if(!el) return; el.innerHTML = `<div class="cm-note"><small>Post-it de Karim Benali, DAF</small>${text}</div>`; T.scrollEnd(); }
	const clearNote = () => { const el = card.querySelector("[data-notes]"); if(el) el.innerHTML = ""; };
	const h2 = (k, t) => `<div class="cm-k">${k}</div><h2 class="cm-h">${t}</h2>`;
	function course(k){ const [y, n, t] = COURSES[k]; if(!S.learned.includes(k)) S.learned.push(k); return `<div class="cm-course"><span class="tag">📚 Master CGAO · ${y}</span><b>${n}</b><span>${t}</span></div>`; }
	const go = (a, t) => `<button class="tb-go" data-a="${a}">${t}</button>`;
	function stage(t, step){ T.stage(t, step); if(VIEWS[step]) W.look(step); ev("stage", t); T.showHint(""); guide.hide(); }
	function err(){ S.errors++; meter("err", S.errors); play("bad"); ev("err"); }
	function margins(cl, sm){ S.margins = [cl, sm]; meter("cl", cl); meter("sm", sm); }
	function enter(){ for(const h of stepTaps.splice(0)){ const i = W.tapHits.indexOf(h); if(i >= 0) W.tapHits.splice(i, 1); } W.reset(); clearNote(); W.only([]); guide.hide(); placards.forEach(P => { P.g.visible = false; P.set(null); }); }

	/* ================= A · le tableau de bord (ouverture à chaud) ================= */
	function dash(){
		enter(); stage("A · Le tableau de bord", "dash");
		const hot = !S.dashDone;
		TV.mode = "bars"; TV.pull = 0; TV.pulled = false; redrawTV();
		BLOCKS.forEach(b => { b.g.position.copy(b.home); b.g.scale.setScalar(1); });
		stopBtn.visible = true; stopRing.scale.setScalar(1);
		sheet("dash", h2(hot ? `Mini-jeu · ${esc(formation.name)}` : "Tableau de bord", "8 h 55, la salle du comité"), `${hot ? `<p class="cm-p">Contrôleur de gestion en alternance à l'<b>Atelier Delvaux</b> (fabricant fictif de canapés), tu entres dans la salle. Le tableau de bord est formel : le <b>Sur-mesure perd 66 000 €</b>. La PDG a déjà la main sur le bouton.</p>` : ""}
			<div class="cm-quote"><small>Hélène Delvaux, PDG</small>« Les chiffres sont clairs : on arrête le Sur-mesure. Douze tapissiers de moins, et on respire. Vous avez une objection ? »</div>
			<p class="cm-p"><b>Tire la barre rouge vers le haut</b>, hors de l'écran : ouvre-la pour voir de quoi elle est faite.</p>`);
		T.showHint("✋ Tire la barre du Sur-mesure vers le haut");
		const bx = tv.at(tv.c.width*.7, tv.c.height*.62 + 40);
		const handle = new THREE.Group(); handle.position.copy(bx); W.dyn.add(handle);
		const hit = hitBox(5, 5, 1.2, 0, 0, 0); handle.add(hit);
		guide.show(bx, "up");
		let y0 = null, done = false;
		W.setDrags([{ id:"bar", hit, g:handle, noRing:true, plane:wallPlane(WZ + 1),
			press(){ y0 = null; },
			move(p){ if(done) return; if(y0 === null){ y0 = p.y; return; } TV.pull = Math.max(0, Math.min(260, (p.y - y0)*64)); redrawTV(); },
			drop(){ if(done) return; if(TV.pull > 120){ done = true; explode(); } else { anim(200, k => { TV.pull *= 1 - k; redrawTV(); }); } } }]);
		// le compte à rebours : la PDG appuie dans 45 secondes
		let t = 0, over = false;
		const tick = W.onFrame((now, dt) => {
			if(over || closed) return;
			if(tab !== "dash"){ over = true; tick(); return; }
			t += dt; const k = Math.min(1, t/45);
			stopRing.scale.setScalar(1 - k*.82); stopRing.material.color.set(k > .75 ? (Math.sin(now/90) > 0 ? "#ff3b30" : "#7a1010") : RED);
			if(k >= 1){ over = true; tick(); timeout(); }
		});
		function timeout(){
			if(S.timeout) return; S.timeout = true; err(); play("stamp");
			note("Elle a appuyé… puis s'est ravisée : « Bon. Vous avez jusqu'à 10 h pour me prouver le contraire. » La prochaine fois, regarde d'abord de quoi la barre est faite.");
		}
		function explode(){
			guide.hide(); play("swipe"); TV.pulled = true; TV.pull = 0; redrawTV(); W.setDrags([]);
			// les blocs sortent de l'écran et viennent se poser sur la table
			W.only(["tour"]);
			BLOCKS.forEach((b, i) => { const from = tv.at(tv.c.width*.7, tv.c.height*.5); b.g.position.copy(from); fly(b.g, b.home, { h:3, dur:600 + i*160 }); });
			later(450, () => W.look("tour"));
			T.showHint("☝ Touche le bloc qui ne tient pas");
			append(`<p class="cm-p" style="margin-top:6px">La barre s'ouvre sur la table : ce que coûte le Sur-mesure, empilé, à côté de ce qu'il rapporte. La tour dépasse la colonne de verre de 66 k€. <b>Touche le bloc qui ne tient pas</b>.</p>`);
			W.onTap = id => {
				if(!id || !id.startsWith("blk:")) return;
				const k = id.slice(4), b = BLOCKS.find(q => q.k === k);
				wiggle(b.g);
				if(k === "mat"){ err(); note("La mousse, le tissu, le hêtre : 1 000 € par canapé, relevés sur les nomenclatures SAP. C'est mesuré, rien à redire."); return; }
				if(k === "mod"){ err(); note("25 heures de tapissier par canapé, pointées à l'atelier, à 24 € de l'heure. C'est mesuré aussi."); return; }
				W.onTap = null; over = true; tick(); stopBtn.visible = false; play("chime"); clearNote(); T.showHint("");
				const m = new THREE.MeshStandardMaterial({ color:"#c98a3a", emissive:"#5a2a00", emissiveIntensity:.5, roughness:.5 });
				b.g.children[0].material = m;
				append(`<p class="cm-ok">✓ Les frais indirects : 846 k€.</p><p class="cm-p">L'usine a 2,2 M€ de frais indirects (entrepôts, SAV, lancements, bureau d'études…). Le modèle les répartit au prorata des <b>heures de main-d'œuvre</b> : le Sur-mesure prend 38 % des heures, il hérite de 38 % des frais. Mais ce ne sont pas ses canapés qui remplissent l'entrepôt.</p>
					<div class="cm-quote"><small>Hélène Delvaux</small>« Je vous donne jusqu'à 10 h. Après, j'appuie. »</div>${course("cg")}${hot ? "" : go("sql", "À l'entrepôt : les retours →")}`);
				S.dashDone = true;
				if(hot) later(2400, () => palier({ id:"comite", onEvent, openLead, quit:T.close, accent:TEAL,
					titre:"Le Sur-mesure ne perd peut-être pas d'argent : c'est la clé de répartition qui le charge.",
					texte:"Il reste une heure avant le comité : une requête SQL qui compte mal, une usine à refaire en coûts ABC, un robot qui paie trop, une IA jamais réentraînée… et douze emplois en jeu.",
					suite:"Préparer le comité (≈ 8 min)" }).then(() => sql()));
			};
		}
	}

	/* ================= B · la requête des retours : deux tables qui coulissent ================= */
	function sql(){
		enter(); stage("B · La requête", "sql");
		sheet("sql", h2("SQL · Power BI · data management", "1 247 retours, vraiment ?"), `<p class="cm-p">Sur le tableau de bord Power BI, le Sur-mesure cumule <b>342 retours</b> en 2026 : la PDG y voit une gamme ratée. Mais SAP ne compte que <b>412 avoirs de retour</b> pour toute l'usine, quand Power BI en affiche 1 247. La requête a été écrite par le stagiaire de l'été.</p>
			<p class="cm-p">Sur l'établi de l'entrepôt, les deux tables. Le rail du milieu, c'est la clé de jointure. <b>Fais coulisser chaque table</b> pour mettre face à face les bonnes colonnes, puis <b>exécute la requête</b>.</p>`);
		T.showHint("✋ Fais coulisser les tables, puis Exécuter");
		const RAIL = 1.2, HEAD = 1.5, ROW = 1.15;
		const tableCard = (cols, title, sub, col) => doc(7.2, HEAD + cols.length*ROW + .5, (x, w, h, D) => {
			x.fillStyle = "#fbfcfc"; x.fillRect(0, 0, w, h); x.fillStyle = col; x.fillRect(0, 0, w, HEAD*D.px*.8);
			W.T(x, title, 26, 58, 40, { w:800, c:"#fff", f:MONO }); W.T(x, sub, w - 22, 58, 22, { a:"right", c:"rgba(255,255,255,.8)", w:700 });
			cols.forEach((c, i) => { const y = (HEAD + (i + .5)*ROW)*D.px; const on = D.state.on === i; if(on){ x.fillStyle = "rgba(29,111,122,.16)"; x.fillRect(0, y - ROW*D.px/2, w, ROW*D.px); } W.T(x, c, 30, y + 12, 34, { f:MONO, w:on ? 800 : 400, c:on ? TEAL : INK }); x.fillStyle = "#e3e8ea"; x.fillRect(0, y + ROW*D.px/2 - 2, w, 2); });
		}, { thick:.12 });
		const cC = tableCard(COLS_C, "commandes", "SAP · SD", "#3a5566"), cR = tableCard(COLS_R, "retours", "SAP · SAV", "#7a4a2a");
		const zFor = (D, i) => RAIL + D.h/2 - HEAD - (i + .5)*ROW;            // position de la table pour que la ligne i soit sur le rail
		const S2 = { c:1, r:1 };                                                  // la requête du stagiaire : client_id = client_id
		cC.g.position.set(64.4, 0, zFor(cC, S2.c)); cR.g.position.set(75.6, 0, zFor(cR, S2.r));
		cC.state.on = S2.c; cR.state.on = S2.r; cC.redraw(); cR.redraw(); W.dyn.add(cC.g, cR.g);
		// le rail de jointure, entre les deux tables
		const rail = new THREE.Group(); W.dyn.add(rail);
		rail.add(mesh(new THREE.BoxGeometry(4.2, .3, .5), M(TEAL, { emissive:"#0a3a40", emissiveIntensity:.6, roughness:.3 }), 70, .2, RAIL));
		rail.add(mesh(new THREE.ConeGeometry(.45, 1, 16), M(TEAL), 67.9, .3, RAIL), mesh(new THREE.ConeGeometry(.45, 1, 16), M(TEAL), 72.1, .3, RAIL));
		rail.children[1].rotation.z = Math.PI/2; rail.children[2].rotation.z = -Math.PI/2;
		// la requête, imprimée en haut de l'établi, et le chiffre de SAP
		const q = doc(15.5, 3.4, (x, w, h) => {
			x.fillStyle = "#1f2629"; x.fillRect(0, 0, w, h);
			const k = `${COLS_R[S2.r]}=${COLS_C[S2.c]}`, res = S.lastRun;
			W.T(x, "SELECT c.modele, COUNT(*) AS retours", 24, 46, 28, { f:MONO, c:"#cfe3d8" });
			W.T(x, "FROM retours r JOIN commandes c", 24, 82, 26, { f:MONO, c:"#cfe3d8" });
			const wd = W.T(x, "  ON ", 24, 118, 26, { f:MONO, c:"#cfe3d8" });
			W.T(x, `r.${COLS_R[S2.r]} = c.${COLS_C[S2.c]}`, 24 + wd, 118, 26, { f:MONO, w:800, c:"#ffd27a" });
			W.T(x, "GROUP BY c.modele;", 24, 154, 26, { f:MONO, c:"#cfe3d8" });
			x.fillStyle = "#2c3539"; x.fillRect(w*.6, 20, w*.4 - 20, h - 40);
			if(res){ W.T(x, res.err ? "Erreur" : `${res.n.toLocaleString("fr-FR")} lignes`, w*.8, 90, 44, { a:"center", w:800, c:res.err ? "#ff9a90" : res.n === 412 ? "#8fe0ae" : "#ffd27a", f:MONO }); W.T(x, res.err ? res.err : `Classique ${res.c} · Sur-mesure ${res.s}`, w*.8, 136, 22, { a:"center", c:"#cfe3d8", f:MONO }); }
			else W.T(x, "▶ pas encore exécutée", w*.8, 110, 24, { a:"center", c:"#8fa4ad", f:MONO });
			void k;
		}, { paper:"#1f2629", thick:.08 });
		q.g.position.set(70, 0, -4); W.dyn.add(q.g);
		const sap = label("SAP · avoirs de retour 2026 : 412", { size:.5, bg:"#3a5566" }); sap.position.set(70, 3.4, -6.2); W.dyn.add(sap);
		// le bouton Exécuter
		const run = new THREE.Group(); run.position.set(80.6, 0, -4.2); W.dyn.add(run);
		run.add(box(3.6, .5, 2.2, M("#2b2f36"), 0, 0, 0), box(3, .4, 1.6, M(GREEN, { roughness:.4 }), 0, .5, 0));
		const rl = label("▶ Exécuter", { size:.5, bg:GREEN }); rl.position.set(0, 2, 0); run.add(rl);
		const rh = hitBox(4, 2, 2.6, 0, .6, 0); rh.userData.tap = "run"; run.add(rh); tapOn(rh);
		S.lastRun = JOIN["client_id=client_id"]; q.redraw();
		later(300, () => W.zoomOn(new THREE.Vector3(71.2, 0, -.6), 20, 11));
		guide.show(cR.g, "vert");
		const slide = (D, key, n) => {
			let off = null;
			return { id:key, hit:D.hit, g:D.g, noRing:true,
				press(){ off = null; },
				move(p){ if(off === null){ off = p.z - D.g.position.z; return; } const lo = zFor(D, n - 1), hi = zFor(D, 0); D.g.position.z = Math.max(lo - .4, Math.min(hi + .4, p.z - off)); const i = Math.max(0, Math.min(n - 1, Math.round((RAIL + D.h/2 - HEAD - D.g.position.z)/ROW - .5))); if(D.state.on !== i){ D.state.on = i; S2[key] = i; D.redraw(); q.redraw(); play("clic"); } },
				drop(){ const z = zFor(D, D.state.on); anim(160, k => D.g.position.z += (z - D.g.position.z)*k); } };
		};
		W.setDrags([slide(cC, "c", COLS_C.length), slide(cR, "r", COLS_R.length)]);
		W.onTap = id => {
			if(id !== "run") return;
			anim(160, k => run.children[1].position.y = .5 - Math.sin(k*Math.PI)*.25);
			const k = `${COLS_R[S2.r]}=${COLS_C[S2.c]}`;
			const res = JOIN[k] || { err:"types incompatibles" }; S.lastRun = res; S.run++; q.redraw();
			if(res.n === 412){ done(); return; }
			err();
			note(k === "client_id=client_id" ? "C'est la requête du stagiaire. Un client qui a commandé trois canapés et en a renvoyé un : son retour sort trois fois." : res.err ? "Une date face à un identifiant, un motif face à un numéro : la base refuse. Joins des colonnes de même nature." : res.n < 412 ? `${res.n} lignes : la jointure ne trouve presque rien. Ces colonnes ne parlent pas de la même chose.` : "Toujours pas 412. Quelle colonne relie un retour à la commande précise qu'il annule ?");
		};
		function done(){
			W.onTap = null; W.setDrags([]); play("good"); clearNote(); T.showHint(""); guide.hide(); S.sqlDone = true;
			append(`<p class="cm-ok">✓ ON r.commande_id = c.commande_id : 412 lignes, comme SAP.</p><p class="cm-p">Joindre sur <b>client_id</b> rattachait chaque retour à toutes les commandes du client : 1 247 lignes. Les vrais retours : <b>380 pour le Classique, 32 pour le Sur-mesure</b>. Le canapé « raté », c'est le Classique, vendu en ligne et renvoyé.</p>${course("data")}${go("abc", "À l'atelier : refaire les coûts →")}`);
		}
	}

	/* ================= C · le tableau de répartition : brancher chaque centre sur son inducteur ================= */
	const plug = {};
	function abc(){
		enter(); stage("C · Les coûts", "abc");
		POOLS.forEach(p => plug[p.k] = p.k === "co2" ? null : "mod");
		sheet("abc", h2("Contrôle de gestion industriel · méthode ABC", "Rebrancher l'usine"), `<p class="cm-p">Le chef d'atelier a ressorti le vieux tableau de répartition. À gauche, les <b>centres de coûts</b> ; à droite, les <b>inducteurs</b>, ce qui fait varier chaque activité. Aujourd'hui, tout est branché sur les heures de main-d'œuvre. Et le carbone, que le groupe valorise depuis janvier à <b>100 € la tonne</b>, n'est branché nulle part.</p>
			<p class="cm-p"><b>Tire un câble</b> de chaque centre jusqu'à l'inducteur qui le fait vraiment varier. Les marges bougent en direct.</p>
			<table class="cm-tbl"><tr><th>Inducteur</th><th>Classique · Sur-mesure</th></tr>${DRIVERS.map(d => `<tr><td>${d.n}</td><td>${d.q}</td></tr>`).join("")}</table>
			<p class="cm-p" style="font-size:12.5px;color:#66707a">L'administration (140 k€) reste répartie sur les heures de MOD : ce n'est pas une activité.</p>${go("checkAbc", "Valider le modèle")}`);
		T.showHint("✋ Tire un câble de chaque centre vers son inducteur");
		const P = doc(15.6, 9.6, (x, w, h) => {
			x.fillStyle = "#2a2f33"; x.fillRect(0, 0, w, h);
			x.strokeStyle = "#5b646b"; x.lineWidth = 4; x.strokeRect(12, 12, w - 24, h - 24);
			W.T(x, "TABLEAU DE RÉPARTITION DES FRAIS INDIRECTS · 2026", w/2, 54, 26, { a:"center", w:800, c:"#e9d9a8" });
			W.T(x, "CENTRES DE COÛTS", 40, 100, 20, { w:800, c:"#9aa6ad" }); W.T(x, "INDUCTEURS", w - 40, 100, 20, { a:"right", w:800, c:"#9aa6ad" });
			POOLS.forEach((p, i) => { const y = jy(i, POOLS.length); x.fillStyle = "#3a4248"; x.beginPath(); x.roundRect(30, y - 40, 340, 80, 10); x.fill(); W.T(x, p.n, 46, y - 4, 22, { w:700, c:"#f2ead8" }); W.T(x, p.v + " k€", 46, y + 28, 21, { c:"#e9d9a8" }); });
			DRIVERS.forEach((d, i) => { const y = jy(i, DRIVERS.length); x.fillStyle = "#3a4248"; x.beginPath(); x.roundRect(w - 370, y - 34, 340, 68, 10); x.fill(); W.T(x, d.n, w - 46, y + 9, 22, { a:"right", w:700, c:"#f2ead8" }); });
		}, { paper:"#2a2f33", thick:.25, px:64 });
		function jy(i, n){ const top = 150, bot = Math.round(9.6*64) - 50; return top + (i + .5)*(bot - top)/n; }
		P.g.position.set(138, 0, 1); P.g.updateMatrixWorld(true); W.dyn.add(P.g); P.redraw();
		const jackPos = i => P.at(400, jy(i, POOLS.length), .55);
		const sockPos = j => P.at(P.c.width - 400, jy(j, DRIVERS.length), .55);
		// les fiches (laiton) et les prises (noires)
		const cols = ["#d23a3a", "#2f7ad2", "#e0a516", "#3fae6b", "#9b59b6"];
		const jacks = POOLS.map((p, i) => { const m = mesh(new THREE.CylinderGeometry(.42, .42, .6, 18), M("#c9a14a", { metalness:.8, roughness:.3 })); m.position.copy(jackPos(i)); W.dyn.add(m); const h = hitBox(1.6, 1.2, 1.4); h.position.copy(m.position); W.dyn.add(h); return h; });
		DRIVERS.forEach((d, j) => { const m = mesh(new THREE.CylinderGeometry(.5, .5, .4, 18), M("#111")); m.position.copy(sockPos(j)); W.dyn.add(m); });
		const cables = POOLS.map((p, i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, 1, 8), M(cols[i], { roughness:.5 })); m.castShadow = true; W.dyn.add(m); return m; });
		const restick = () => POOLS.forEach((p, i) => { const j = DRIVERS.findIndex(d => d.k === plug[p.k]); cables[i].visible = j >= 0; if(j >= 0) W.stick(cables[i], jackPos(i).add(new THREE.Vector3(0, .25, 0)), sockPos(j).add(new THREE.Vector3(0, .25, 0))); });
		// les deux jauges de marge, au bout de l'établi
		const gauges = ["Classique", "Sur-mesure"].map((n, i) => {
			const g = new THREE.Group(); g.position.set(132.5 + i*11, 0, -5); W.dyn.add(g);
			g.add(box(2.6, .3, 2.6, M("#2b2f36"), 0, 0, 0));
			const bar = mesh(new THREE.BoxGeometry(1.8, 1, 1.8), M("#3fae6b")); g.add(bar);
			const l = label("", { size:.42, bg:INK }); g.add(l);
			const nl = label(n, { size:.4, bg:TEAL }); nl.position.set(2.6, .4, 0); g.add(nl);
			return { g, bar, l };
		});
		function update(){
			let cl = CL.ca - CL.dir - ADMIN[0], sm = SM.ca - SM.mat - SM.mod - ADMIN[1];
			POOLS.forEach(p => { const d = DRIVERS.find(q => q.k === plug[p.k]); if(!d) return; cl -= p.v*d.c; sm -= p.v*(1 - d.c); });
			margins(cl, sm);
			[cl, sm].forEach((v, i) => { const G = gauges[i], hh = Math.max(.08, Math.abs(v)/90); G.bar.scale.y = hh; G.bar.position.y = .3 + hh/2; G.bar.material = M(v >= 0 ? "#3fae6b" : "#e0544a", { roughness:.4 }); relabel(G.l, kE(v), { bg:v >= 0 ? GREEN : RED }); G.l.position.y = hh + 1.2; });
		}
		restick(); update();
		later(300, () => W.zoomOn(new THREE.Vector3(138, 0, -.4), 17, 13));
		guide.show(jacks[0], "drag", { to:P.at(P.c.width*.5, P.c.height*.5) });
		W.setDrags(POOLS.map((p, i) => ({ id:p.k, hit:jacks[i], noSelect:true, lift:.6, line:{ from:() => jackPos(i), col:cols[i] } })));
		W.setZones(DRIVERS.map((d, j) => ({ id:d.k, pos:() => sockPos(j) })));
		W.onDrop = (d, z) => { plug[d.id] = z; play("clic"); restick(); update(); };
	}
	function checkAbc(){
		if(tab !== "abc" || S.abcDone) return;
		const bad = POOLS.filter(p => plug[p.k] !== p.good);
		if(bad.length){
			err(); const p = bad[0], on = plug[p.k];
			const why = {
				stock:"Le stockage, c'est de la place dans les racks, mois après mois. Qui occupe l'entrepôt : 4 000 canapés de série fabriqués d'avance, ou 600 canapés livrés dès qu'ils sont finis ?",
				sav:"Le SAV reprend des canapés renvoyés : son inducteur, c'est le nombre de retours. Tu les as comptés à l'entrepôt.",
				lanc:"Chaque lancement de série coûte un réglage des machines et une coupe de tissu. Le Sur-mesure lance une série par commande ou presque.",
				conc:"Le bureau d'études dessine surtout pour le Sur-mesure : c'est son temps qu'il faut suivre.",
				co2:on ? "Le carbone se répartit sur ce qui l'émet : les tonnes de CO₂ de chaque gamme (transport, stock chauffé, mousse)." : "Le carbone n'est branché nulle part : depuis janvier, le groupe le compte à 100 € la tonne. Branche-le."
			}[p.k];
			note(on === "mod" && p.k !== "co2" ? `${p.n} : encore sur les heures de MOD ? ${why}` : why);
			return;
		}
		S.abcDone = true; W.setDrags([]); W.setZones([]); W.onDrop = null; play("chime"); clearNote(); T.showHint(""); guide.hide();
		live(`<p class="cm-ok">✓ Chaque centre de coûts sur son inducteur.</p>
			<table class="cm-tbl"><tr><th>Marge 2026</th><th>Avant</th><th>ABC + carbone</th></tr><tr><td>Le Classique</td><td>+166 k€</td><td class="neg">−181 k€</td></tr><tr><td>Le Sur-mesure</td><td>−66 k€</td><td class="pos">+81 k€</td></tr></table>
			<p class="cm-p">Le perdant caché, c'est le <b>Classique</b> : il remplit deux entrepôts, revient en SAV et émet 90 % du CO₂. Le Sur-mesure, lui, est rentable. Reste à comprendre pourquoi l'entrepôt coûte si cher.</p>${course("abc")}${course("env")}${go("sod", "Au bureau : les paiements de l'entrepôt →")}`);
		T.scrollEnd();
	}

	/* ================= D · la matrice des habilitations : des aimants sur le tableau blanc ================= */
	function sod(){
		enter(); stage("D · Les habilitations", "sod");
		const at = { ...SOD0 }; S.sodFixed = false;
		sheet("sod", h2("Contrôle interne · audit des SI · RPA", "Un robot qui se paie tout seul"), `<p class="cm-p">En épluchant les frais de stockage, tu tombes sur trois virements de 2026 :</p>
			<div class="cm-log"><small>Journal SAP · fournisseur 100482 « Mousses Nord SARL »</small>03/03 · XK01 · fournisseur créé · BOT_AP01<br>14/03 · MIRO · facture 16 200 € · BOT_AP01<br>14/03 · MRBR · bon à payer · BOT_AP01<br>… ×3 · 48 600 € payés · aucune mousse reçue</div>
			<p class="cm-p">Le robot RPA qui saisit les factures a hérité d'autres droits. Sur le tableau blanc, la matrice des habilitations : une ligne par droit, une colonne par titulaire. <b>Fais glisser les aimants</b> : deux droits incompatibles chez le même titulaire font des étincelles. Puis applique dans SAP.</p>${go("checkSod", "Appliquer dans SAP")}`);
		T.showHint("✋ Fais glisser les aimants d'une colonne à l'autre");
		const B = onWall(doc(18.4, 10.6, (x, w, h) => {
			x.fillStyle = "#fbfcfb"; x.fillRect(0, 0, w, h);
			W.T(x, "Séparation des tâches · achats → paiement", 40, 60, 34, { w:700, c:INK, f:"'Segoe Print','Comic Sans MS',Inter,sans-serif" });
			HOLDERS.forEach((p, j) => { const cx = colX(j, w); x.fillStyle = p.k === "bot" ? "#e8eef6" : "#f2f4f0"; x.fillRect(cx - 150, 96, 300, h - 120); W.T(x, (p.k === "bot" ? "🤖 " : "") + p.n, cx, 140, 30, { a:"center", w:800, c:p.k === "bot" ? NAVY : INK }); W.T(x, p.s, cx, 172, 21, { a:"center", c:"#66707a" }); });
			ROLES.forEach((r, i) => { const y = rowY(i, h); x.strokeStyle = "#cfd6d8"; x.lineWidth = 2; x.beginPath(); x.moveTo(30, y + 46); x.lineTo(w - 30, y + 46); x.stroke(); W.T(x, r.n, 40, y - 4, 25, { w:700, c:INK }); W.T(x, "SAP " + r.t, 40, y + 26, 19, { c:"#8a9399", f:MONO }); });
		}, { paper:"#fbfcfb", thick:.12, px:64 }), 204, 7.6, WZ + .25);
		W.dyn.add(B.g);
		function colX(j, w = B.c.width){ return w*.33 + j*w*.67/4 + w*.67/8 - 10; }
		function rowY(i, h = B.c.height){ return 250 + i*(h - 290)/4; }
		const MZ = WZ + .7;
		const mpos = (i, j) => { const p = B.at(colX(j), rowY(i)); p.z = MZ; return p; };
		const mag = ROLES.map((r, i) => {
			const g = new THREE.Group(); g.position.copy(mpos(i, at[r.k])); W.dyn.add(g);
			const m = mesh(new THREE.CylinderGeometry(.75, .75, .5, 24), M(["#d23a3a", "#2f7ad2", "#e0a516", "#3fae6b"][i], { roughness:.35 })); m.rotation.x = Math.PI/2; g.add(m);
			const l = label(r.t, { size:.34, bg:INK }); l.position.set(0, .9, .3); g.add(l);
			const hit = hitBox(1.9, 1.9, 1.2); g.add(hit);
			return { r, g, hit, i };
		});
		const sparks = new THREE.Group(); W.dyn.add(sparks);
		function zap(){
			while(sparks.children.length) sparks.remove(sparks.children[0]);
			HOLDERS.forEach((h, j) => {
				const on = mag.filter(m => at[m.r.k] === j);
				for(let a = 0; a < on.length; a++) for(let b = a + 1; b < on.length; b++){
					const p0 = on[a].g.position, p1 = on[b].g.position, n = 7;
					for(let s = 0; s < n; s++){
						const A = p0.clone().lerp(p1, s/n), Bv = p0.clone().lerp(p1, (s + 1)/n);
						const off = (s % 2 ? 1 : -1)*.35; A.x += s ? off : 0; Bv.x += s < n - 1 ? -off : 0; A.z = Bv.z = MZ + .5;
						const m = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 1, 6), new THREE.MeshBasicMaterial({ color:"#ffcf3a" })); W.stick(m, A, Bv); sparks.add(m);
					}
				}
			});
		}
		W.onFrame(now => { if(tab !== "sod") return; sparks.visible = Math.sin(now/45) > -.3; sparks.children.forEach((m, i) => m.material.color.set(Math.sin(now/30 + i) > 0 ? "#ffcf3a" : "#ff6a2a")); });
		zap();
		later(250, () => W.look("sod"));
		guide.show(mag[3].g, "side");
		W.setDrags(mag.map(m => ({ id:m.r.k, hit:m.hit, g:m.g, noRing:true, plane:wallPlane(MZ),
			move(p){ const x0 = mpos(m.i, 0).x, x1 = mpos(m.i, 3).x; m.g.position.x = Math.max(x0 - .6, Math.min(x1 + .6, p.x)); },
			drop(){ let best = 0, bd = 1e9; for(let j = 0; j < 4; j++){ const d = Math.abs(mpos(m.i, j).x - m.g.position.x); if(d < bd){ bd = d; best = j; } }
				const was = at[m.r.k]; at[m.r.k] = best; fly(m.g, mpos(m.i, best), { h:0, dur:160 }); later(170, zap); if(was !== best) play("clic"); } })));
		S.sodAt = at;
	}
	function checkSod(){
		if(tab !== "sod" || S.sodFixed) return;
		const at = S.sodAt, cnt = [0, 0, 0, 0]; Object.values(at).forEach(j => cnt[j]++);
		if(cnt.some(c => c > 1)){ err(); note("Il y a encore des étincelles : deux droits incompatibles chez le même titulaire. Ici, les quatre droits se surveillent l'un l'autre : qui crée un fournisseur ne saisit pas ses factures, qui saisit ne valide pas, qui valide ne paie pas."); return; }
		if(at.saisir !== 0){ err(); note("Le robot saisit 9 000 factures par an sans une faute de frappe : c'est exactement ce qu'on attend de lui. Rends-lui la saisie."); return; }
		S.sodFixed = true; W.setDrags([]); play("chime"); clearNote(); T.showHint(""); guide.hide();
		const who = k => HOLDERS[at[k]].n;
		live(`<p class="cm-ok">✓ Plus une étincelle. Le robot ne fait plus que saisir.</p><p class="cm-p">Fournisseurs : ${who("creer")}. Bon à payer : ${who("valider")}. Virements : ${who("payer")}. Un robot n'a pas de responsabilité : il ne crée pas de fournisseur, ne valide ni ne paie. Les 48 600 € de « Mousses Nord » partent à l'audit interne.</p>
			<p class="cm-p">Mais ce n'est pas ce qui fait exploser le stockage : <b>le second entrepôt</b> a été loué en 2022 sur la foi d'une prévision de ventes. Elle est encore sur l'écran d'à côté.</p>${course("sap")}${course("ci")}${go("prev", "Regarder la prévision →")}`);
		T.scrollEnd();
	}

	/* ================= E · la prévision : faire glisser la fenêtre d'entraînement ================= */
	function prev(){
		enter(); stage("E · La prévision", "prev");
		let i0 = 0;
		sheet("prev", h2("Intelligence artificielle appliquée · data", "9 470 canapés en 2027 ?"), `<p class="cm-p">Le modèle de prévision du Classique a été entraîné en 2021, <b>sur 2017-2021</b>, et jamais réentraîné. Il annonce 9 470 canapés pour 2027 : c'est pour eux qu'on a loué le second entrepôt (280 k€ par an).</p>
			<p class="cm-p">Sur l'écran, les ventes réelles. Le cadre lumineux, c'est la <b>fenêtre d'entraînement</b> : cinq ans. <b>Fais-la glisser</b> le long des années ; la prévision se recalcule. En face, le <b>carnet de commandes</b> du premier trimestre, extrapolé : 3 850.</p>${go("checkPrev", "Valider la prévision")}`);
		T.showHint("✋ Fais glisser la fenêtre le long des années");
		const L = 110, R = 60, TOP = 120, BOT = 110;
		const scr = onWall(doc(17.6, 10.2, (x, w, h) => {
			x.fillStyle = "#121a20"; x.fillRect(0, 0, w, h);
			const f = forecast(i0), pw = w - L - R, ph = h - TOP - BOT, slot = pw/11, sc = ph/10000;
			W.T(x, "Ventes du Classique (canapés) · prévision 2027", 40, 62, 32, { w:700, c:"#eaf2f4" });
			for(const v of [2500, 5000, 7500, 10000]){ const y = TOP + ph - v*sc; x.fillStyle = "#24313a"; x.fillRect(L, y, pw, 2); W.T(x, v.toLocaleString("fr-FR"), L - 12, y + 8, 20, { a:"right", c:"#7d929c" }); }
			YEARS.forEach((yr, i) => { const v = SALES[i], cx = L + (i + .5)*slot, inW = i >= i0 && i < i0 + WIN;
				x.fillStyle = (yr === 2020 || yr === 2021) ? (inW ? "#e0a516" : "#6e5a24") : inW ? "#4fb3c0" : "#2f4b55"; x.fillRect(cx - slot*.32, TOP + ph - v*sc, slot*.64, v*sc);
				W.T(x, String(yr), cx, h - BOT + 34, 20, { a:"center", c:"#9fb2bb", w:700 }); });
			W.T(x, "boom 2020-21", L + 4*slot, TOP + ph - 6900*sc, 20, { a:"center", w:800, c:"#e0a516" });
			const cx = L + 10.5*slot, fy = TOP + ph - Math.min(10000, f)*sc;
			x.setLineDash([10, 8]); x.strokeStyle = "#ffd27a"; x.lineWidth = 4; x.strokeRect(cx - slot*.32, fy, slot*.64, Math.min(10000, f)*sc); x.setLineDash([]);
			W.T(x, f.toLocaleString("fr-FR"), cx, fy - 14, 28, { a:"center", w:800, c:"#ffd27a" });
			const cy = TOP + ph - CARNET*sc; x.strokeStyle = "#8fe0ae"; x.lineWidth = 4; x.beginPath(); x.moveTo(cx - slot*.6, cy); x.lineTo(cx + slot*.6, cy); x.stroke();
			W.T(x, "carnet 3 850", cx + slot*.5, cy + 30, 20, { a:"right", w:800, c:"#8fe0ae" });
			W.T(x, "2027", cx, h - BOT + 34, 20, { a:"center", c:"#ffd27a", w:800 });
		}, { paper:"#121a20", thick:.1, px:60 }), 224, 7.7, WZ + .45);
		W.dyn.add(scr.g);
		const slotX = i => scr.at(L + (i + .5)*(scr.c.width - L - R)/11, 0).x;
		const sw = slotX(1) - slotX(0), FZ = WZ + 1.1, fyc = scr.at(0, TOP + (scr.c.height - TOP - BOT)/2).y, fh = (scr.c.height - TOP - BOT + 50)/scr.px;
		const frame = new THREE.Group(); W.dyn.add(frame);
		const fm = M("#7fe7f2", { emissive:"#2ab3c4", emissiveIntensity:.8, roughness:.3 });
		const fw = sw*WIN;
		frame.add(mesh(new THREE.BoxGeometry(fw, .18, .18), fm, 0, fh/2, 0), mesh(new THREE.BoxGeometry(fw, .18, .18), fm, 0, -fh/2, 0), mesh(new THREE.BoxGeometry(.18, fh, .18), fm, -fw/2, 0, 0), mesh(new THREE.BoxGeometry(.18, fh, .18), fm, fw/2, 0, 0));
		frame.add(mesh(new THREE.BoxGeometry(fw, fh, .05), M("#7fe7f2", { transparent:true, opacity:.08 }), 0, 0, -.1));
		const fl = label("fenêtre d'entraînement · 5 ans", { size:.4, bg:TEAL }); fl.position.set(0, fh/2 + .7, .2); frame.add(fl);
		const fx = i => (slotX(i) + slotX(i + WIN - 1))/2;
		frame.position.set(fx(0), fyc, FZ);
		const hit = hitBox(fw, fh, 1); frame.add(hit);
		later(250, () => W.look("prev"));
		guide.show(frame, "side");
		let off = null;
		W.setDrags([{ id:"win", hit, g:frame, noRing:true, plane:wallPlane(FZ),
			press(){ off = null; },
			move(p){ if(off === null){ off = p.x - frame.position.x; return; } frame.position.x = Math.max(fx(0) - .5, Math.min(fx(YEARS.length - WIN) + .5, p.x - off)); let b = 0, bd = 1e9; for(let i = 0; i <= YEARS.length - WIN; i++){ const d = Math.abs(fx(i) - frame.position.x); if(d < bd){ bd = d; b = i; } } if(b !== i0){ i0 = b; S.win = i0; scr.redraw(); play("clic"); } },
			drop(){ const x = fx(i0); anim(160, k => frame.position.x += (x - frame.position.x)*k); } }]);
		S.win = 0;
	}
	function checkPrev(){
		if(tab !== "prev" || S.prevDone) return;
		const i0 = S.win, f = forecast(i0), y0 = YEARS[i0];
		// la bonne fenêtre ne contient aucune année du boom : une prévision proche du carnet par hasard ne suffit pas
		if(y0 + WIN - 1 >= 2020 && y0 <= 2021){
			err();
			note(y0 === 2017 ? "C'est le modèle de 2021 : il n'a vu que la croissance, et le boom des confinements. Les ménages ont acheté leurs canapés en 2020-21… et n'en rachètent pas." : Math.abs(f - CARNET)/CARNET <= .03 ? `${f.toLocaleString("fr-FR")}, presque le carnet… par hasard : la fenêtre ${y0}-${y0 + WIN - 1} contient encore le boom, puis la chute. Un modèle qui tombe juste pour de mauvaises raisons tombera faux l'an prochain.` : `Fenêtre ${y0}-${y0 + WIN - 1} : le boom de 2020-21 est encore dedans, et la prévision (${f.toLocaleString("fr-FR")}) ne colle pas au carnet. Un modèle apprend ce qu'on lui montre.`);
			return;
		}
		S.prevDone = true; W.setDrags([]); play("chime"); clearNote(); T.showHint(""); guide.hide();
		live(`<p class="cm-ok">✓ Fenêtre 2022-2026 : 3 855 canapés prévus, pour un carnet à 3 850.</p><p class="cm-p">Entraîné sans le boom, le modèle retrouve la tendance : <b>−3,5 % par an</b>. Le second entrepôt attend des canapés qui ne seront jamais fabriqués. Son bail se résilie avec six mois de préavis.</p>${course("rpa")}${go("comite", "10 h : entrer au comité →")}`);
		T.scrollEnd();
	}

	/* ================= F · le comité : la console de simulation, puis présenter ================= */
	function comite(){
		enter(); stage("F · Le comité", "comite");
		S.price = 0; S.stop = false; S.cancel = false;
		TV.mode = "sim"; stopBtn.visible = false;
		placards.forEach(P => P.g.visible = true);
		sheet("comite", h2("Simulation budgétaire · gouvernance", "10 h, le comité de direction"), `<p class="cm-p">Tout le monde est assis. Sur la console, trois commandes : le <b>prix du Classique</b>, l'<b>arrêt du Sur-mesure</b>, le <b>bail du second entrepôt</b>. L'écran simule 2027 avec tes coûts ABC et le carbone. Avant de présenter, écoute chacun :</p>
			<div class="cm-quote"><small>Hélène Delvaux, PDG</small>« Le Classique est à 1 080 €, la concurrence à 1 130 €. Au-delà de +5 %, on perd nos clients. »</div>
			<div class="cm-quote"><small>Rachid Ammar, élu du CSE</small>« Arrêter le Sur-mesure, c'est douze tapissiers dehors. Le CSE votera contre tout plan qui supprime des postes. »</div>
			<div class="cm-quote" lang="en"><small>Pieter de Vries, actionnaire (Pays-Bas)</small>“We are patient investors, but not that patient: I want an EBIT margin of at least 5 % in 2027.”</div>
			<div class="cm-quote"><small>Inès Carpentier, responsable RSE</small>« Notre trajectoire impose −25 % d'émissions par rapport aux 2 000 tonnes de 2026. »</div>
			<p class="cm-p"><b>Règle la console</b>, regarde l'écran, puis présente.</p>${go("present", "Présenter au comité")}`);
		T.showHint("✋ Règle la console, puis Présenter");
		// la console sur la table
		const con = new THREE.Group(); con.position.set(0, 0, 3.4); W.dyn.add(con);
		con.add(box(19, .5, 4.6, M("#23292e", { roughness:.4 }), 0, 0, 0));
		const trackX0 = -8.2, trackX1 = -.8;
		con.add(box(trackX1 - trackX0 + .4, .2, .3, M("#59636b"), (trackX0 + trackX1)/2, .5, .3));
		const knob = new THREE.Group(); knob.position.set(trackX0, .6, .3); con.add(knob);
		knob.add(box(.9, .9, 1.4, M(AMBER, { roughness:.35 }), 0, 0, 0));
		const kh = hitBox(2, 2, 2.4, 0, .4, 0); knob.add(kh);
		const kl = label("Prix du Classique : +0 %", { size:.42, bg:INK }); kl.position.set((trackX0 + trackX1)/2, 2.6, 0); con.add(kl);
		const pX = p => trackX0 + (trackX1 - trackX0)*p/10;
		const toggle = (x, t, on, off) => {
			const g = new THREE.Group(); g.position.set(x, .5, .3); con.add(g);
			g.add(box(2.4, .3, 1.6, M("#3a4248"), 0, 0, 0));
			const lev = new THREE.Group(); lev.position.y = .3; g.add(lev);
			lev.add(mesh(new THREE.CylinderGeometry(.14, .14, 1.4, 10), M("#c9cdd2", { metalness:.8, roughness:.25 }), 0, .7, 0), mesh(new THREE.SphereGeometry(.32, 14, 10), M("#c9cdd2", { metalness:.8, roughness:.25 }), 0, 1.4, 0));
			lev.rotation.x = .5;
			const l = label(`${t} : ${off}`, { size:.4, bg:INK }); l.position.set(0, 2.6, 0); g.add(l);
			const h = hitBox(2.8, 2.4, 2.2, 0, .8, 0); h.userData.tap = "tg:" + t; g.add(h); tapOn(h);
			return { set(v){ anim(160, k => lev.rotation.x = (v ? -.5 : .5)*k + lev.rotation.x*(1 - k)); relabel(l, `${t} : ${v ? on : off}`, { bg:v ? AMBER : INK }); } };
		};
		const tSM = toggle(3.2, "Sur-mesure", "arrêté", "maintenu"), tEnt = toggle(7.4, "Entrepôt 2", "résilié", "gardé");
		const refresh = () => { TV.sim = simul(S.price, S.stop, S.cancel); redrawTV(); relabel(kl, `Prix du Classique : +${S.price} %`); };
		refresh();
		later(250, () => W.look("comite"));
		guide.show(knob, "side");
		W.setDrags([{ id:"knob", hit:kh, g:knob, noRing:true, lift:.6,
			move(p){ const lx = Math.max(trackX0, Math.min(trackX1, p.x - con.position.x)); knob.position.x = lx; const v = Math.round((lx - trackX0)/(trackX1 - trackX0)*10); if(v !== S.price){ S.price = v; refresh(); play("clic"); } },
			drop(){ const x = pX(S.price); anim(140, k => knob.position.x += (x - knob.position.x)*k); } }]);
		W.onTap = id => {
			if(id === "tg:Sur-mesure"){ S.stop = !S.stop; tSM.set(S.stop); play("clic"); refresh(); }
			if(id === "tg:Entrepôt 2"){ S.cancel = !S.cancel; tEnt.set(S.cancel); play("clic"); refresh(); }
		};
	}
	function present(){
		if(tab !== "comite" || S.comiteDone) return;
		const s = simul(S.price, S.stop, S.cancel);
		const ok = { pdg:S.price <= 5, cse:!S.stop, nl:s.pct >= 5, rse:s.co2 <= 1500 };
		placards.forEach(P => P.set(ok[P.k] ? "#3fae6b" : "#e0544a"));
		const no = VOICES.filter(v => !ok[v.k]);
		if(no.length){
			err();
			const say = { pdg:"« +" + S.price + " % ? À 1 130 €, nos clients partent chez la concurrence. Non. »",
				cse:"« Douze postes supprimés pour une gamme rentable ? Vos propres coûts ABC le montrent. Le CSE vote contre. »",
				nl:`“${s.pct.toLocaleString("en-GB", { maximumFractionDigits:1 })} % EBIT margin. I said five. Where is the rest?”`,
				rse:`« ${Math.round(s.co2).toLocaleString("fr-FR")} tonnes : c'est moins de −25 %. Qu'est-ce qui émet le plus, chez nous ? »` }[no[0].k];
			note(`${VOICES.find(v => v.k === no[0].k).n} : ${say}`);
			return;
		}
		S.comiteDone = true; W.setDrags([]); W.onTap = null; play("good"); clearNote(); T.showHint(""); guide.hide();
		live(`<p class="cm-ok">✓ Quatre voyants verts : le plan est voté.</p><p class="cm-p">Le Sur-mesure continue, le second entrepôt est résilié, le Classique augmente de ${S.price} %. Marge d'EBIT 2027 : <b>${s.pct.toLocaleString("fr-FR", { maximumFractionDigits:1 })} %</b>, ${Math.round(s.co2).toLocaleString("fr-FR")} tonnes de CO₂, aucun poste supprimé.</p>${course("budget")}${course("change")}${course("comfi")}${go("fin", "Refermer le carnet →")}`);
		T.scrollEnd();
	}

	/* ================= le bilan ================= */
	function finale(){
		enter(); stage("Plan voté", "fin");
		TV.mode = "sim"; TV.sim = simul(S.price, S.stop, S.cancel); redrawTV();
		placards.forEach(P => { P.g.visible = true; P.set("#3fae6b"); });
		const e = S.errors, mention = e <= 3 ? "Très bien" : e <= 7 ? "Bien" : e <= 11 ? "Assez bien" : "De justesse";
		ev("win", mention); play("win");
		const s = TV.sim;
		sheet("fin", h2("Master Contrôle de Gestion & Audit Organisationnel · bilan", "Douze emplois et une gamme sauvés"), `
			<span class="cm-done" style="color:${GREEN}">PLAN VOTÉ</span>
			<p class="cm-p">Mission accomplie, mention <b>${mention}</b>. Le bouton rouge est rangé : la gamme que le tableau de bord condamnait était la plus rentable de l'usine.</p>
			<table class="cm-tbl"><tr><td>Marge du Sur-mesure</td><td><b>+81 k€</b> (et non −66)</td></tr><tr><td>Marge du Classique</td><td><b>−181 k€</b> (et non +166)</td></tr><tr><td>Retours réels</td><td><b>412</b> (et non 1 247)</td></tr><tr><td>Prévision 2027</td><td><b>3 855</b> (et non 9 470)</td></tr><tr><td>Marge d'EBIT 2027 simulée</td><td><b>${s.pct.toLocaleString("fr-FR", { maximumFractionDigits:1 })} %</b></td></tr><tr><td>Erreurs en chemin</td><td><b>${e}</b></td></tr></table>
			<p class="cm-p">Tu as fait le métier de <b>contrôleur de gestion</b> : douter d'un tableau de bord, corriger une requête, refaire les coûts d'une usine, couper les droits d'un robot, réentraîner une prévision… et défendre un plan devant un comité. ${S.learned.length} cours du master t'ont servi :</p>
			<ul class="cm-list">${S.learned.map(k => `<li><span>${COURSES[k][0]}</span>${COURSES[k][1]}</li>`).join("")}</ul>
			${course("alt")}`);
		live(`${jpoCard()}${openLead ? go("lead", "📄 Recevoir la plaquette du master") : ""}
			<a class="tb-alt" href="${formation.url}" target="_blank" rel="noopener">Découvrir le Master CGAO ↗</a>
			<button class="tb-alt" data-a="fav">${isFav() ? "♥ Dans mon carnet" : "♡ Ajouter à mon carnet"}</button>
			<button class="tb-alt" data-a="replay">Rejouer</button>`);
		W.look("fin");
	}

	/* ---------- actions ---------- */
	const STEPS = { dash, sql, abc, checkAbc, sod, checkSod, prev, checkPrev, comite, present, fin:finale };
	T.root.addEventListener("click", e => {
		const a = e.target.closest("[data-a]"); if(!a || a.disabled) return;
		const k = a.dataset.a; play("pop");
		if(STEPS[k]) return STEPS[k]();
		if(k === "fav"){ toggleFav(); a.textContent = isFav() ? "♥ Dans mon carnet" : "♡ Ajouter à mon carnet"; return; }
		if(k === "lead"){ T.close(); return openLead(); }
		if(k === "replay"){ Object.assign(S, { errors:0, learned:[], dashDone:false, timeout:false, abcDone:false, sodFixed:false, prevDone:false, comiteDone:false, sqlDone:false }); meter("err", 0); margins(166, -66); return dash(); }
	});
	// sauter à une étape (relecture) : les marges sont celles du dossier à ce moment-là
	function jump(k){
		S.dashDone = true; Object.assign(S, { abcDone:false, sodFixed:false, prevDone:false, comiteDone:false });
		if(["sod", "prev", "comite", "fin"].includes(k)) margins(-181, 81); else margins(166, -66);
		STEPS[k]();
	}
	dash();          // ouverture à chaud : la salle du comité, sans écran de règles
	ev("start");
	ev("missions", [["A · Le tableau de bord", () => jump("dash")], ["B · La requête SQL", () => jump("sql")], ["C · Les coûts ABC", () => jump("abc")], ["D · Les habilitations SAP", () => jump("sod")], ["E · La prévision", () => jump("prev")], ["F · Le comité", () => jump("comite")]]);
	if(window.campus) window.campus.game = { S, W, T, card, jump, ...STEPS, plug, placards, BLOCKS,
		at:o => W.scr(o.getWorldPosition ? o.getWorldPosition(new THREE.Vector3()) : o) };
}
