/* « La dernière signature » — mini-jeu du Master Comptabilité, Contrôle, Audit (ISEA), clé « signature ».
   Le métier : commissaire aux comptes junior, en alternance dans un cabinet. Un seul dossier, à la façon de CFA et DGP :
   les Brasseries Hennart (groupe fictif de la vallée de la Lys) sont à vendre, et l'acheteur ne signera que sur des
   comptes certifiés. Assemblée dans 72 heures : certifier ou pas ? Et faut-il prévenir le procureur ?
   Chaque étape a son décor dans la brasserie et son geste à elle (aucun repris de CFA) :
     A · le chai, 6 h 40 (ouverture à chaud) : toquer un fût de chaque allée avant que le chariot ne la charge dans
         le camion ; le son creux trahit les fûts vides consignés, comptés pleins — inventaire physique, sondage ;
     B · le comptoir de dégustation : régler les molettes sur le seuil de signification, glisser la réglette rouge
         sur le nuage des écritures (FEC), puis entourer au lasso les écritures qui maquillent la clôture — BI, SI ;
     C · le courrier des clients : ouvrir chaque enveloppe au coupe-papier, lire la réponse, régler la provision ;
     D · la salle de brassage : les sociétés du groupe sont des cuves ; tourner la vanne de chacune (hors périmètre,
         mise en équivalence, intégration globale) et voir le résultat consolidé monter ou fondre — consolidation ;
     E · le compteur de gaz : frotter la vitre embuée, relire la consommation, recalculer la baisse annoncée — durabilité ;
     F · l'acheteur : chiffrer le prix sur l'EBITDA corrigé, puis faire glisser sur le comptoir l'enveloppe que le
         fondateur te tend (une mission de conseil) — évaluation, indépendance ;
     G · la salle du conseil : charger la balance des anomalies que la direction refuse de corriger, signer sous
         l'opinion qui en découle, puis classer ou révéler au procureur.
   Sociétés, personnes et chiffres sont fictifs ; contenu à relire par l'équipe du master (docs/validation-master-cca.md). */
import { createBureau, THREE, PX } from "./bureau.js?v=ed4f4a85f4";
import { mountTable, MOBILE } from "./table.js?v=ed4f4a85f4";
import { modele, meuble, grain, guideGeste } from "./rendu.js?v=ed4f4a85f4";
import { jpoCard } from "./jpo.js?v=ed4f4a85f4";
import { palier } from "./palier.js?v=ed4f4a85f4";

const COURSES = {
	method:  ["M1", "Commissariat et méthodologie de l'audit", "Assister à l'inventaire, sonder, circulariser : réunir des preuves suffisantes et appropriées, sans tout vérifier."],
	audit:   ["M1", "Audit légal et certification des comptes", "Le seuil de signification dit ce qui compte : une erreur au-dessus change l'avis d'un lecteur des comptes."],
	bi:      ["M2", "Informatique décisionnelle (Business Intelligence) · Audit conseil et reporting du SI", "Le fichier des écritures comptables (FEC) se lit en entier, en un coup d'œil, avec les bons outils. La formation est certifiante sur Power BI."],
	diff:    ["M1", "Difficultés comptables", "Créances douteuses, provisions, stocks : traduire en comptes ce que l'entreprise risque vraiment de perdre."],
	conso:   ["M1 · M2", "Consolidation · Normes IFRS", "Périmètre, pourcentage de contrôle et pourcentage d'intérêt, intégration globale ou mise en équivalence : les comptes d'un groupe, pas d'une société."],
	fisc:    ["M1", "Fiscalité des groupes", "Une filiale détenue à 95 % ou plus peut entrer dans l'intégration fiscale du groupe : ses pertes s'imputent sur les bénéfices des autres."],
	durab:   ["M2", "Audit de durabilité · Gouvernance et RSE", "Le rapport de durabilité (CSRD) s'audite comme les comptes, avec le même périmètre et des preuves."],
	eval:    ["M2", "Évaluation des entreprises · Transmission · Ingénierie financière", "Multiple d'EBITDA, dette nette : le prix d'une entreprise dépend de la qualité de ses comptes."],
	diffic:  ["M2", "Droit de l'entreprise en difficulté · Gestion de trésorerie", "Covenant bancaire rompu, continuité d'exploitation menacée : le commissaire aux comptes déclenche la procédure d'alerte."],
	anglais: ["M1 · M2", "Anglais des affaires · Négociation", "L'acheteur écrit en anglais, et la négociation se fait en anglais : c'est le quotidien des cabinets."],
	deonto:  ["M1 · M2", "Gouvernance · Déontologie du commissaire aux comptes", "Indépendance : on ne conseille pas la société dont on certifie les comptes."],
	penal:   ["M1 · M2", "Droit pénal des affaires · Séminaires DSCG", "Présenter des comptes infidèles est un délit : le commissaire aux comptes doit le révéler au procureur de la République."],
	alt:     ["Après le master", "Alternance deux ans, puis le DEC", "Équivalence du DCG, dispense de 5 UE sur 7 du DSCG, puis 3 ans de stage vers le diplôme d'expert-comptable. 72 % des diplômés en expertise comptable, 21 % en audit."]
};
const TABS = [["A", "Inventaire", "chai"], ["B", "Écritures", "fec"], ["C", "Clients", "courrier"], ["D", "Groupe", "cuves"], ["E", "Durabilité", "gaz"], ["F", "Cession", "cession"], ["G", "Opinion", "conseil"]];
const TIMELINE = TABS.map(([l, n, k]) => [n, l, [k]]);
const SEUIL = 75;                 // k€ : 5 % du résultat avant impôt présenté (1 500 k€)
const kE = v => (Math.round(v*10)/10).toLocaleString("fr-FR") + " k€";
const eur = v => Math.round(v).toLocaleString("fr-FR") + " €";
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" })[c]);
const NAVY = "#0f3168", PRUNE = "#872850", INK = "#1b2140", GREEN = "#2f6b45", RED = "#b3261e", COPPER = "#b06a3b", GOLD = "#cb971a";
const SERIF = "Tiempos Headline, Newsreader, Times New Roman, serif";

/* ---------- A · les allées du chai ---------- */
const ALLEES = ["A", "B", "C", "D", "E", "F", "G", "H"];
const VIDES = new Set([1, 4, 6]);          // B, E, G : des fûts consignés revenus vides des cafés
const FUTS = 120, PRIX = 180;              // par allée, et coût de revient d'un fût plein (30 L)

/* ---------- B · le nuage des écritures (FEC), du 15 décembre au 15 janvier ---------- */
const SPOTS = [
	{ k:"avoir", d:16.98, m:380000, man:true, l:"31/12 · 23 h 47 · saisie manuelle · D. Morvan (DAF) · « Avoir à recevoir Orge & Co » · 380 000 €" },
	{ k:"extourne", d:18.35, m:380000, man:true, l:"02/01 · 8 h 05 · saisie manuelle · D. Morvan · extourne de l'avoir Orge & Co · 380 000 €" },
	{ k:"paie", d:13.4, m:410000, l:"28/12 · paie de décembre (automatique) · 410 000 €" },
	{ k:"tva", d:5.4, m:190000, l:"20/12 · TVA de novembre (automatique) · 190 000 €" },
	{ k:"malt", d:7.5, m:120000, l:"22/12 · facture Malterie du Ferrain (automatique) · 120 000 €" },
	{ k:"pret", d:21.4, m:250000, l:"05/01 · échéance d'emprunt (automatique) · 250 000 €" },
	{ k:"avoir2", d:3.6, m:92000, man:true, l:"18/12 · saisie manuelle · avoir reçu de Verrerie Delcroix, pièce jointe · 92 000 €" }
];

/* ---------- C · le courrier des clients ---------- */
const BALANCE = [
	{ k:"littoral", n:"Brasseries du Littoral", m:210400 },
	{ k:"lomme", n:"Cash & Carry Lomme", m:96000 },
	{ k:"distri", n:"Distri-Nord", m:144000 },
	{ k:"vauban", n:"Café Vauban", m:18600 }
];
const LETTRES = [
	{ k:"littoral", de:"Brasseries du Littoral · service comptable", t:["Nous confirmons devoir à Hennart", "la somme de 210 400,00 € TTC", "au 31 décembre."], ok:true },
	{ k:"distri", de:"Maître Leroux · liquidateur judiciaire de Distri-Nord", t:["Distri-Nord est en liquidation judiciaire", "depuis le 12 novembre. Votre créance", "de 144 000 € TTC est déclarée. Dividende", "prévisible pour les créanciers : 25 %."], ok:false },
	{ k:"lomme", de:"Cash & Carry Lomme · comptabilité fournisseurs", t:["Solde dû à Hennart au 31 décembre :", "96 000,00 € TTC. Nous confirmons."], ok:true }
];

/* ---------- D · le groupe ---------- */
const SUBS = [
	{ k:"lys", n:"Brasserie de la Lys", pays:"Comines (59)", pct:"80 %", r:600, good:"ig", draft:"ig", why:"80 % des droits de vote : Hennart la contrôle seule." },
	{ k:"flandre", n:"Bières de Flandre", pays:"Courtrai (Belgique)", pct:"40 % + 25 % via la Lys", r:-900, good:"ig", draft:"hors", why:"40 % en direct, plus les 25 % de la Lys, que Hennart contrôle : 65 % des droits de vote, donc contrôle exclusif. Son pourcentage d'intérêt, lui, n'est que de 40 + 80 % × 25 = 60 %." },
	{ k:"ferrain", n:"Malterie du Ferrain", pays:"Halluin (59)", pct:"30 %", r:200, good:"mee", draft:"ig", why:"30 % : une influence notable, pas le contrôle. Mise en équivalence : on ne prend que 30 % de son résultat." },
	{ k:"sci", n:"SCI Taverne", pays:"Lille (59)", pct:"8 %", r:40, good:"hors", draft:"hors", why:"8 %, sans influence notable : un simple placement, hors du périmètre." }
];
const MODES = ["hors", "mee", "ig"], MODE_TXT = { hors:"Hors périmètre", mee:"Mise en équivalence", ig:"Intégration globale" };
const MERE = 700;                 // k€ : résultat de Hennart SA seule
const SHARE = { ferrain:.3 };

/* ---------- G · les poids de la balance ---------- */
const POIDS = [
	{ k:"avoir", t:"Avoir fictif", v:380, keep:true },
	{ k:"perim", t:"Périmètre : Flandre", v:1040, keep:true },
	{ k:"stock", t:"Fûts vides", v:64.8, keep:false },
	{ k:"prov", t:"Provision Distri-Nord", v:90, keep:false }
];

const EXTRA_CSS = `
/* le dossier de travail du commissaire aux comptes : un classeur à anneaux, des intercalaires, l'encre verte de l'associée */
.tb.sg .tb-tl,.tb.sg .tb-bubble{display:none!important}
.tb.sg .tb-chip{background:${INK};color:#fff;box-shadow:0 4px 12px rgba(20,20,30,.3)}
.tb.sg .tb-x{background:${INK};color:#fff}
.tb.sg .tb-m{background:rgba(255,252,246,.95)}
.tb.sg .tb-m.an b{color:${PRUNE}}.tb.sg .tb-m.err b{color:${RED}}
.tb.sg .tb-hint{background:${INK};color:#f3e3b8}
.tb.sg .tb-wrap{background:#20283f;padding:10px 26px 10px 34px;box-sizing:border-box;border-radius:6px 14px 14px 6px;box-shadow:0 22px 44px rgba(10,12,25,.5),inset 6px 0 0 #161c2e;scrollbar-width:thin;overscroll-behavior:contain}
@media (min-width:${MOBILE}px){ .tb.sg .tb-wrap{top:56px;right:16px;bottom:14px;width:404px} }
@media (max-width:${MOBILE - 1}px){ .tb.sg .tb-wrap{padding:8px 8px 0 26px;border-radius:14px 14px 0 0} }
.tb.sg .tb-card{border:0;border-top:0;border-radius:2px;padding:14px 14px 20px 22px;box-shadow:0 2px 6px rgba(0,0,0,.3);font-variant-numeric:tabular-nums;position:relative;
	background:#fffefb;background-image:linear-gradient(rgba(15,49,104,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(15,49,104,.06) 1px,transparent 1px);background-size:13px 13px}
.sg-rings{position:absolute;left:-27px;top:18px;bottom:18px;width:20px;display:flex;flex-direction:column;justify-content:space-around;pointer-events:none}
.sg-rings i{display:block;width:30px;height:12px;border-radius:7px;background:linear-gradient(#f2f3f5,#9aa1aa);box-shadow:0 2px 3px rgba(0,0,0,.4)}
.sg-tabs{position:absolute;right:-24px;top:10px;display:flex;flex-direction:column;gap:3px;pointer-events:none}
.sg-tabs span{display:block;width:22px;padding:5px 0;border-radius:0 6px 6px 0;text-align:center;font-size:11px;font-weight:900;color:#fff;background:#7d8597;opacity:.55}
.sg-tabs span.past{opacity:.9;background:${GREEN}}.sg-tabs span.now{opacity:1;background:${PRUNE};width:26px}
.sg-hd{display:flex;justify-content:space-between;gap:10px;align-items:flex-start;border-bottom:2px solid ${INK};padding-bottom:6px;margin-bottom:8px}
.sg-hd b{display:block;font:300 16px/1.2 ${SERIF};color:${INK}}
.sg-hd small{display:block;font-size:11px;font-weight:700;color:#6a6f78}
.sg-ref{flex:none;background:${INK};color:#fff;border-radius:3px;padding:3px 8px;text-align:center;font-size:9.5px;font-weight:800;letter-spacing:.08em}
.sg-ref b{display:block;font:700 17px/1.1 Inter,Arial,sans-serif;color:#fff}
.sg-k{font-size:10.5px;font-weight:900;letter-spacing:.12em;text-transform:uppercase;color:${PRUNE}}
.sg-h{font:300 21px/1.15 ${SERIF};margin:2px 0 6px;color:${INK}}
.sg-p{margin:0 0 9px;color:#3e434c;font-size:14px;line-height:1.5}
.sg-p b{color:${INK}}
.sg-ok{color:${GREEN};font-weight:800;font-size:13.5px;margin:4px 0}
.sg-tbl{width:100%;border-collapse:collapse;font-size:13px;margin:6px 0;background:rgba(255,255,255,.7)}
.sg-tbl td,.sg-tbl th{padding:4px 3px;border-top:1px solid #dcd8cc;text-align:right}
.sg-tbl th{font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:#7a6f63;border-top:0}
.sg-tbl td:first-child,.sg-tbl th:first-child{text-align:left}
.sg-tbl tr.ko td{color:${RED};font-weight:800}.sg-tbl tr.ok td{color:${GREEN}}
.sg-quote{background:#fff;border-left:4px solid ${COPPER};border-radius:3px;padding:8px 11px;margin:6px 0 10px;font-size:13.5px;line-height:1.45;color:#3a3530}
.sg-quote small{display:block;font-size:10.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:${COPPER};margin-bottom:3px}
.sg-notes:empty{display:none}
.sg-note{margin:10px 0 8px 2px;padding:4px 0 4px 10px;border-left:3px solid #1f7a4d;font:italic 300 17px/1.25 ${SERIF};color:#1f6b44;animation:sgIn .35s both}
.sg-note small{display:block;font:700 9.5px Inter,Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#1f7a4d;opacity:.8;font-style:normal}
@keyframes sgIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.sg-course{background:#fff;border:1.5px solid ${PRUNE};border-left-width:6px;border-radius:4px;padding:8px 11px;margin:9px 0 4px;animation:sgIn .35s both}
.sg-course .tag{display:block;color:${PRUNE};font-weight:800;font-size:11px;letter-spacing:.04em;margin-bottom:2px}
.sg-course b{display:block;font:300 15px/1.25 ${SERIF};margin-bottom:2px;color:${INK}}
.sg-course span{font-size:12.5px;color:#4f4a55}
.sg-list{list-style:none;padding:0;margin:6px 0;display:grid;gap:3px}
.sg-list li{font-size:13px;font-weight:700;border-bottom:1px dashed #d6d0c0;padding:3px 0}
.sg-list li span{color:${PRUNE};font-weight:900;margin-right:6px}
.sg-sig{display:flex;justify-content:space-between;align-items:flex-end;gap:10px;margin:12px 0 4px;font-size:11.5px;font-weight:700;color:#6a6f78}
.sg-sig i{font:italic 300 24px ${SERIF};color:#1f6b44;transform:rotate(-4deg);display:inline-block}
.sg-done{display:inline-block;border:3px solid currentColor;font:700 13px Inter,Arial,sans-serif;letter-spacing:.14em;padding:3px 9px;border-radius:5px;transform:rotate(-4deg);margin:4px 0 8px}
.tb.sg .tb-go{background:${INK};border-radius:6px;font-size:15px;padding:12px}
.tb.sg .tb-alt{border-radius:6px;border:1.5px solid #c9c2b0;background:#fffdf6;color:${INK}}
`;

export function openSignature({ formation, audio, isFav, toggleFav, onClose, onEvent, openLead }){
	const play = n => audio && audio.play(n);
	const ev = (...a) => onEvent && onEvent(...a);
	const T = mountTable({
		id:"sg", label:"Dossier Hennart", hint:"",
		theme:{ bg:"#d9d4cc", paper:"#fffefb", paper2:"#f4efe6", ink:INK, dark:INK, accent:PRUNE, accentInk:PRUNE, gold:GOLD, line:"#d6d0c0" },
		mentor:{ name:"", svg:"" }, timeline:TIMELINE, extraCSS:EXTRA_CSS, noTimeline:true,
		meters:[
			{ k:"an", label:"Anomalies / seuil 75 k€", icon:"⚖️", cls:"an", fmt:v => kE(v) },
			{ k:"err", label:"Erreurs", icon:"✎", cls:"err", fmt:v => Math.round(v) }
		]
	});
	T.onClose(() => { closed = true; guide.dispose(); onClose && onClose(); });
	let closed = false;
	const { later, meter, card } = T;

	/* ================= la brasserie : quatre lieux, sur une seule scène ================= */
	// chai (x ≈ −70) · comptoir de dégustation (x ≈ 0) · salle de brassage (x ≈ 70) · salle du conseil (x ≈ 140)
	const VIEWS = {
		chai:[-77, 38, 28, -75, -10, -1], comptoir:[0, 16.5, 12.5, 0, 0, .2], courrier:[0, 15.5, 12, 0, 0, .6],
		cuves:[70, 32, 43, 70, -3, 1], gaz:[97, 5, 9, 97, 3, -14], cession:[0, 15, 13, .6, 0, -.6], conseil:[140, 17, 13, 140, 0, .6], fin:[140, 20, 20, 140, 0, -2]
	};
	const W = createBureau(T.canvas, { views:VIEWS, bg:"#d9d4cc", fog:[90, 210], sunPos:[-14, 26, 12], ring:PRUNE });
	T.bind(W);
	{ const v = VIEWS.chai; W.camera.position.set(v[0], v[1], v[2]); W.controls.target.set(v[3], v[4], v[5]); }
	const { scene, M, mesh, box, cyl, tex, hitBox, label, relabel, anim, fly, popIn, wiggle, doc } = W;
	const guide = guideGeste(T.root, W.camera, T.canvas); W.onFrame(guide.update);
	T.canvas.addEventListener("pointerdown", () => guide.hide());
	const FY = -11;

	/* --- le sol commun : un béton de brasserie --- */
	{ const t = grain(W.renderer, "#9a958c", { w:3, h:3, tilt:3, n:5200, flecks:["rgba(0,0,0,.07)", "rgba(255,255,255,.06)"], repeat:[36, 10] });
		mesh(new THREE.PlaneGeometry(360, 120), new THREE.MeshStandardMaterial({ map:t, roughness:.95 }), 60, FY, 0).rotation.x = -Math.PI/2; }
	const brick = tex(256, 128, (x, w, h) => { x.fillStyle = "#8a4b35"; x.fillRect(0, 0, w, h); for(let r = 0; r < 8; r++) for(let c = 0; c < 5; c++){ x.fillStyle = ["#9a5640", "#83432f", "#a35d45", "#7b3f2c"][(r*3 + c) % 4]; x.fillRect(c*52 + (r % 2)*26 - 26, r*16 + 1, 50, 14); } });
	brick.wrapS = brick.wrapT = THREE.RepeatWrapping;
	const brickM = rep => { const t = brick.clone(); t.needsUpdate = true; t.repeat.set(...rep); return new THREE.MeshStandardMaterial({ map:t, roughness:.9 }); };

	/* --- A · le chai : allées de fûts sur palettes, le quai et le camion --- */
	const chai = new THREE.Group(); scene.add(chai);
	{ const w = mesh(new THREE.PlaneGeometry(64, 34), brickM([6, 3]), -70, FY + 17, -16); chai.add(w); }
	const kegM = M("#c9cdd2", { metalness:.85, roughness:.28 }), ringM = M("#8d939b", { metalness:.8, roughness:.35 }), woodM = M("#b48a5a", { roughness:.8 });
	const pallets = ALLEES.map((a, i) => {
		const g = new THREE.Group(); g.position.set(-86 + (i % 4)*9.2, FY, -7 + Math.floor(i/4)*9); chai.add(g);
		g.add(box(6, .5, 6, woodM, 0, 0, 0), box(6, .5, .8, woodM, 0, .5, -2.6), box(6, .5, .8, woodM, 0, .5, 2.6));
		const kegs = [];
		for(let j = 0; j < 6; j++){
			const k = new THREE.Group(); k.position.set(-1.9 + (j % 3)*1.9, 1, -1.1 + Math.floor(j/3)*2.2); g.add(k);
			k.add(mesh(new THREE.CylinderGeometry(.82, .82, 2.3, 22), kegM, 0, 1.15, 0));
			for(const y of [.35, 1.95]){ const t = mesh(new THREE.TorusGeometry(.84, .07, 6, 22), ringM, 0, y, 0); t.rotation.x = Math.PI/2; k.add(t); }
			k.add(mesh(new THREE.CylinderGeometry(.22, .22, .25, 12), M("#3a3f46"), 0, 2.4, 0));
			const hit = hitBox(1.8, 2.8, 2, 0, 1.3, 0); hit.userData.tap = `keg:${i}:${j}`; k.add(hit); W.tapHits.push(hit);
			kegs.push(k);
		}
		const tag = label("ALLÉE " + a, { size:.6, bg:INK }); tag.position.set(0, 4.6, 0); g.add(tag);
		return { g, kegs, tag, home:g.position.clone(), i, st:"?", gone:false };
	});
	// le quai et la remorque, sur la gauche ; le chariot élévateur
	const truck = new THREE.Group(); truck.position.set(-99, FY, -2); chai.add(truck);
	truck.add(box(10, 1.2, 22, M("#2b2f36"), 0, 1.4, 0), box(10, 9, 22, M("#f2f2ef"), 0, 2.6, 0));
	{ const t = tex(512, 160, (x, w, h) => { x.fillStyle = "#f2f2ef"; x.fillRect(0, 0, w, h); x.fillStyle = COPPER; x.font = `700 70px ${SERIF}`; x.textAlign = "center"; x.fillText("Hennart", w/2, 92); x.fillStyle = INK; x.font = "700 26px Inter,Arial,sans-serif"; x.fillText("BRASSEURS DEPUIS 1921", w/2, 140); });
		const f = mesh(new THREE.PlaneGeometry(18, 5.6), new THREE.MeshBasicMaterial({ map:t }), 5.02, 7.5, 0); f.rotation.y = Math.PI/2; truck.add(f); }
	for(const z of [-7, 7]) for(const x of [-5.1, 5.1]){ const w = mesh(new THREE.CylinderGeometry(1.2, 1.2, .8, 18), M("#1b1e22"), x, 1.2, z); w.rotation.z = Math.PI/2; truck.add(w); }
	const fork = new THREE.Group(); fork.position.set(-96, FY, 12); chai.add(fork);
	fork.add(box(3.6, 2.6, 5, M("#e0a516", { roughness:.5 }), 0, .8, 0), box(3.2, 2.4, 2.4, M("#2b2f36"), 0, 3.4, 1), box(.3, 7, .3, M("#2b2f36"), -1.2, 0, -2.6), box(.3, 7, .3, M("#2b2f36"), 1.2, 0, -2.6), box(3, .25, 3, M("#7a7f86"), 0, .6, -3.8));
	for(const z of [-1.6, 1.6]) for(const x of [-1.9, 1.9]){ const w = mesh(new THREE.CylinderGeometry(.8, .8, .6, 16), M("#1b1e22"), x, .8, z); w.rotation.z = Math.PI/2; fork.add(w); }
	{ const g = label("Départ du camion : 7 h", { size:.62, bg:RED }); g.position.set(-99, FY + 15, -2); chai.add(g); }

	/* --- B, C, F · le comptoir de la salle de dégustation --- */
	const taproom = new THREE.Group(); scene.add(taproom);
	{
		taproom.add(mesh(new THREE.PlaneGeometry(52, 34), brickM([5, 3]), 0, FY + 17, -15));
		// le comptoir : un plateau de chêne épais, une façade de bois sombre
		taproom.add(box(28, .7, 13, new THREE.MeshStandardMaterial({ map:grain(W.renderer, "#9a6b3e", { w:120, h:1.6, tilt:.01, n:2200, flecks:["rgba(0,0,0,.12)", "rgba(255,230,190,.07)"] }), roughness:.45 }), 0, -.7, 0));
		taproom.add(box(27, 10.3, 11, M("#3d2a1e"), 0, FY, -.2));
		// derrière le bar : les tireuses, l'étagère de verres, le tableau des bières
		const bar = new THREE.Group(); bar.position.set(0, 0, -9.5); taproom.add(bar);
		bar.add(box(22, 9, 3, M("#4a3222"), 0, FY, 0));
		for(let i = 0; i < 6; i++){ const x = -7.5 + i*3; bar.add(cyl(.35, .35, 2.6, M("#c9cdd2", { metalness:.9, roughness:.2 }), x, -2, 0), cyl(.2, .35, 1.6, ["#c68a2a", "#3b2416", "#d9b35a", "#8a2b1e", "#e3c27a", "#5c3a1d"][i], x, .4, 0)); }
		for(let r = 0; r < 2; r++){ bar.add(box(20, .3, 2, M("#6b4a32"), 0, 4 + r*3.2, -.6)); for(let i = 0; i < 12; i++) bar.add(cyl(.32, .26, 1.1, M("#e8eef2", { transparent:true, opacity:.55, roughness:.1 }), -8.5 + i*1.55, 4.3 + r*3.2, -.6)); }
		const menu = tex(512, 320, (x, w, h) => { x.fillStyle = "#1d1f1c"; x.fillRect(0, 0, w, h); x.fillStyle = "#f2ead8"; x.font = `300 46px ${SERIF}`; x.textAlign = "center"; x.fillText("Brasseries Hennart", w/2, 66); x.font = "300 28px Inter,Arial,sans-serif"; ["Blonde de la Lys · 5,5 %", "Ambrée des Weppes · 6,8 %", "Triple Hennart · 8,5 %", "Bière de Noël · 7 %"].forEach((s, i) => x.fillText(s, w/2, 130 + i*48)); });
		const mm = mesh(new THREE.PlaneGeometry(12, 7.5), new THREE.MeshBasicMaterial({ map:menu }), 0, 13.5, -1.2); bar.add(mm);
		// des tabourets côté salle
		for(const x of [-9, -3, 3, 9]){ taproom.add(cyl(1.3, 1.3, .5, M("#2b2f36"), x, FY + 7.6, 8.6), cyl(.18, .18, 7.6, M("#5f656d", { metalness:.6 }), x, FY, 8.6)); }
		// les suspensions
		for(const x of [-8, 0, 8]){ taproom.add(cyl(.05, .05, 8, M("#22262e"), x, 14, -1), mesh(new THREE.ConeGeometry(1.4, 1.3, 20, 1, true), M("#22262e", { side:THREE.DoubleSide }), x, 13.4, -1), mesh(new THREE.SphereGeometry(.4, 12, 10), new THREE.MeshBasicMaterial({ color:"#ffe9b8" }), x, 12.9, -1)); }
	}
	// la sacoche de l'auditeur, sur le tabouret de droite ; deux verres de dégustation sur le comptoir
	const bag = new THREE.Group(); bag.position.set(12.3, 0, 4.9); taproom.add(bag);
	bag.add(box(4.2, 2.4, 1.6, M("#3b2a20", { roughness:.6 }), 0, 0, 0), box(4.2, .35, 1.7, M("#2a1d16"), 0, 2.4, 0));
	for(const [x, z, c] of [[12.2, -4.4, "#d9a441"], [13.2, -3.4, "#5c3a1d"]]){ taproom.add(cyl(.55, .45, 2.2, M("#eef3f5", { transparent:true, opacity:.35, roughness:.05 }), x, 0, z), cyl(.5, .42, 1.7, M(c, { roughness:.3 }), x, 0, z)); }

	/* --- D, E · la salle de brassage : les cuves du groupe, les tuyaux, le compteur de gaz --- */
	const brew = new THREE.Group(); scene.add(brew);
	brew.add(mesh(new THREE.PlaneGeometry(60, 34), M("#e7e3da"), 70, FY + 17, -16));
	for(let i = 0; i < 6; i++) brew.add(mesh(new THREE.PlaneGeometry(56, .4), M("#cfc9bd"), 70, FY + 2 + i*5.6, -15.9));
	const copper = M("#b8703f", { metalness:.85, roughness:.3 }), inox = M("#cfd3d8", { metalness:.85, roughness:.25 }), pipeM = M("#a9aeb5", { metalness:.8, roughness:.3 });
	function tank(x, z, r, h, mat, name, sub){
		const g = new THREE.Group(); g.position.set(x, FY, z); brew.add(g);
		g.add(mesh(new THREE.CylinderGeometry(r, r, h, 32), mat, 0, h/2 + 2, 0), mesh(new THREE.SphereGeometry(r, 32, 12, 0, Math.PI*2, 0, Math.PI/2), mat, 0, h + 2, 0), mesh(new THREE.ConeGeometry(r, 2, 32), mat, 0, 1, 0));
		g.children[2].rotation.x = Math.PI;
		for(let i = 0; i < 3; i++){ const a = i*2.1; g.add(mesh(new THREE.CylinderGeometry(.14, .14, 3, 8), M("#5f656d", { metalness:.6 }), Math.cos(a)*r*.8, 1, Math.sin(a)*r*.8)); }
		const t = label(name, { size:.7, bg:INK }); t.position.set(0, h + r + 4.4, 0); g.add(t);
		const s = label(sub, { size:.5, bg:"#fffdf6", fg:INK }); s.position.set(0, h + r + 3, 0); g.add(s);
		return { g, t, s, r, h };
	}
	const MERE_T = tank(70, -8, 4.2, 9, copper, "Hennart SA · société mère", "résultat 700 k€");
	const TX = [52, 64, 76, 88];
	const subT = SUBS.map((s, i) => tank(TX[i], 6, 2.6, 6, inox, s.n, `${s.pct} · résultat ${s.r > 0 ? "+" : ""}${s.r} k€`));
	// les tuyaux : de la mère vers chaque filiale (et de la Lys vers la Flandre)
	const pipe = (a, b, r = .32) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 12), pipeM); m.castShadow = true; W.stick(m, a, b); brew.add(m); return m; };
	SUBS.forEach((s, i) => { const y = FY + 6; pipe(new THREE.Vector3(70, y, -8), new THREE.Vector3(70, y, -1)); pipe(new THREE.Vector3(70, y, -1), new THREE.Vector3(TX[i], y, -1)); pipe(new THREE.Vector3(TX[i], y, -1), new THREE.Vector3(TX[i], y, 6)); });
	pipe(new THREE.Vector3(52, FY + 3.4, 6), new THREE.Vector3(64, FY + 3.4, 6), .22);
	{ const l = label("25 % via la Lys", { size:.45, bg:COPPER }); l.position.set(58, FY + 4.8, 6.4); brew.add(l); }
	// les vannes : une manette qui se pousse sur trois crans, devant chaque filiale
	const valves = SUBS.map((s, i) => {
		const g = new THREE.Group(); g.position.set(TX[i], FY + 1, 11.6); brew.add(g);
		const plate = doc(6.6, 2.4, (x, w, h, D) => {
			x.fillStyle = "#24282f"; x.fillRect(0, 0, w, h);
			["Hors", "MEE", "IG"].forEach((t, k) => { const cx = (k + .5)*w/3, on = D.state.mode === MODES[k]; x.fillStyle = on ? (MODES[k] === "hors" ? "#7d8597" : MODES[k] === "mee" ? GOLD : "#3fae6b") : "#3a3f48"; x.beginPath(); x.roundRect(cx - 70, 22, 140, 56, 10); x.fill(); x.fillStyle = "#fff"; x.font = "700 34px Inter,Arial,sans-serif"; x.textAlign = "center"; x.fillText(t, cx, 62); });
			x.fillStyle = "#9aa1aa"; x.font = "700 22px Inter,Arial,sans-serif"; x.textAlign = "center"; x.fillText("périmètre de consolidation", w/2, h - 26);
		}, { paper:"#24282f", thick:.3 });
		plate.state.mode = s.draft; plate.redraw();
		plate.g.rotation.x = -.5; g.add(plate.g);
		const lever = new THREE.Group(); g.add(lever);
		lever.add(mesh(new THREE.CylinderGeometry(.18, .18, 3, 10), M("#8a1d1d", { roughness:.4 }), 0, 1.5, 0), mesh(new THREE.SphereGeometry(.55, 16, 12), M("#c62828", { roughness:.35 }), 0, 3.1, 0));
		const hit = hitBox(2.4, 4.4, 2.4, 0, 2, 0); lever.add(hit);
		const V = { g, plate, lever, hit, i, mode:s.draft, x:i };
		V.setMode = (m, now) => { V.mode = m; plate.state.mode = m; plate.redraw(); const tx = (MODES.indexOf(m) - 1)*2.2; if(now) lever.position.x = tx; else anim(180, k => lever.position.x += (tx - lever.position.x)*k); };
		V.setMode(s.draft, true);
		return V;
	});
	// la jauge du résultat consolidé : une colonne de verre, au mur
	const gauge = new THREE.Group(); gauge.position.set(55, FY, -11); brew.add(gauge);
	gauge.add(box(4.6, 17, 1, M("#2b2f36"), 0, 0, 0));
	const gZero = 6, gScale = 6/1000;          // 1 000 k€ = 6 unités au-dessus du zéro
	const gFill = mesh(new THREE.BoxGeometry(2.6, 1, .4), M("#3fae6b", { emissive:"#0d3a1f", roughness:.3 }), 0, 0, .7); gauge.add(gFill);
	gauge.add(box(3.6, .12, .3, M("#ffffff"), 0, gZero, .7));
	const gLab = label("", { size:.62, bg:INK }); gLab.position.set(0, 19, 1); gauge.add(gLab);
	{ const l = label("zéro", { size:.42, bg:"#fffdf6", fg:INK }); l.position.set(-3.6, gZero, 1); gauge.add(l); }
	function setGauge(v, now){
		const to = v*gScale, from = gFill.userData.v ?? to; gFill.userData.v = to;
		const draw = q => { const y = from + (to - from)*q, hh = Math.max(.05, Math.abs(y)); gFill.scale.y = hh; gFill.position.y = gZero + y/2; gFill.material = M(y >= 0 ? "#3fae6b" : "#c62828", { emissive:y >= 0 ? "#0d3a1f" : "#3a0d0d", roughness:.3 }); };
		if(now) draw(1); else anim(700, k => draw(W.ease(k)));
		relabel(gLab, `Résultat consolidé : ${v > 0 ? "+" : ""}${Math.round(v).toLocaleString("fr-FR")} k€`, { bg:v >= 0 ? INK : RED });
	}
	// le compteur de gaz, contre le mur, avec sa vitre embuée
	const meterG = new THREE.Group(); meterG.position.set(97, FY + 14, -15.2); brew.add(meterG);
	meterG.add(box(9, 6.4, 2, M("#e3c44a", { roughness:.5 }), 0, -3.2, 0));
	for(const x of [-3, 3]) meterG.add(cyl(.4, .4, 8, pipeM, x, -11.4, 0));
	const GAZ = { dust:null, clean:0 };
	const gazDoc = doc(7.6, 4.6, (x, w, h) => {
		x.fillStyle = "#f6f2e4"; x.fillRect(0, 0, w, h);
		W.T(x, "COMPTEUR GAZ · SITE DE COURTRAI (BE)", 24, 46, 24, { w:900, c:INK });
		W.T(x, "Consommation de l'année 2026", 24, 92, 22, { c:"#5d6470" });
		x.fillStyle = "#1d1f22"; x.fillRect(24, 120, w - 48, 120);
		W.T(x, "1 660 MWh", w/2, 206, 78, { w:700, c:"#f2ead8", a:"center", f:"Consolas,'Courier New',monospace" });
		W.T(x, "2023 : 800 MWh (avant le transfert de la ligne de mise en bouteille)", 24, 290, 19, { c:"#5d6470" });
		W.T(x, "Hennart · Bières de Flandre BV · compteur n° BE-4471", 24, 330, 18, { c:"#8a8f98" });
		if(GAZ.dust) x.drawImage(GAZ.dust, 0, 0, w, h);
	}, { thick:.12 });
	gazDoc.g.rotation.x = Math.PI/2; gazDoc.g.position.set(0, 0, 1.08); meterG.add(gazDoc.g);

	/* --- G · la salle du conseil : table longue, la balance, le rapport --- */
	const board = new THREE.Group(); scene.add(board);
	{
		board.add(mesh(new THREE.PlaneGeometry(54, 34), M("#e9e4da"), 140, FY + 17, -15));
		for(let i = 0; i < 9; i++) board.add(box(.4, 34, .5, M("#a88763"), 117 + i*5.8, FY, -14.8));      // les boiseries
		board.add(box(30, .6, 14, new THREE.MeshStandardMaterial({ map:grain(W.renderer, "#6e4a2e", { w:120, h:1.6, tilt:.01, n:2200, flecks:["rgba(0,0,0,.14)", "rgba(255,230,190,.06)"] }), roughness:.4 }), 140, -.6, 0));
		for(const sx of [-1, 1]) for(const sz of [-1, 1]) board.add(box(.8, 10.4, .8, M("#3d2a1e"), 140 + sx*13.5, FY, sz*5.8));
		// le portrait du fondateur, 1921
		const pt = tex(256, 320, (x, w, h) => { x.fillStyle = "#3a2c22"; x.fillRect(0, 0, w, h); x.fillStyle = "#c9a86a"; x.fillRect(10, 10, w - 20, h - 20); x.fillStyle = "#5d4a3a"; x.fillRect(22, 22, w - 44, h - 44); x.fillStyle = "#d9b48a"; x.beginPath(); x.arc(w/2, 130, 46, 0, 7); x.fill(); x.fillStyle = "#2a1f18"; x.fillRect(w/2 - 70, 180, 140, 120); x.fillStyle = "#f2ead8"; x.font = "700 18px Inter,Arial,sans-serif"; x.textAlign = "center"; x.fillText("Auguste Hennart · 1921", w/2, h - 30); });
		board.add(mesh(new THREE.PlaneGeometry(6, 7.5), new THREE.MeshBasicMaterial({ map:pt }), 140, 12, -14.6));
	}
	const scale = new THREE.Group(); scale.position.set(131, 0, -2.8); board.add(scale);
	scale.add(cyl(1.6, 2, .5, M("#6b4a2a", { metalness:.5, roughness:.35 }), 0, 0, 0), cyl(.25, .25, 5.4, M(GOLD, { metalness:.8, roughness:.25 }), 0, .5, 0));
	const beam = new THREE.Group(); beam.position.y = 6; scale.add(beam);
	beam.add(mesh(new THREE.BoxGeometry(10, .3, .4), M(GOLD, { metalness:.8, roughness:.25 })));
	const pans = [-1, 1].map(s => {
		const p = new THREE.Group(); p.position.set(s*4.6, 0, 0); beam.add(p);
		const hang = new THREE.Group(); p.add(hang);
		for(const a of [0, 2.1, 4.2]){ const m = mesh(new THREE.CylinderGeometry(.03, .03, 4.2, 4), M("#8a8f98", { metalness:.7 }), Math.cos(a)*.9, -2.1, Math.sin(a)*.9); hang.add(m); }
		hang.add(mesh(new THREE.CylinderGeometry(1.5, 1.2, .25, 24), M(GOLD, { metalness:.8, roughness:.25 }), 0, -4.2, 0));
		return { p, hang, s, load:[] };
	});
	{ const w0 = new THREE.Group(); w0.position.set(0, -3.75, 0); pans[1].hang.add(w0); w0.add(cyl(.9, .9, 1.1, M("#4a4f58", { metalness:.7, roughness:.3 }), 0, 0, 0)); const l = label("Seuil 75 k€", { size:.42, bg:INK }); l.position.set(0, 1.8, 0); w0.add(l); }
	{ const l = label("Anomalies non corrigées", { size:.42, bg:PRUNE }); l.position.set(-4.6, 1.2, 0); beam.add(l); }
	let tilt = 0;
	W.onFrame(() => { const want = Math.max(-.32, Math.min(.32, tilt)); beam.rotation.z += (want - beam.rotation.z)*.08; for(const P of pans) P.hang.rotation.z = -beam.rotation.z; });
	function setTilt(){ const left = pans[0].load.reduce((s, w) => s + w.v, 0); tilt = left > SEUIL ? Math.min(.32, .06 + left/4000) : left > 0 ? -.03 : -.08; }
	// les poids de laiton, sur la table, devant la balance
	const weights = POIDS.map((p, i) => {
		const g = new THREE.Group(); const home = new THREE.Vector3(133 + (i - 1.5)*4.2, 0, 4.4); g.position.copy(home); board.add(g);
		const r = .7 + Math.min(1.1, Math.sqrt(p.v)/26);
		g.add(cyl(r, r, 1.3, M(p.k === "perim" ? "#3a3f48" : "#b08a3e", { metalness:.85, roughness:.3 }), 0, 0, 0), cyl(.25, .25, .6, M("#8a6a2e", { metalness:.8 }), 0, 1.3, 0));
		const l = label(`${p.t} · ${p.v >= 100 ? Math.round(p.v) : p.v.toLocaleString("fr-FR")} k€`, { size:.38, bg:p.k === "perim" ? "#3a3f48" : COPPER }); l.position.set(0, 2.7, 0); g.add(l);
		const hit = hitBox(2.8, 3, 2.8, 0, 1, 0); g.add(hit);
		return { ...p, g, home, hit, on:false, r };
	});

	/* --- le mobilier (Kenney CC0), quand il arrive --- */
	modele("modeles/mobilier.glb").then(gl => {
		if(closed) return;
		const put = (n, o) => meuble(gl, n, { parent:scene, ...o });
		const tone = col => m => { const hsl = {}; m.color.getHSL(hsl); if(hsl.s < .25) return m; const c = m.clone(); c.color.set(col); return c; };
		for(const x of [-10, -3.5, 3.5, 10]) for(const s of [-1, 1]) put("chairModernCushion", { h:12, x:140 + x, y:FY, z:s*9.6, ry:s > 0 ? Math.PI : 0, tint:tone(PRUNE) });
		put("pottedPlant", { h:12, x:-22, y:FY, z:-11 }); put("pottedPlant", { h:12, x:162, y:FY, z:-12 });
		put("cardboardBoxClosed", { w:3, x:-50, y:FY, z:-13, ry:.3 }); put("cardboardBoxClosed", { w:2.4, x:-46.5, y:FY, z:-13.5, ry:-.2 });
	}).catch(() => {});

	/* --- les molettes : un compteur à rouleaux que l'on règle chiffre par chiffre, du doigt --- */
	const mol = W.group("mol");
	const MOL = { n:6, digits:[], unit:"€", sign:false, neg:false, onOk:null, wheels:[], unitDoc:null };
	{
		mol.position.set(5.4, 0, 2.2);
		mol.add(box(9.8, 1.1, 4.2, M("#2b2f36", { roughness:.45 }), 0, 0, 0));
		for(let i = 0; i < 6; i++){
			const w = doc(1.2, 2, (x, cw, ch, D) => {
				const d = D.state.d ?? 0;
				const g = x.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, "#bfb8a6"); g.addColorStop(.25, "#f7f2e4"); g.addColorStop(.75, "#f7f2e4"); g.addColorStop(1, "#bfb8a6");
				x.fillStyle = g; x.fillRect(0, 0, cw, ch);
				x.fillStyle = "#b9b2a0"; x.font = `700 ${cw*.5}px Consolas,'Courier New',monospace`; x.textAlign = "center"; x.fillText(String((d + 9) % 10), cw/2, ch*.14);
				x.fillText(String((d + 1) % 10), cw/2, ch*.99);
				x.fillStyle = INK; x.font = `700 ${cw*.82}px Consolas,'Courier New',monospace`; x.fillText(String(d), cw/2, ch*.66);
				x.fillStyle = "rgba(15,49,104,.25)"; x.fillRect(0, ch*.24, cw, 3); x.fillRect(0, ch*.76, cw, 3);
			}, { thick:.5, paper:"#f7f2e4" });
			w.state.d = 0; w.redraw();
			w.g.position.set(-3.9 + i*1.35, .9, -.1); mol.add(w.g);
			MOL.wheels.push(w);
		}
		MOL.unitDoc = doc(1.8, 1.2, (x, cw, ch) => { x.fillStyle = "#2b2f36"; x.fillRect(0, 0, cw, ch); W.T(x, MOL.unit, cw/2, ch*.72, ch*.6, { w:700, c:"#f3e3b8", a:"center" }); }, { paper:"#2b2f36" });
		MOL.unitDoc.g.position.set(4.6, .6, -.1); mol.add(MOL.unitDoc.g);
		const sg = doc(1.1, 1.1, (x, cw, ch) => { x.fillStyle = MOL.neg ? RED : "#3a3f48"; x.beginPath(); x.roundRect(4, 4, cw - 8, ch - 8, 14); x.fill(); W.T(x, MOL.neg ? "−" : "+", cw/2, ch*.74, ch*.72, { w:700, c:"#fff", a:"center" }); }, { paper:"#2b2f36" });
		sg.g.position.set(-5.1, .6, -.1); mol.add(sg.g); MOL.signDoc = sg;
		const sh = hitBox(1.4, 1.6, 1.6, 0, .4, 0); sh.userData.tap = "mol:sign"; sg.g.add(sh); W.tapHits.push(sh);
		// le levier de validation, à droite
		const okG = new THREE.Group(); okG.position.set(0, .6, 1.6); mol.add(okG);
		okG.add(box(7.2, .4, 1, M("#3d7a55", { roughness:.4 }), 0, 0, 0));
		const okT = mesh(new THREE.PlaneGeometry(7, .9), new THREE.MeshBasicMaterial({ map:tex(512, 64, (x, w, h) => { x.fillStyle = "#3d7a55"; x.fillRect(0, 0, w, h); x.fillStyle = "#fff"; x.font = "700 40px Inter,Arial,sans-serif"; x.textAlign = "center"; x.fillText("VALIDER", w/2, 48); }) }), 0, .42, 0); okT.rotation.x = -Math.PI/2; okG.add(okT);
		const okH = hitBox(7.6, 1.2, 1.4, 0, .3, 0); okH.userData.tap = "mol:ok"; okG.add(okH); W.tapHits.push(okH);
		MOL.okG = okG;
	}
	function molSetup(n, unit, o = {}){
		MOL.n = n; MOL.unit = unit; MOL.neg = false; MOL.sign = !!o.sign; MOL.unitDoc.redraw(); MOL.signDoc.g.visible = MOL.sign; MOL.signDoc.redraw(); MOL.signDoc.g.position.x = -3.9 + (6 - n)*1.35 - 1.45;   // le signe, collé au premier chiffre
		MOL.wheels.forEach((w, i) => { const on = i >= 6 - n; w.g.visible = on; w.state.d = 0; w.redraw(); });
	}
	const molValue = () => (MOL.neg ? -1 : 1)*Number(MOL.wheels.filter(w => w.g.visible).map(w => w.state.d).join(""));
	function molDrags(){
		return MOL.wheels.filter(w => w.g.visible).map((w, i) => {
			let z0 = null, d0 = 0;
			return { id:"w" + i, hit:w.hit, g:w.g, noRing:true, lift:1.4,
				press(){ z0 = null; d0 = w.state.d; },
				move(p){ if(z0 === null){ z0 = p.z; return; } const steps = Math.round((z0 - p.z)/.55); const d = ((d0 + steps) % 10 + 10) % 10; if(d !== w.state.d){ w.state.d = d; w.redraw(); play("clic"); } },
				release(e, moved){ if(!moved){ w.state.d = (w.state.d + 1) % 10; w.redraw(); play("clic"); } },
				drop(){} };
		});
	}
	function molAsk(n, unit, o, check){
		molSetup(n, unit, o);
		W.setDrags([...(o.drags || []), ...molDrags()]);
		MOL.onOk = () => { const v = molValue(); anim(160, k => MOL.okG.position.y = .6 - Math.sin(k*Math.PI)*.2); check(v); };
		guide.show(MOL.wheels[6 - n].g, "vert", { gy:.6 });
		// on cadre le compteur : il doit tenir dans l'écran, même étroit
		if(!o.stay) later(250, () => W.zoomOn(mol.position.clone().add(new THREE.Vector3(0, 0, .6)), 13, 7.5));
	}

	/* ================= la fiche : le dossier de travail ================= */
	const S = { errors:0, anomalies:0, learned:[], tested:new Set(), empty:new Set(), lost:new Set(), lasso:false, opinion:null, revealed:null, envelope:null, perim:null };
	meter("an", 0); meter("err", 0);
	let tab = "chai";
	function sheet(step, ref, title, body){
		tab = step;
		const n = TABS.findIndex(t => t[2] === step);
		T.show(`<div class="sg-rings"><i></i><i></i><i></i></div><div class="sg-tabs">${TABS.map(([l], i) => `<span class="${i < n || step === "fin" ? "past" : i === n ? "now" : ""}">${l}</span>`).join("")}</div>
			<header class="sg-hd"><div><b>Brasseries Hennart · comptes consolidés 2026</b><small>Mission de commissariat aux comptes · préparé par toi, en alternance</small></div><div class="sg-ref">RÉF.<b>${ref}</b></div></header>
			${title}${body}<div class="sg-notes" data-notes></div><div data-live></div>`);
	}
	const live = html => { const el = card.querySelector("[data-live]"); if(el) el.innerHTML = html; };
	const append = html => { const el = card.querySelector("[data-live]"); if(el){ el.insertAdjacentHTML("beforeend", html); T.scrollEnd(); } };
	function note(text){ const el = card.querySelector("[data-notes]"); if(!el) return; el.innerHTML = `<div class="sg-note"><small>Revue · H. Vandewalle, associée signataire</small>${text}</div>`; T.scrollEnd(); }
	const clearNote = () => { const el = card.querySelector("[data-notes]"); if(el) el.innerHTML = ""; };
	const h2 = (k, t) => `<div class="sg-k">${k}</div><h2 class="sg-h">${t}</h2>`;
	function course(k){ const [y, n, t] = COURSES[k]; if(!S.learned.includes(k)) S.learned.push(k); return `<div class="sg-course"><span class="tag">📚 Master CCA · ${y}</span><b>${n}</b><span>${t}</span></div>`; }
	const go = (a, t) => `<button class="tb-go" data-a="${a}">${t}</button>`;
	function stage(t, step){ T.stage(t, step); W.look(step); ev("stage", t); T.showHint(""); guide.hide(); }
	function err(){ S.errors++; meter("err", S.errors); play("bad"); ev("err"); }
	function anomaly(v){ S.anomalies += v; meter("an", S.anomalies); }
	function enter(){ W.reset(); clearNote(); W.only([]); guide.hide(); }

	/* ================= A · le chai (scène d'ouverture) ================= */
	function chaiStep(){
		enter(); stage("A · L'inventaire", "chai");
		S.perim = null; S.tested = new Set(); S.empty = new Set(); S.lost = new Set();
		pallets.forEach(P => { P.g.visible = true; P.g.position.copy(P.home); P.st = "?"; P.gone = false; relabel(P.tag, "ALLÉE " + ALLEES[P.i], { bg:INK }); P.kegs.forEach(k => k.rotation.set(0, 0, 0)); });
		fork.position.set(-96, FY, 12);
		const hot = !S.chaiDone;
		sheet("chai", "A-1", h2(hot ? `Mini-jeu · ${esc(formation.name)}` : "Inventaire physique", "6 h 40, le chai de la brasserie"), `${hot ? `<p class="sg-p">Commissaire aux comptes junior, tu certifies les comptes des <b>Brasseries Hennart</b> (groupe fictif). Le fondateur vend, l'acheteur attend tes comptes certifiés. Tout commence par l'inventaire.</p>` : ""}
			<p class="sg-p">Le stock compte <b>8 allées de 120 fûts pleins</b>, à 180 € pièce. Impossible de tout ouvrir : on <b>sonde</b>. <b>Toque un fût de chaque allée</b> : un fût plein sonne mat, un fût vide sonne creux. Vite : le chariot charge les allées dans le camion de 7 h.</p>`);
		const render = () => live(`<table class="sg-tbl"><tr><th>Allée</th><th>Compté par la brasserie</th><th>Ton sondage</th></tr>${pallets.map(P => `<tr class="${P.st === "vide" ? "ko" : P.st === "plein" ? "ok" : ""}"><td>${ALLEES[P.i]}</td><td>120 pleins</td><td>${P.st === "vide" ? "✗ creux : vides" : P.st === "plein" ? "✓ plein" : S.lost.has(P.i) ? "parti sans contrôle" : "…"}</td></tr>`).join("")}</table>`);
		render();
		guide.show(pallets[0].kegs[1], "tap", { gy:2.6 });
		T.showHint("✊ Toque un fût de chaque allée");
		let t = 0, next = 0, busy = false, over = false;
		const order = [0, 1, 2, 3, 4, 5, 6, 7];
		const tick = W.onFrame((now, dt) => {
			if(over || closed) return;
			if(tab !== "chai"){ over = true; tick(); return; }
			t += dt;
			if(!busy && t > 8 + next*5.4 && next < 8){
				busy = true; const P = pallets[order[next]]; next++;
				// le chariot vient chercher l'allée, puis la dépose dans la remorque
				fly(fork, P.home.clone().add(new THREE.Vector3(0, 0, 6)), { h:0, dur:700, ry:0, done:() => {
					if(P.st === "?") { S.lost.add(P.i); render(); }
					P.gone = true;
					fly(P.g, new THREE.Vector3(-99, FY + 2, -2 + (next % 3 - 1)*5), { h:5, dur:900, done:() => { P.g.visible = false; } });
					fly(fork, new THREE.Vector3(-96, FY, 12), { h:0, dur:800, done:() => { busy = false; if(next >= 8) end(); } });
				} });
			}
		});
		W.onTap = id => {
			if(over || !id || !id.startsWith("keg:")) return;
			const [, i, j] = id.split(":").map(Number), P = pallets[i];
			if(P.gone) return;
			const k = P.kegs[j], empty = VIDES.has(i);
			anim(420, q => { k.rotation.z = Math.sin(q*Math.PI*(empty ? 8 : 3))*(empty ? .09 : .03)*(1 - q); });
			play(empty ? "stamp" : "stomp");
			const ripple = mesh(new THREE.TorusGeometry(1, .06, 6, 28), new THREE.MeshBasicMaterial({ color:empty ? "#ffb04a" : "#ffffff", transparent:true }), 0, 2.8, 0); ripple.rotation.x = Math.PI/2; k.add(ripple);
			anim(600, q => { ripple.scale.setScalar(1 + q*1.6); ripple.material.opacity = 1 - q; }, () => k.remove(ripple));
			if(P.st !== "?") return;
			P.st = empty ? "vide" : "plein"; S.tested.add(i); if(empty) S.empty.add(i);
			relabel(P.tag, empty ? `ALLÉE ${ALLEES[i]} · CREUX` : `ALLÉE ${ALLEES[i]} · plein`, { bg:empty ? RED : GREEN });
			render();
			if(S.tested.size + S.lost.size >= 8) end();
		};
		function end(){
			if(over) return; over = true; tick(); W.onTap = null; T.showHint(""); guide.hide();
			const n = S.empty.size, missed = [...VIDES].filter(i => !S.empty.has(i)).length;
			// les allées vides que le sondage n'a pas vues sont révélées par le bon de reprise des consignes
			const v = VIDES.size*FUTS*PRIX/1000; anomaly(v);
			play("chime");
			append(`<p class="sg-p" style="margin-top:6px">${n ? `<b>${n} allée${n > 1 ? "s" : ""} sonne${n > 1 ? "nt" : ""} creux.</b>` : "Aucune allée testée ne sonnait creux."} ${missed ? `Le bon de reprise des consignes du 30 décembre confirme ce que ton sondage ${n ? "laissait penser" : "n'a pas vu"} : <b>3 allées</b> sont des fûts vides revenus des cafés.` : "Le bon de reprise des consignes du 30 décembre le confirme : des fûts vides revenus des cafés."}</p>
				<p class="sg-p">3 allées × 120 fûts × 180 € = <b>64 800 € de stock fictif</b>. Sous le seuil de 75 000 €… pour l'instant.</p>${course("method")}${hot ? "" : go("fec", "Au comptoir : les écritures →")}`);
			S.chaiDone = true;
			if(hot) later(2600, () => palier({ id:"signature", onEvent, openLead, quit:T.close, accent:PRUNE,
				titre:"Des fûts vides comptés pleins : 64 800 € de stock fictif.",
				texte:"Le reste du dossier t'attend : 4 812 écritures, le courrier des clients, les cuves du groupe, l'acheteur… et une signature qui engage ta responsabilité.",
				suite:"Mener toute la mission (≈ 8 min)" }).then(() => fec()));
		}
	}

	/* ================= B · le FEC : le seuil, la réglette, le lasso ================= */
	function fec(){
		enter(); W.only(["mol"]); stage("B · Les écritures", "comptoir");
		sheet("fec", "B-1", h2("Audit légal · seuil de signification", "4 812 écritures, une nuit de clôture"), `<p class="sg-p">Au comptoir de la salle de dégustation, le directeur financier t'a imprimé le <b>FEC</b>, le fichier de toutes les écritures. Avant de chercher, fixe ce qui compte : le <b>seuil de signification</b>, ici <b>5 % du résultat avant impôt</b> présenté, soit 5 % de 1 500 000 €.</p>
			<p class="sg-p"><b>Règle les molettes</b> (fais rouler chaque chiffre du doigt), puis tire le levier <b>Valider</b>.</p>`);
		T.showHint("☝ Fais rouler chaque molette, puis Valider");
		const chart = buildFec(); chart.g.position.set(-4.2, 0, .6); chart.g.visible = false; W.dyn.add(chart.g);
		molAsk(6, "€", {}, v => {
			if(v === 75000){ MOL.onOk = null; play("good"); clearNote(); step2(); return; }
			err(); note(v === 7500 ? "Un zéro de moins : 5 % de 1 500 000, c'est 75 000." : v === 750000 ? "Un zéro de trop : ce serait la moitié du résultat !" : "5 % de 1 500 000 € : divise par 100, multiplie par 5.");
		});
		W.onTap = id => { if(id === "mol:ok" && MOL.onOk) MOL.onOk(); if(id === "mol:sign"){ MOL.neg = !MOL.neg; MOL.signDoc.redraw(); } };
		function step2(){
			W.setDrags([]); W.only([]); popIn(chart.g); guide.hide();
			append(`<p class="sg-ok">✓ Seuil de signification : 75 000 €.</p><p class="sg-p">Voici le nuage des écritures, du 15 décembre au 15 janvier : chaque point est une écriture, plus il est haut, plus elle est grosse. Les <b>cercles creux</b> sont saisis à la main. <b>Fais glisser la réglette rouge</b> jusqu'à ton seuil.</p>`);
			T.showHint("✋ Glisse la réglette jusqu'au seuil");
			later(500, () => W.zoomOn(chart.g.position.clone(), chart.w + 1.4, chart.h + 1.2));
			guide.show(chart.rule, "up", { gy:.4 });
			W.setDrags([{ id:"rule", hit:chart.ruleHit, g:chart.rule, noRing:true, lift:.3,
				move(p){ const lz = Math.max(-chart.h/2 + .3, Math.min(chart.h/2 - .4, p.z - chart.g.position.z)); chart.state.ruleZ = lz; chart.rule.position.z = lz; chart.redraw(); },
				drop(){
					const v = chart.valAt(chart.state.ruleZ);
					if(v > 55000 && v < 100000){ chart.state.ruleZ = chart.zOf(75000); chart.rule.position.z = chart.state.ruleZ; chart.state.ruled = true; chart.redraw(); play("good"); W.setDrags([]); step3(); }
					else note(v >= 100000 ? `La réglette est à ${eur(v)} : au-dessus du seuil, des anomalies significatives passeraient dessous.` : `À ${eur(v)}, tout le nuage passe au-dessus : on ne voit plus rien.`);
				} }]);
		}
		function step3(){
			T.showHint("✍ Entoure au doigt les écritures suspectes");
			append(`<p class="sg-p">Sept écritures dépassent le seuil. La plupart sont automatiques (paie, TVA, fournisseurs) ; les autres méritent un regard. <b>Entoure au doigt</b>, d'un seul trait, celles qui maquillent la clôture du 31 décembre, et elles seulement.</p>`);
			guide.show(chart.at(chart.xOf(6), chart.yOf(4000)), "trace", { r:60 });          // le geste seulement, loin des écritures à trouver
			W.setFree({ lift:.2,
				down(p){ const [x, y] = chart.px2(p); if(x < 0 || y < 0 || x > chart.c.width || y > chart.c.height) return false; chart.state.path = [[x, y]]; play("swipe"); return true; },
				move(p){ const [x, y] = chart.px2(p); chart.state.path.push([x, y]); chart.redraw(); },
				up(){
					const path = chart.state.path || []; chart.state.path = null;
					if(path.length < 8){ chart.redraw(); return; }
					const inside = SPOTS.filter(s => s.m >= 75000 && inPoly([chart.xOf(s.d), chart.yOf(s.m)], path)).map(s => s.k);
					const want = ["avoir", "extourne"];
					const good = want.every(k => inside.includes(k)) && inside.length === 2;
					if(good){ chart.state.lasso = path; chart.state.found = true; chart.redraw(); W.setFree(null); play("good"); done(); return; }
					chart.state.lasso = path; chart.redraw(); later(700, () => { chart.state.lasso = null; chart.redraw(); });
					err();
					note(!inside.length ? "Ton trait n'entoure aucun point au-dessus du seuil." : inside.some(k => !want.includes(k) && k !== "avoir2") ? "La paie, la TVA, l'emprunt : ce sont des écritures automatiques, rien d'anormal. Regarde les saisies à la main, autour du 31 décembre." : inside.includes("avoir2") ? "Le 18 décembre, l'avoir de la verrerie a sa pièce jointe : il est justifié. Cherche une saisie manuelle collée à la clôture… et ce qui se passe juste après." : "Il en manque une : que devient cette écriture deux jours plus tard ?");
				} });
		}
		function done(){
			T.showHint(""); guide.hide(); S.lasso = true; anomaly(380);
			append(`<div class="sg-quote"><small>Les deux écritures entourées</small>${SPOTS[0].l}<br>${SPOTS[1].l}</div>
				<p class="sg-p">Le 31 décembre à 23 h 47, le DAF enregistre à la main un <b>avoir de 380 000 €</b> qui diminue les charges, sans pièce. Le 2 janvier, il l'annule. L'exercice 2026 est embelli de 380 000 €, puis tout revient comme avant : c'est un <b>maquillage de clôture</b>.</p>${course("audit")}${course("bi")}${go("courrier", "Ouvrir le courrier des clients →")}`);
		}
	}
	const inPoly = ([x, y], P) => { let c = false; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const [xi, yi] = P[i], [xj, yj] = P[j]; if(((yi > y) !== (yj > y)) && x < (xj - xi)*(y - yi)/(yj - yi) + xi) c = !c; } return c; };
	function buildFec(){
		// un nuage déterministe : ~180 écritures courantes, et les écritures de SPOTS
		let seed = 11; const r = () => (seed = (seed*16807) % 2147483647)/2147483647;
		const bulk = Array.from({ length:180 }, () => { const d = r()*31; const m = Math.exp(Math.log(900) + r()*r()*Math.log(60)); return { d, m, man:r() < .12 }; });
		const L = 120, R = 40, TOP = 80, BOT = 90;
		const D = doc(15.5, 9.4, (x, w, h, D) => {
			x.fillStyle = "#fffdf8"; x.fillRect(0, 0, w, h);
			if(!D.xOf) return;                          // premier tracé, avant que les échelles ne soient posées
			W.T(x, "FEC ·Brasseries Hennart · 4 812 écritures · montants absolus, échelle logarithmique", 28, 50, 24, { w:800, c:INK });
			const pw = w - L - R, ph = h - TOP - BOT;
			// les week-ends, la clôture du 31 décembre
			for(let d = 0; d < 31; d++){ const wd = (d + 2) % 7; if(wd === 5 || wd === 6){ x.fillStyle = "rgba(15,49,104,.05)"; x.fillRect(L + d/31*pw, TOP, pw/31, ph); } }
			const xc = L + 16.5/31*pw; x.strokeStyle = PRUNE; x.lineWidth = 3; x.setLineDash([10, 8]); x.beginPath(); x.moveTo(xc, TOP); x.lineTo(xc, TOP + ph); x.stroke(); x.setLineDash([]);
			W.T(x, "clôture 31/12", xc + 8, TOP + 26, 20, { w:800, c:PRUNE });
			for(const [v, t] of [[1000, "1 k€"], [10000, "10 k€"], [100000, "100 k€"], [1000000, "1 M€"]]){ const y = D.yOf(v); x.fillStyle = "#e3dccd"; x.fillRect(L, y, pw, 2); W.T(x, t, L - 12, y + 7, 20, { a:"right", c:"#6a6f78", w:700 }); }
			for(const [d, t] of [[0, "15/12"], [7, "22/12"], [14, "29/12"], [17, "01/01"], [24, "08/01"], [30, "14/01"]]) W.T(x, t, D.xOf(d), h - BOT + 34, 20, { a:"center", c:"#6a6f78", w:700 });
			// la réglette du seuil : tout ce qui la dépasse s'allume
			const ry = D.yAtZ(D.state.ruleZ);
			const pts = [...bulk, ...SPOTS];
			for(const p of pts){
				const px = D.xOf(p.d), py = D.yOf(p.m), above = D.state.ruled && py < ry;
				x.beginPath(); x.arc(px, py, p.k ? 9 : 6, 0, 7);
				if(p.man){ x.strokeStyle = above ? RED : "#6f7784"; x.lineWidth = 3; x.stroke(); }
				else { x.fillStyle = above ? INK : "#a9b0ba"; x.fill(); }
			}
			if(D.state.ruled) W.T(x, "seuil 75 000 €", w - R - 6, ry - 10, 22, { a:"right", w:900, c:RED });
			// le trait du lasso
			const path = D.state.path || D.state.lasso;
			if(path && path.length > 1){ x.strokeStyle = D.state.found ? GREEN : "rgba(135,40,80,.85)"; x.lineWidth = 6; x.lineJoin = "round"; x.beginPath(); path.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); if(!D.state.path) x.closePath(); x.stroke(); }
			// la légende
			x.fillStyle = "#a9b0ba"; x.beginPath(); x.arc(L + 10, h - 30, 7, 0, 7); x.fill(); W.T(x, "automatique", L + 26, h - 23, 19, { c:"#6a6f78", w:700 });
			x.strokeStyle = "#6f7784"; x.lineWidth = 3; x.beginPath(); x.arc(L + 190, h - 30, 7, 0, 7); x.stroke(); W.T(x, "saisie manuelle", L + 206, h - 23, 19, { c:"#6a6f78", w:700 });
			x.fillStyle = "rgba(15,49,104,.08)"; x.fillRect(L + 400, h - 40, 22, 18); W.T(x, "week-end", L + 430, h - 23, 19, { c:"#6a6f78", w:700 });
		}, { px:80 });
		const pw = D.c.width - L - R, ph = D.c.height - TOP - BOT;
		const lmin = Math.log(500), lmax = Math.log(2000000);
		D.xOf = d => L + d/31*pw;
		D.yOf = m => TOP + ph*(1 - (Math.log(m) - lmin)/(lmax - lmin));
		D.yAtZ = z => (z/D.h + .5)*D.c.height;
		D.zOf = m => (D.yOf(m)/D.c.height - .5)*D.h;
		D.valAt = z => Math.exp(lmin + (1 - (D.yAtZ(z) - TOP)/ph)*(lmax - lmin));
		D.state.ruleZ = D.zOf(1400);
		// la réglette : une barre de plexiglas rouge, posée en travers du nuage
		const rule = new THREE.Group(); D.g.add(rule);
		rule.add(mesh(new THREE.BoxGeometry(D.w - 1, .14, .34), M("#d23a3a", { transparent:true, opacity:.75, roughness:.2 }), 0, .14, 0));
		rule.add(mesh(new THREE.BoxGeometry(.9, .5, .9), M("#8a1d1d"), D.w/2 - .2, .3, 0));
		const hit = hitBox(D.w, .8, 1.3, 0, .3, 0); rule.add(hit);
		rule.position.z = D.state.ruleZ; D.rule = rule; D.ruleHit = hit; D.redraw();
		return D;
	}

	/* ================= C · le courrier des clients : le coupe-papier, la provision ================= */
	function courrier(){
		enter(); stage("C · Les clients", "courrier");
		sheet("courrier", "C-1", h2("Circularisation des clients", "Le courrier est arrivé"), `<p class="sg-p">En décembre, tu as écrit à quatre clients pour qu'ils confirment ce qu'ils doivent à Hennart. Trois réponses sont arrivées. <b>Ouvre chaque enveloppe d'un coup de coupe-papier</b> le long du bord.</p>
			<table class="sg-tbl" data-bal><tr><th>Client (balance)</th><th>Solde TTC</th><th>Réponse</th></tr>${BALANCE.map(b => `<tr data-k="${b.k}"><td>${b.n}</td><td>${eur(b.m)}</td><td>…</td></tr>`).join("")}</table>`);
		T.showHint("✂ Glisse le doigt le long du bord de l'enveloppe");
		const env = LETTRES.map((L, i) => {
			const D = doc(5.6, 3.6, (x, w, h, D) => {
				x.fillStyle = D.state.open ? "#e9e0cc" : "#f2e9d6"; x.fillRect(0, 0, w, h);
				if(!D.state.open){ x.fillStyle = "#e3d8bf"; x.beginPath(); x.moveTo(0, 0); x.lineTo(w/2, h*.48); x.lineTo(w, 0); x.fill(); x.strokeStyle = "#c9bd9f"; x.lineWidth = 3; x.stroke(); }
				else { x.fillStyle = "#cbbf9f"; x.fillRect(0, 0, w, 14); }
				W.T(x, "Cabinet Vandewalle & Associés", 40, h*.66, 24, { w:700, c:INK });
				W.T(x, "Commissariat aux comptes · 59000 Lille", 40, h*.66 + 34, 20, { c:"#5d6470" });
				x.fillStyle = PRUNE; x.fillRect(w - 110, 26, 76, 92); W.T(x, "R", w - 72, 92, 54, { w:700, c:"#fff", a:"center" });
				W.T(x, "Réponse : " + BALANCE.find(b => b.k === L.k).n, 40, h - 30, 18, { c:"#8a8f98", w:700 });
			}, { thick:.12 });
			D.state.open = false; D.redraw();
			D.g.position.set(-8.4 + i*5.9, 0, -1.4); D.g.rotation.y = (i - 1)*.05; W.dyn.add(D.g);
			return { L, D, open:false, read:false };
		});
		// le coupe-papier
		const knife = new THREE.Group(); knife.position.set(10.4, .2, 3.6); knife.rotation.y = -.5; W.dyn.add(knife);
		knife.add(mesh(new THREE.BoxGeometry(3.6, .08, .5), M("#c9cdd2", { metalness:.9, roughness:.2 }), 1.4, .1, 0), mesh(new THREE.BoxGeometry(1.8, .3, .7), M("#5c3a1d"), -1.2, .15, 0));
		W.zoomOn(new THREE.Vector3(-2.5, 0, -1), 19, 6);
		guide.show(env[0].D.at(40, 30), "side");
		let opened = 0, shown = null;
		W.setFree({ lift:.15,
			down(p){ this.path = [p.clone()]; knife.position.set(p.x, .3, p.z); return true; },
			move(p){ this.path.push(p.clone()); knife.position.set(p.x, .3, p.z); },
			up(){
				const path = this.path || []; this.path = null;
				if(path.length < 3) return;
				for(const E of env){ if(E.open) continue;
					// le trait doit longer le bord supérieur de l'enveloppe, sur au moins la moitié de sa largeur
					const pts = path.map(q => E.D.px2(q)).filter(([x, y]) => y > -60 && y < E.D.c.height*.35 && x > -40 && x < E.D.c.width + 40);
					if(pts.length < 2) continue;
					const span = Math.max(...pts.map(q => q[0])) - Math.min(...pts.map(q => q[0]));
					if(span < E.D.c.width*.45){ note("Un vrai coup de coupe-papier : tout le long du bord, d'un côté à l'autre."); continue; }
					E.open = true; play("swipe"); E.D.state.open = true; E.D.redraw(); openLetter(E); return;
				}
			} });
		function openLetter(E){
			opened++; guide.hide();
			const L = E.L;
			const P = doc(6.4, 5, (x, w, h) => {
				x.fillStyle = "#fffefa"; x.fillRect(0, 0, w, h);
				x.fillStyle = L.ok ? NAVY : "#5d4a3a"; x.fillRect(0, 0, w, 12);
				W.T(x, L.de, 30, 62, 22, { w:800, c:INK });
				W.T(x, "Objet : votre demande de confirmation de solde au 31/12/2026", 30, 104, 19, { c:"#5d6470" });
				L.t.forEach((s, i) => W.T(x, s, 30, 170 + i*44, 27, { c:INK, f:SERIF }));
				W.T(x, "Signature et cachet", w - 30, h - 34, 18, { a:"right", c:"#8a8f98", w:700 });
			}, { thick:.04 });
			const at = E.D.g.position.clone(); P.g.position.copy(at); P.g.scale.setScalar(.3); W.dyn.add(P.g);
			fly(P.g, new THREE.Vector3(0, 1.2, 3), { s:1, h:2, dur:500 });
			fly(E.D.g, E.D.g.position.clone().setZ(-4.6), { h:.5, s:.7, dur:500 });
			const row = card.querySelector(`[data-bal] tr[data-k="${L.k}"]`);
			later(600, () => {
				if(row){ row.lastElementChild.textContent = L.ok ? "✓ confirmé" : "✗ liquidation"; row.className = L.ok ? "ok" : "ko"; }
				play(L.ok ? "good" : "chime");
				// la lettre reste lisible jusqu'à l'ouverture suivante ; la troisième se range d'elle-même
				const n = opened, park = () => fly(P.g, new THREE.Vector3(-11 + n*1.2, .3 + n*.05, 4.4), { s:.45, h:1, dur:400 });
				if(shown) shown(); shown = park;
				if(opened >= 3) later(2600, () => { park(); shown = null; provision(); });
			});
		}
		function provision(){
			W.setFree(null); knife.visible = false; T.showHint("☝ Règle les molettes, puis Valider"); W.only(["mol"]);
			append(`<p class="sg-p" style="margin-top:6px"><b>Distri-Nord est en liquidation.</b> Sur 144 000 € TTC, le liquidateur prévoit de rendre 25 %. Hennart doit constater une <b>provision</b> pour ce qu'il va perdre. La TVA d'une créance perdue se récupère auprès de l'État : on provisionne le <b>hors taxe</b> (TVA à 20 %). <b>Règle le montant de la provision.</b></p>`);
			molAsk(6, "€", {}, v => {
				if(v === 90000){ MOL.onOk = null; W.setDrags([]); play("good"); clearNote(); anomaly(90); W.only([]); T.showHint(""); guide.hide();
					append(`<p class="sg-ok">✓ 144 000 € TTC = 120 000 € HT ; perte de 75 % : provision de 90 000 €.</p><p class="sg-p">Hennart n'avait rien provisionné : 90 000 € de charges oubliées, au-dessus du seuil à elles seules.</p>${course("diff")}${go("cuves", "Descendre en salle de brassage →")}`); return; }
				err(); note(v === 108000 ? "75 % de 144 000 : c'est juste, mais sur le TTC. La TVA se récupère : on provisionne le hors taxe." : v === 30000 || v === 36000 ? "Ça, c'est ce que Hennart récupérera. La provision, c'est ce qu'il perd." : v === 120000 ? "Tout le HT ? Le liquidateur rendra quand même 25 %." : "Hors taxe : 144 000 ÷ 1,2. Puis la part perdue : 75 %.");
			});
			W.onTap = id => { if(id === "mol:ok" && MOL.onOk) MOL.onOk(); };
		}
	}

	/* ================= D · les cuves du groupe : le périmètre de consolidation ================= */
	function consoValue(){ let v = MERE; valves.forEach((V, i) => { const s = SUBS[i]; if(V.mode === "ig") v += s.r; else if(V.mode === "mee") v += s.r*(SHARE[s.k] ?? .3); }); return v; }
	function cuves(){
		enter(); stage("D · Le groupe", "cuves");
		valves.forEach((V, i) => V.setMode(SUBS[i].draft, true)); setGauge(consoValue(), true);
		sheet("cuves", "D-1", h2("Consolidation · normes IFRS", "Les cuves du groupe"), `<p class="sg-p">Dans la salle de brassage, le DAF a fait peindre le groupe sur les cuves : la mère en cuivre, ses quatre filiales en inox. Devant chacune, une <b>vanne</b> : hors périmètre, mise en équivalence (MEE) ou intégration globale (IG). Sa version donne un résultat consolidé de <b>1 500 k€</b>.</p>
			<p class="sg-p"><b>Pousse chaque manette sur le bon cran</b>, d'après le pourcentage de <b>contrôle</b>, puis valide le périmètre. Regarde la jauge.</p>
			<table class="sg-tbl"><tr><th>Filiale</th><th>Détenue par Hennart</th><th>Résultat</th></tr>${SUBS.map(s => `<tr><td>${s.n}</td><td>${s.pct}</td><td>${s.r > 0 ? "+" : ""}${s.r} k€</td></tr>`).join("")}</table>${go("perimetre", "Valider le périmètre")}`);
		T.showHint("✋ Pousse les manettes sur le bon cran");
		guide.show(valves[0].lever, "side", { gy:3 });
		W.setDrags(valves.map(V => ({ id:"v" + V.i, hit:V.hit, g:V.lever, noRing:true, plane:new THREE.Plane(new THREE.Vector3(0, 1, 0), -(FY + 4)),
			move(p){ V.lever.position.x = Math.max(-2.4, Math.min(2.4, p.x - V.g.position.x)); },
			drop(){ const k = Math.max(0, Math.min(2, Math.round(V.lever.position.x/2.2) + 1)); const was = V.mode; V.setMode(MODES[k]); if(was !== V.mode){ play("clic"); setGauge(consoValue()); } },
			release(e, moved){ if(!moved){ const k = (MODES.indexOf(V.mode) + 1) % 3; V.setMode(MODES[k]); play("clic"); setGauge(consoValue()); } } })));
	}
	function perimetre(){
		if(S.perim || tab !== "cuves") return;
		const bad = valves.filter((V, i) => V.mode !== SUBS[i].good);
		if(bad.length){
			err(); const s = SUBS[bad[0].i], V = bad[0];
			note(s.k === "flandre" && V.mode === "mee" ? "40 % en direct, d'accord. Mais Hennart contrôle la Lys, qui tient 25 % de plus : combien de droits de vote Hennart contrôle-t-il ?" : s.k === "flandre" ? "La Flandre perd 900 k€, c'est vrai. Mais on consolide ce qu'on contrôle, pas ce qui arrange." : s.k === "ferrain" ? "30 % : Hennart pèse sur les décisions, sans les prendre seul. Ce n'est pas du contrôle." : s.k === "sci" ? "8 % d'une SCI : ni contrôle ni influence notable." : "80 % : Hennart décide seul.");
			wiggle(bad[0].g); return;
		}
		const v = consoValue(); W.setDrags([]); T.showHint(""); guide.hide(); play("chime"); clearNote();
		S.perim = true; anomaly(1040);
		live(`<p class="sg-ok">✓ Lys et Flandre en intégration globale, Ferrain en mise en équivalence, la SCI hors périmètre.</p>
			<p class="sg-p">${SUBS[1].why}</p><p class="sg-p">Le résultat consolidé passe de <b>1 500 k€ à ${v} k€</b>. Le DAF avait sorti la filiale belge, déficitaire, et intégré la malterie, bénéficiaire. Et la Lys ne pourra pas entrer dans l'intégration fiscale : détenue à 80 %, sous le seuil de 95 %.</p>${course("conso")}${course("fisc")}${go("gaz", "Relever le compteur de gaz →")}`);
		T.scrollEnd();
	}

	/* ================= E · le compteur de gaz : frotter la vitre ================= */
	function gaz(){
		enter(); stage("E · La durabilité", "gaz");
		const c = document.createElement("canvas"); c.width = gazDoc.c.width; c.height = gazDoc.c.height;
		const x = c.getContext("2d"); x.fillStyle = "rgba(214,214,206,.96)"; x.fillRect(0, 0, c.width, c.height);
		for(let i = 0; i < 400; i++){ x.fillStyle = `rgba(${180 + Math.random()*40},${180 + Math.random()*40},${170 + Math.random()*30},.5)`; x.beginPath(); x.arc(Math.random()*c.width, Math.random()*c.height, 4 + Math.random()*14, 0, 7); x.fill(); }
		x.fillStyle = "#7d7a70"; x.font = "700 30px Inter,Arial,sans-serif"; x.textAlign = "center"; x.fillText("vitre embuée", c.width/2, c.height/2);
		GAZ.dust = c; gazDoc.redraw();
		sheet("gaz", "E-1", h2("Audit de durabilité", "Moins 30 % de gaz, vraiment ?"), `<div class="sg-quote"><small>Rapport de durabilité 2026 · page 4</small>« Grâce à notre nouvelle chaudière, le groupe a <b>réduit de 30 %</b> sa consommation de gaz depuis 2023 : de 4 200 à 2 940 MWh. »</div>
			<p class="sg-p">Ces chiffres sont ceux de <b>Comines</b>. Mais la ligne de mise en bouteille a déménagé en Belgique. Le compteur du site de Courtrai est là, la vitre couverte de buée. <b>Frotte la vitre du doigt</b> pour le lire.</p>`);
		T.showHint("☝ Frotte la vitre du compteur");
		guide.show(meterG, "side", { gy:-2.6 });
		let cleared = 0, rubbing = false;
		W.setFree({ plane:new THREE.Plane(new THREE.Vector3(0, 0, 1), -(-15.2 + 1.2)),
			down(p){ rubbing = true; last = null; rub(p); return true; },
			move(p){ if(rubbing) rub(p); },
			up(){ rubbing = false; last = null; } });
		let last = null;
		function rub(p){
			const [px, py] = gazDoc.px2(p); if(px < -40 || py < -40 || px > c.width + 40 || py > c.height + 40){ last = null; return; }
			// un trait continu entre deux relevés du doigt, même si le geste est rapide
			x.globalCompositeOperation = "destination-out"; x.lineCap = "round"; x.lineWidth = 92;
			x.beginPath(); x.moveTo(...(last || [px, py])); x.lineTo(px, py); x.stroke(); x.globalCompositeOperation = "source-over"; last = [px, py];
			gazDoc.redraw(); cleared += 1;
			if(cleared % 6 === 0) play("swipe");
			if(cleared > 8 && cleared % 3 === 0){
				const d = x.getImageData(0, 0, c.width, c.height).data; let op = 0; for(let i = 3; i < d.length; i += 64) if(d[i] > 40) op++;
				if(op/(d.length/64) < .45){ W.setFree(null); GAZ.dust = null; gazDoc.redraw(); play("good"); guide.hide(); T.showHint(""); later(2200, calcStep); }
			}
		}
		function calcStep(){
			T.showHint("☝ Règle la variation en %, puis Valider");
			append(`<p class="sg-p" style="margin-top:6px"><b>Courtrai : 1 660 MWh en 2026, contre 800 en 2023.</b> Le rapport doit couvrir tout le groupe, comme les comptes. Groupe 2023 : 4 200 + 800 = 5 000 MWh. Groupe 2026 : 2 940 + 1 660. <b>De combien a vraiment baissé la consommation, en % ?</b> (le bouton + / − règle le signe)</p>`);
			W.look("comptoir"); W.only(["mol"]);
			molAsk(2, "%", { sign:true }, v => {
				if(Math.abs(v) === 8){ MOL.onOk = null; W.setDrags([]); play("good"); clearNote(); W.only([]); T.showHint(""); guide.hide();
					append(`<p class="sg-ok">✓ (4 600 − 5 000) ÷ 5 000 = −8 %.</p><p class="sg-p">L'usine n'a pas économisé le gaz : elle l'a déplacé en Belgique. Annoncer −30 % sur un périmètre choisi, c'est du <b>greenwashing</b> : le rapport de durabilité sera modifié, ou ton avis le dira.</p>${course("durab")}${go("cession", "Remonter au comptoir : l'acheteur →")}`); return; }
				err(); note(Math.abs(v) === 30 ? "−30 %, c'est Comines seul : le périmètre du rapport doit être celui des comptes consolidés." : Math.abs(v) === 92 ? "4 600 ÷ 5 000 = 92 % : la consommation a donc baissé de… ?" : "Additionne les deux sites, chaque année, puis compare : (2026 − 2023) ÷ 2023.");
			});
			W.onTap = id => { if(id === "mol:ok" && MOL.onOk) MOL.onOk(); if(id === "mol:sign"){ MOL.neg = !MOL.neg; MOL.signDoc.redraw(); } };
		}
	}

	/* ================= F · l'acheteur, et l'enveloppe du fondateur ================= */
	function cession(){
		enter(); W.only(["mol"]); stage("F · La cession", "cession");
		const loi = doc(6.2, 6.6, (x, w, h) => {
			x.fillStyle = "#fffefa"; x.fillRect(0, 0, w, h); x.fillStyle = "#e86a10"; x.fillRect(0, 0, w, 14);
			W.T(x, "Van der Linde Brouwerijen B.V. (fictitious)", 28, 62, 22, { w:800, c:INK });
			W.T(x, "Letter of intent · Brasseries Hennart", 28, 100, 22, { c:"#5d6470" });
			["Our offer values the group at 7 × EBITDA,", "less net debt, on the basis of the 2026", "consolidated accounts, as certified by", "the statutory auditor.", "", "Reported EBITDA: €3.0m · Net debt: €8.4m", "Indicative price: €12.6m"].forEach((s, i) => W.T(x, s, 28, 160 + i*44, 26, { c:INK, f:SERIF, w:i >= 5 ? 700 : 300 }));
		}, { thick:.04 });
		loi.g.position.set(-6, 0, .2); loi.g.rotation.y = .06; W.dyn.add(loi.g);
		sheet("cession", "F-1", h2("Évaluation · transmission · anglais", "Ce que vaut vraiment Hennart"), `<p class="sg-p">Sur le comptoir, la lettre d'intention de l'acheteur néerlandais : <b>7 fois l'EBITDA, moins la dette nette</b>, sur la base des comptes certifiés. Il a compté 12,6 M€.</p>
			<p class="sg-p">Avec tes corrections, l'EBITDA tombe à <b>3 000 − 380 (l'avoir) − 65 (les fûts vides) − 600 (l'EBITDA négatif de la Flandre) = 1 955 k€</b>. La dette nette reste de 8 400 k€. <b>Règle le prix corrigé, en k€.</b></p>`);
		T.showHint("☝ Règle le prix en k€, puis Valider");
		molAsk(5, "k€", {}, v => {
			if(v === 5285){ MOL.onOk = null; W.setDrags([]); play("good"); clearNote(); W.only([]); envelope(); return; }
			err(); note(v === 13685 ? "7 × 1 955 = 13 685 : il reste à retirer la dette nette." : v === 12600 ? "C'est le prix de l'acheteur, sur l'EBITDA présenté. Refais-le avec l'EBITDA corrigé." : "7 × 1 955, puis moins 8 400.");
		});
		W.onTap = id => { if(id === "mol:ok" && MOL.onOk) MOL.onOk(); };
		function envelope(){
			T.showHint("✋ Fais glisser l'enveloppe sur le comptoir");
			append(`<p class="sg-ok">✓ 7 × 1 955 − 8 400 = 5 285 k€, contre 12,6 M€ annoncés.</p><p class="sg-p">Et un ratio dette nette / EBITDA de <b>4,3</b> : le covenant de la banque (3,5 au plus) est rompu. Le prêt devient exigible, la continuité d'exploitation est en jeu : tu devras <b>déclencher la procédure d'alerte</b>.</p>${course("eval")}${course("diffic")}${course("anglais")}
				<div class="sg-quote"><small>Bernard Hennart, le fondateur, s'accoude au comptoir</small>« Mes comptes, vous les connaissez mieux que personne. Accompagnez-moi pour la vente : une mission de conseil, 60 000 €. Tout est dans l'enveloppe. Vous me rendrez ça… plus confortable, disons. »</div>
				<p class="sg-p"><b>Fais glisser l'enveloppe</b> : vers ta sacoche, ou de l'autre côté du comptoir.</p>`);
			const E = doc(4.6, 2.8, (x, w, h) => { x.fillStyle = "#f6f1e3"; x.fillRect(0, 0, w, h); x.fillStyle = "#e9dfc6"; x.beginPath(); x.moveTo(0, 0); x.lineTo(w/2, h*.5); x.lineTo(w, 0); x.fill(); W.T(x, "Lettre de mission · conseil", 30, h*.72, 24, { w:700, c:INK }); W.T(x, "Honoraires : 60 000 € HT", 30, h*.72 + 34, 20, { c:"#5d6470" }); x.fillStyle = "#8a1d1d"; x.beginPath(); x.arc(w/2, h*.5, 26, 0, 7); x.fill(); W.T(x, "H", w/2, h*.5 + 11, 30, { w:700, c:"#f2ead8", a:"center" }); }, { thick:.1 });
			const home = new THREE.Vector3(2.4, 0, -3.2); E.g.position.set(2.4, 0, -7); W.dyn.add(E.g); fly(E.g, home, { h:.2, dur:600 });
			const back = label("Le rendre à M. Hennart", { size:.5, bg:INK }); back.position.set(1, 2.6, -6.2); W.dyn.add(back);
			const keep = label("Dans ma sacoche", { size:.5, bg:COPPER }); keep.position.set(12.3, 4.6, 4.9); W.dyn.add(keep);
			W.zoomOn(new THREE.Vector3(5.5, 0, -.6), 19, 14);
			guide.show(E.g, "side");                     // montrer le geste, pas la destination : la décision t'appartient
			W.setDrags([{ id:"env", g:E.g, hit:E.hit, home, lift:.9 }]);
			W.setZones([{ id:"back", pos:() => new THREE.Vector3(0, .5, -6.4) }, { id:"keep", pos:() => new THREE.Vector3(12.3, 2.4, 4.9), obj:bag }]);
			W.onDrop = (d, z) => {
				if(z === "keep"){
					err(); S.envelope = "pris"; fly(E.g, new THREE.Vector3(12.3, 2.6, 4.9), { s:.5, dur:400, done:() => { E.g.visible = false; later(900, () => { E.g.visible = true; E.g.scale.setScalar(1); fly(E.g, home, { dur:500 }); }); } });
					note("Halte. Le commissaire aux comptes ne peut pas conseiller la société dont il certifie les comptes : c'est la règle d'indépendance. Accepter, c'est perdre le mandat, et ta signature ne vaudrait plus rien. Rends-la.");
					return;
				}
				S.envelope = S.envelope || "rendu"; W.setDrags([]); W.setZones([]); T.showHint(""); guide.hide(); play("good"); clearNote();
				fly(E.g, new THREE.Vector3(0, 0, -8), { h:.2, dur:500, done:() => { E.g.visible = false; } }); back.visible = keep.visible = false;
				append(`<p class="sg-ok">✓ L'enveloppe repart de l'autre côté du comptoir.</p><p class="sg-p">« Je comprends », soupire Bernard Hennart. « Mon DAF vous apportera sa lettre au conseil. »</p>${course("deonto")}${go("conseil", "Monter à la salle du conseil →")}`);
			};
		}
	}

	/* ================= G · la salle du conseil : la balance, la signature, le procureur ================= */
	function conseil(){
		enter(); stage("G · L'opinion", "conseil");
		weights.forEach(w => { w.on = false; if(w.g.parent !== board){ w.g.removeFromParent(); board.add(w.g); } w.g.scale.setScalar(1); w.g.position.copy(w.home); w.g.visible = true; }); pans.forEach(P => P.load = []); setTilt();
		sheet("conseil", "G-1", h2("Certification des comptes", "Le conseil d'administration"), `<div class="sg-quote"><small>Lettre de David Morvan, directeur financier</small>« Nous <b>corrigerons</b> le stock de fûts et la provision Distri-Nord. Nous <b>maintenons</b> l'avoir à recevoir Orge & Co et le périmètre de consolidation, qui relèvent de nos choix de gestion. »</div>
			<p class="sg-p">Pose sur la balance les anomalies qui <b>resteront dans les comptes</b>, et seulement elles. En face, le poids du seuil de signification.</p>`);
		T.showHint("✋ Pose sur la balance les anomalies non corrigées");
		W.look(null, [133, 22, 16, 133, 1, 0]);
		guide.show(new THREE.Vector3(133, 1, 4.4), "drag", { to:pans[0].hang.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, -4, 0)) });   // depuis le milieu de la rangée : aucun poids désigné
		const panPos = () => pans[0].hang.localToWorld(new THREE.Vector3(0, -4, 0));
		const wdrags = () => weights.filter(q => !q.on).map(w => ({ id:w.k, g:w.g, hit:w.hit, home:w.home, lift:3 }));
		W.setZones([{ id:"pan", pos:panPos }]);
		W.setDrags(wdrags());
		W.onDrop = (d, z) => {
			const w = weights.find(q => q.k === d.id);
			if(!w.keep){ err(); note(w.k === "stock" ? "Morvan corrige le stock : une fois corrigée, l'anomalie ne pèse plus dans les comptes." : "La provision sera passée : elle ne reste pas dans les comptes."); W.goHome(d); return; }
			if(w.on) return;
			w.on = true; pans[0].load.push(w); play("clic");
			// le poids rejoint le plateau et bascule avec lui
			w.g.removeFromParent(); pans[0].hang.add(w.g); w.g.position.set((pans[0].load.length - 1.5)*1.3, -3.95, 0); w.g.scale.setScalar(.8);
			W.setDrags(wdrags()); setTilt(); if(navigator.vibrate) try { navigator.vibrate(20); } catch(e){}
			if(pans[0].load.length === 2) signStep();
		};
		function signStep(){
			W.setDrags([]); W.setZones([]); guide.hide(); play("chime");
			const left = pans[0].load.reduce((s, q) => s + q.v, 0);
			append(`<p class="sg-p" style="margin-top:6px">La balance penche lourdement : <b>${kE(left)}</b> d'anomalies non corrigées, contre un seuil de 75 k€. Et la Flandre n'est pas une erreur isolée : sans elle, <b>tout le groupe</b> change d'image, du bénéfice à la perte.</p>
				<p class="sg-p">Ton rapport t'attend, avec ses trois formules d'opinion. <b>Signe sous celle que tu rends</b> : c'est ta responsabilité, et celle du cabinet.</p>`);
			T.showHint("✍ Signe du doigt sous ton opinion");
			const OPS = [["sans", "Certification sans réserve", "Nous certifions que les comptes consolidés sont réguliers et sincères et donnent une image fidèle…"], ["reserve", "Certification avec réserve", "Sous la réserve décrite ci-dessus, nous certifions que les comptes consolidés sont réguliers et sincères…"], ["refus", "Refus de certifier", "En raison des anomalies significatives et diffuses décrites ci-dessus, nous refusons de certifier…"]];
			const R = doc(11.4, 9.6, (x, w, h, D) => {
				x.fillStyle = "#fffefb"; x.fillRect(0, 0, w, h);
				W.T(x, "RAPPORT DU COMMISSAIRE AUX COMPTES SUR LES COMPTES CONSOLIDÉS", w/2, 54, 22, { a:"center", w:900, c:INK });
				W.T(x, "Brasseries Hennart SA · exercice clos le 31 décembre 2026", w/2, 88, 20, { a:"center", c:"#5d6470" });
				D.zones = {};
				OPS.forEach(([k, t, s], i) => {
					const y = 130 + i*235; D.zones[k] = [40, y, w - 80, 215];
					x.strokeStyle = D.state.pick === k ? PRUNE : "#d6d0c0"; x.lineWidth = D.state.pick === k ? 5 : 2; x.strokeRect(40, y, w - 80, 215);
					W.T(x, t, 64, y + 46, 30, { f:SERIF, c:INK });
					x.font = `300 21px ${SERIF}`; x.fillStyle = "#3e434c"; W.wrap(x, s, 64, y + 86, w - 140, 28);
					W.T(x, "Signature :", 64, y + 192, 18, { c:"#8a8f98", w:700 }); x.fillStyle = "#c9c2b0"; x.fillRect(170, y + 194, 380, 2);
					const ink = D.state.sig && D.state.sig[k];
					if(ink && ink.length > 1){ x.strokeStyle = "#1b3a8a"; x.lineWidth = 4; x.lineJoin = x.lineCap = "round"; x.beginPath(); ink.forEach(([a, b], j) => j ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); }
				});
				W.T(x, "Cabinet Vandewalle & Associés · Lille", w - 40, h - 24, 18, { a:"right", c:"#8a8f98", w:700 });
			}, { px:84 });
			R.state.sig = {}; R.g.position.set(146, 0, 1.6); R.g.rotation.y = -.04; W.dyn.add(R.g); popIn(R.g);
			W.look(null, [146, 16, 10, 146, 0, 1.4]);
			guide.show(R.at(R.c.width*.5, 70), "side");    // au-dessus des trois cadres : aucun n'est désigné
			let cur = null;
			W.setFree({ lift:.1,
				down(p){ const [x, y] = R.px2(p); const k = Object.keys(R.zones).find(z => { const q = R.zones[z]; return x >= q[0] && x <= q[0] + q[2] && y >= q[1] && y <= q[1] + q[3]; }); if(!k) return false; cur = k; R.state.sig[k] = [[x, y]]; return true; },
				move(p){ if(!cur) return; const [x, y] = R.px2(p); R.state.sig[cur].push([x, y]); R.redraw(); },
				up(){
					const k = cur; cur = null; if(!k) return; const s = R.state.sig[k];
					let L = 0; for(let i = 1; i < s.length; i++) L += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
					if(L < 160){ delete R.state.sig[k]; R.redraw(); note("Une vraie signature, d'un trait un peu plus long."); return; }
					if(k !== "refus"){
						err(); delete R.state.sig[k]; R.redraw();
						note(k === "sans" ? "Sans réserve, avec 1,4 M€ d'anomalies non corrigées ? Ta signature engagerait ta responsabilité devant l'acheteur." : "Une réserve suffit quand l'anomalie est grave mais limitée. Ici, la sortie de la Flandre change l'image de tout le groupe : l'anomalie est diffuse.");
						return;
					}
					R.state.pick = "refus"; R.redraw(); W.setFree(null); play("tampon"); W.shakeCam(.2); S.opinion = "refus";
					W.ink(R, "REFUS DE CERTIFIER", RED, 2.6, 4.25 - R.h/2 + 3.2, -.08, { s:.8 });
					reveal(R);
				} });
		}
		function reveal(R){
			weights.filter(w => !w.on).forEach(w => W.popOut(w.g));      // les poids corrigés quittent la table : la copie prend leur place
			T.showHint("✋ Glisse la copie de l'écriture dans la bonne pochette");
			append(`<p class="sg-ok">✓ Refus de certifier, signé.</p><p class="sg-p">Reste l'avoir de 380 000 €. Saisi par le DAF à 23 h 47, annulé deux jours plus tard, sans pièce : ce n'est pas une erreur, c'est un choix. <b>Que fais-tu de la copie de l'écriture ?</b></p>`);
			const C = doc(4.6, 3, (x, w, h) => { x.fillStyle = "#fffefa"; x.fillRect(0, 0, w, h); W.T(x, "Copie · journal OD · 31/12 23:47", 24, 50, 22, { w:800, c:INK }); W.T(x, "Avoir à recevoir Orge & Co", 24, 104, 24, { c:INK, f:SERIF }); W.T(x, "380 000,00 € · saisi par D. Morvan", 24, 146, 21, { c:"#5d6470" }); W.T(x, "Extourné le 02/01 à 8 h 05", 24, 186, 21, { w:700, c:RED }); }, { thick:.04 });
			const home = new THREE.Vector3(136.5, 0, 4.4); C.g.position.copy(home); W.dyn.add(C.g); popIn(C.g);
			const pocket = (t, col, x) => { const P = doc(5, 3.4, (q, w, h) => { q.fillStyle = col; q.fillRect(0, 0, w, h); q.fillStyle = "rgba(255,255,255,.18)"; q.fillRect(0, 0, w, 40); W.T(q, t[0], w/2, h*.5, 26, { a:"center", w:800, c:"#fff" }); W.T(q, t[1], w/2, h*.5 + 36, 19, { a:"center", c:"rgba(255,255,255,.85)" }); }, { thick:.2 }); P.g.position.set(x, 0, -5.3); W.dyn.add(P.g); return P; };
			const P1 = pocket(["Procureur de la République", "révélation des faits délictueux"], "#3a2a5a", 143), P2 = pocket(["Dossier de travail", "classer, sans suite"], "#5d6470", 149);
			W.look(null, [143, 16, 12, 143, 0, -.6]);
			guide.show(C.g, "drag", { to:new THREE.Vector3(146, 0, -5.3) });   // entre les deux pochettes
			W.setDrags([{ id:"copie", g:C.g, hit:C.hit, home, lift:1.2 }]);
			W.setZones([{ id:"proc", pos:() => P1.g.position.clone().setY(.4), obj:P1.g }, { id:"class", pos:() => P2.g.position.clone().setY(.4), obj:P2.g }]);
			W.onDrop = (d, z) => {
				if(z === "class"){ err(); W.goHome(d); note("Classer sans suite ? Présenter sciemment des comptes infidèles est un délit. Le commissaire aux comptes a l'obligation de le révéler au procureur ; s'il se tait, il devient lui-même fautif."); return; }
				S.revealed = true; W.setDrags([]); W.setZones([]); guide.hide(); play("good");
				fly(C.g, P1.g.position.clone().setY(.3), { s:.6, dur:420, done:() => { C.g.visible = false; } });
				later(700, finale);
			};
		}
	}

	/* ================= le bilan ================= */
	function finale(){
		enter(); stage("Rapport signé", "fin");
		const e = S.errors, mention = e <= 3 ? "Très bien" : e <= 7 ? "Bien" : e <= 11 ? "Assez bien" : "De justesse";
		ev("win", mention); play("win");
		sheet("fin", "G-2", h2("Master Comptabilité, Contrôle, Audit · rapport", "Ta signature tient"), `
			<span class="sg-done" style="color:${RED}">REFUS DE CERTIFIER</span>
			<p class="sg-p">Mission accomplie, mention <b>${mention}</b>. L'acheteur ne signera pas sur 12,6 M€ ; le fondateur devra vendre au juste prix, ou redresser le groupe. Le procureur est informé, la banque aussi, par la procédure d'alerte.</p>
			<table class="sg-tbl"><tr><td>Anomalies relevées</td><td><b>${kE(S.anomalies)}</b></td></tr><tr><td>Résultat consolidé corrigé</td><td><b>−74,8 k€</b> (et non +1 500)</td></tr><tr><td>Prix de cession corrigé</td><td><b>5,3 M€</b> (et non 12,6)</td></tr><tr><td>Allées sondées au chai</td><td><b>${S.tested.size} / 8</b></td></tr><tr><td>Erreurs en chemin</td><td><b>${e}</b></td></tr></table>
			<p class="sg-p">Tu as fait le métier de <b>commissaire aux comptes</b> : sonder un stock, lire 4 812 écritures, circulariser, consolider un groupe, auditer un rapport de durabilité, chiffrer une cession, rester indépendant… et signer. ${S.learned.length} cours du master t'ont servi :</p>
			<ul class="sg-list">${S.learned.map(k => `<li><span>${COURSES[k][0]}</span>${COURSES[k][1]}</li>`).join("")}</ul>
			${course("alt")}
			<div class="sg-sig"><span>Revu et approuvé</span><i>H. Vandewalle</i></div>`);
		live(`${jpoCard()}${openLead ? go("lead", "📄 Recevoir la plaquette du master") : ""}
			<a class="tb-alt" href="${formation.url}" target="_blank" rel="noopener">Découvrir le Master CCA ↗</a>
			<button class="tb-alt" data-a="fav">${isFav() ? "♥ Dans mon carnet" : "♡ Ajouter à mon carnet"}</button>
			<button class="tb-alt" data-a="replay">Rejouer</button>`);
		W.look("fin");
	}

	/* ---------- actions ---------- */
	const STEPS = { chai:chaiStep, fec, courrier, cuves, perimetre, gaz, cession, conseil, fin:finale };
	T.root.addEventListener("click", e => {
		const a = e.target.closest("[data-a]"); if(!a || a.disabled) return;
		const k = a.dataset.a; play("pop");
		if(STEPS[k]) return STEPS[k]();
		if(k === "fav"){ toggleFav(); a.textContent = isFav() ? "♥ Dans mon carnet" : "♡ Ajouter à mon carnet"; return; }
		if(k === "lead"){ T.close(); return openLead(); }
		if(k === "replay"){ Object.assign(S, { errors:0, anomalies:0, learned:[], chaiDone:false }); meter("err", 0); meter("an", 0); return chaiStep(); }
	});
	// sauter à une étape (relecture) : les anomalies des étapes d'avant sont au dossier
	function jump(k){
		const before = { fec:[64.8], courrier:[64.8, 380], cuves:[64.8, 380, 90], gaz:[64.8, 380, 90, 1040], cession:[64.8, 380, 90, 1040], conseil:[64.8, 380, 90, 1040] }[k] || [];
		S.anomalies = before.reduce((s, v) => s + v, 0); meter("an", S.anomalies); S.chaiDone = true;
		STEPS[k]();
	}
	chaiStep();          // ouverture à chaud : le chai, sans écran de règles
	ev("start");
	ev("missions", [["A · L'inventaire au chai", () => jump("chai")], ["B · Le FEC", () => jump("fec")], ["C · Le courrier des clients", () => jump("courrier")], ["D · Les cuves du groupe", () => jump("cuves")], ["E · Le compteur de gaz", () => jump("gaz")], ["F · L'acheteur", () => jump("cession")], ["G · Le conseil", () => jump("conseil")]]);
	if(window.campus) window.campus.game = { S, W, T, card, jump, ...STEPS, valves, pallets, weights, MOL,
		at:o => W.scr(o.getWorldPosition ? o.getWorldPosition(new THREE.Vector3()) : o) };
}
