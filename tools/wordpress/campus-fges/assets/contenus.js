/* Onglet « Contenus » : l'écran où l'équipe modifie les textes du campus 3D.
   doc = tous les contenus, départ et changements réunis ; ecarts(doc) = seulement ce qui diffère du départ : c'est ce
   qui part au serveur (contenus.php), qui nettoie et vérifie tout une seconde fois. */
(() => {
	const D = window.CFGES_CONTENUS, racine = document.getElementById("cfges-contenus");
	if(!D || !racine) return;
	const B = D.base;
	let etat = D.etat, vue = "rdv", choix = {}, cherche = "", occupe = false;

	/* ---------- petits outils ---------- */
	const copie = x => JSON.parse(JSON.stringify(x));
	const pareil = (a, b) => JSON.stringify(a) === JSON.stringify(b);
	const el = (nom, attrs, ...enfants) => {
		const e = document.createElement(nom);
		for(const [k, v] of Object.entries(attrs || {})){
			if(v === undefined || v === null || v === false) continue;
			if(k.startsWith("on")) e.addEventListener(k.slice(2), v);
			else if(k === "value") e.value = v;
			else if(k === "checked" || k === "disabled") e[k] = !!v;
			else e.setAttribute(k, v === true ? "" : v);
		}
		e.append(...enfants.flat().filter(x => x !== null && x !== undefined && x !== false));
		return e;
	};
	const sansAccent = t => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
	const dire = msg => { const t = el("div", { class:"cfges-toast", role:"status" }, msg); document.body.append(t); setTimeout(() => t.remove(), 3200); };
	const urlOk = v => /^https?:\/\/[^\s"'<>]+$/i.test(v || "");

	/* ---------- départ + changements ⇄ écarts ---------- */
	const SECTIONS = { formations:["name", "school", "level", "place", "seats", "rhythm", "pitch", "url", "p", "j", "a", "k"], lieux:["name", "kicker", "text", "facts", "links"],
		jeux:["title", "hook", "pitch", "dur", "img"], journees:["who", "level", "pitch", "steps"] };
	const depart = s => B[s] || [];
	const deBase = (s, id) => depart(s).find(x => x.id === id);
	function reunir(o){
		o = o || {};
		const d = { accueil:Object.assign(copie(B.accueil), copie(o.accueil || {})), catalogue:o.catalogue || B.catalogue, rdv:copie(o.rdv || B.rdv) };
		for(const s of Object.keys(SECTIONS)){
			const mods = o[s] || {};
			d[s] = depart(s).map(x => {
				const m = copie(mods[x.id] || {});
				if(m.steps) m.steps = m.steps.length === x.steps.length ? x.steps.map((p, i) => Object.assign({}, p, m.steps[i])) : undefined;
				if(!m.steps) delete m.steps;
				return Object.assign(copie(x), m);
			});
			if(s === "formations") for(const [id, m] of Object.entries(mods)) if(m.neuf && !deBase(s, id)) d[s].push(Object.assign(nouvelle(id), copie(m)));
		}
		return d;
	}
	const nouvelle = id => ({ id, neuf:1, name:"", school:"FGES", level:"M", place:"falise", seats:0, rhythm:"", pitch:"", url:"", p:[], j:"", a:"", k:"" });
	const propre = (s, k, v) => s === "journees" && k === "steps" ? v.map(x => ({ h:x.h, t:x.t })) : v;
	function ecartsDe(s, x){
		const b = deBase(s, x.id), m = {};
		for(const k of SECTIONS[s]) if(!b || !pareil(x[k], b[k])) m[k] = propre(s, k, x[k]);
		if(!!x.off !== !!(b && b.off)) m.off = x.off ? 1 : 0;      // 0 : masquée dans le code, réaffichée ici
		if(!b) m.neuf = 1;
		return m;
	}
	function ecarts(d){
		const o = {}, a = {};
		for(const k of ["titre", "texte", "anecdotes"]) if(!pareil(d.accueil[k], B.accueil[k])) a[k] = d.accueil[k];
		if(Object.keys(a).length) o.accueil = a;
		if(d.catalogue !== B.catalogue) o.catalogue = d.catalogue;
		if(!pareil(d.rdv, B.rdv)) o.rdv = d.rdv;
		for(const s of Object.keys(SECTIONS)) for(const x of d[s]){ const m = ecartsDe(s, x); if(Object.keys(m).length) (o[s] = o[s] || {})[x.id] = m; }
		return o;
	}
	// mêmes clés dans le même ordre des deux côtés, pour comparer : on repasse par reunir + ecarts
	const forme = o => ecarts(reunir(o));

	let doc = reunir(etat.brouillon || etat.publie);
	let enregistre = forme(etat.brouillon || etat.publie), publie = forme(etat.publie);
	const NOMS = { name:"nom", school:"école", level:"niveau", place:"lieu", seats:"places", rhythm:"rythme", pitch:"présentation", url:"page officielle", p:"programme", j:"débouchés", a:"admission", k:"mots-clés", off:"visibilité",
		kicker:"sous-titre", text:"texte", facts:"chiffres clés", links:"liens", title:"titre", hook:"accroche", dur:"durée", img:"image", who:"prénom", steps:"étapes", titre:"titre", texte:"phrase d'introduction", anecdotes:"anecdotes" };
	/** Ce qui change entre deux versions, en clair. */
	function resume(avant, apres){
		const l = [], A = reunir(avant), Z = reunir(apres);
		const cles = (x, y, ks) => ks.filter(k => !pareil(x[k], y[k])).map(k => NOMS[k]);
		const acc = cles(A.accueil, Z.accueil, ["titre", "texte", "anecdotes"]);
		if(acc.length) l.push({ s:"accueil", id:"", t:"Accueil : " + acc.join(", ") });
		if(A.catalogue !== Z.catalogue) l.push({ s:"accueil", id:"", t:"Adresse du catalogue des plaquettes" });
		if(!pareil(A.rdv, Z.rdv)) l.push({ s:"rdv", id:"", t:"Rendez-vous : " + (Z.rdv.length ? Z.rdv.map(r => (r.label || "sans nom") + " " + (dateFr(r.date) || "")).join(", ") : "liste vidée") });
		for(const s of Object.keys(SECTIONS)){
			for(const z of Z[s]){
				const a = A[s].find(x => x.id === z.id), nom = z.name || z.title || (z.who && "Journée de " + z.who) || "sans nom";
				if(!a) l.push({ s, id:z.id, t:nom + " : nouvelle formation" });
				else if(!!a.off !== !!z.off) l.push({ s, id:z.id, t:nom + (z.off ? " : masqué" + (s === "jeux" ? "" : "e") : " : de nouveau visible") });
				else { const c = cles(a, z, SECTIONS[s]); if(c.length) l.push({ s, id:z.id, t:nom + " : " + c.join(", ") }); }
			}
			for(const a of A[s]) if(!Z[s].some(z => z.id === a.id)) l.push({ s, id:a.id, t:(a.name || "Formation sans nom") + " : supprimée" });
		}
		return l;
	}
	const dateFr = d => { const x = new Date(d + "T12:00:00"); return isNaN(x) ? "" : x.toLocaleDateString("fr-FR", { day:"numeric", month:"long", year:"numeric" }); };

	/* ---------- échanges avec WordPress ---------- */
	async function appel(op, plus){
		const f = new FormData();
		for(const [k, v] of Object.entries(Object.assign({ action:"cfges_contenu", nonce:D.nonce, op }, plus))) f.append(k, v);
		let j = null;
		try { j = await (await fetch(D.ajax, { method:"POST", body:f, credentials:"same-origin" })).json(); } catch(e){}
		if(j && j.success) return j.data;
		throw (j && j.data && j.data.msg ? j.data : { msg:"WordPress ne répond pas. Vérifie ta connexion et réessaie : ton travail est toujours à l'écran." });
	}
	const nonEnregistre = () => !pareil(ecarts(doc), enregistre);
	async function envoyer(op){
		if(occupe) return false;
		occupe = true; barre();
		try {
			etat = await appel(op, { rev:etat.rev, doc:JSON.stringify(ecarts(doc)) });
			doc = reunir(etat.brouillon || etat.publie);
			enregistre = forme(etat.brouillon || etat.publie); publie = forme(etat.publie);
			return true;
		} catch(e){ alerte(e.msg, e.liste); return false; }
		finally { occupe = false; dessiner(); }
	}
	async function apercu(){
		const w = window.open("", "campus-apercu");      // ouvert tout de suite : après une attente, le navigateur le bloquerait
		if(nonEnregistre() && !await envoyer("enregistrer")){ w && w.close(); return; }
		try { const r = await appel("apercu"); if(w) w.location = r.url; else alerte("Ton navigateur a bloqué l'aperçu : autorise les fenêtres pour ce site."); }
		catch(e){ w && w.close(); alerte(e.msg); }
	}
	addEventListener("beforeunload", e => { if(nonEnregistre()){ e.preventDefault(); e.returnValue = ""; } });

	/* ---------- fenêtres ---------- */
	function fenetre(titre, corps, boutons){
		const d = el("dialog", { class:"cc-dlg", "aria-labelledby":"cc-dlg-t" }, el("h2", { id:"cc-dlg-t" }, titre), corps,
			el("div", { class:"pied" }, boutons.map(([nom, fn, principal]) => el("button", { type:"button", class:"button" + (principal ? " button-primary" : ""), onclick:() => { d.close(); fn && fn(); } }, nom))));
		d.addEventListener("close", () => d.remove());
		racine.append(d); d.showModal();
	}
	const alerte = (msg, liste) => fenetre(liste ? "Pas encore publié" : "Un problème est survenu", el("div", {}, el("p", {}, msg), liste ? el("ul", {}, liste.map(x => el("li", {}, x))) : null), [["J'ai compris", null, true]]);
	function publier(){
		const l = resume(publie, ecarts(doc));
		if(!l.length) return dire("Rien à publier");
		fenetre("Publier sur le campus ?", el("div", {}, el("p", {}, "Les visiteurs verront ces changements dans la minute :"), el("ul", {}, l.map(x => el("li", {}, x.t)))),
			[["Annuler"], ["Publier", async () => { if(await envoyer("publier")) dire("Publié ✓ Les visiteurs voient la nouvelle version"); }, true]]);
	}

	/* ---------- champs de formulaire ---------- */
	let num = 0;
	const touche = () => { barre(); nav(); marques(); };
	/** o[k] suit la saisie. opt : max (longueur), aide, lignes (texte long), type, vide (peut rester vide), choix */
	function champ(nom, o, k, opt = {}){
		const id = "cc-" + ++num, n = el("span");
		const compte = () => { if(!opt.max) return; const l = String(o[k] || "").length; n.textContent = `${l} / ${opt.max}`; n.className = l >= opt.max ? "trop" : ""; };
		const juge = () => { const v = String(o[k] ?? "").trim(); e.classList.toggle("faux", opt.type === "url" ? (v ? !urlOk(v) : !opt.vide) : !opt.vide && !v); };
		const e = opt.choix ? el("select", { id }, Object.entries(opt.choix).map(([v, t]) => el("option", { value:v }, t)))
			: el(opt.lignes ? "textarea" : "input", { id, rows:opt.lignes, type:opt.lignes ? null : opt.type || "text", maxlength:opt.max, min:opt.type === "number" ? 0 : null, max:opt.type === "number" ? 9999 : null, placeholder:opt.exemple });
		e.value = o[k] ?? "";
		e.addEventListener(opt.choix ? "change" : "input", () => { o[k] = opt.type === "number" ? Math.max(0, parseInt(e.value) || 0) : e.value; compte(); juge(); touche(); opt.suite && opt.suite(); });
		compte(); juge();
		return el("div", { class:"cc-f" }, el("label", { for:id }, nom), e, opt.aide || opt.max ? el("div", { class:"cc-aide" }, el("span", {}, opt.aide || ""), n) : null);
	}
	/** Liste de lignes qu'on ajoute, déplace et retire. ligne(x, i) renvoie les champs d'une ligne. */
	function lignes(nom, l, neuf, ligne, ajout, opt = {}){
		const boite = el("div", { class:"cc-f" });
		const refaire = foyer => {
			boite.replaceChildren(el("div", { class:"cc-lab" }, nom), opt.aide ? el("p", { class:"cfges-mut" }, opt.aide) : "",
				...l.map((x, i) => {
					const c = ligne(x, i);
					const outils = el("span", {},
						opt.fixe ? null : [["↑", "Monter", i > 0, () => l.splice(i - 1, 0, l.splice(i, 1)[0])], ["↓", "Descendre", i < l.length - 1, () => l.splice(i + 1, 0, l.splice(i, 1)[0])]].map(([t, a, ok, fn]) =>
							el("button", { type:"button", class:"cc-petit", "aria-label":`${a} la ligne ${i + 1}`, disabled:!ok, onclick:() => { fn(); touche(); refaire(); } }, t)),
						el("button", { type:"button", class:"cc-petit non", "aria-label":`Retirer la ligne ${i + 1}`, onclick:() => { l.splice(i, 1); touche(); refaire(); } }, "Retirer"));
					return el("div", { class:"cc-rang" + (opt.classe ? " " + opt.classe(x) : "") }, el("div", { class:"haut" }, c[0], outils), c.slice(1));
				}),
				l.length < (opt.max || 99) ? el("button", { type:"button", class:"button", onclick:() => { l.push(neuf()); touche(); refaire(true); } }, ajout) : "");
			if(foyer) boite.querySelector(".cc-rang:last-of-type input, .cc-rang:last-of-type textarea")?.focus();
		};
		refaire();
		return boite;
	}
	const saisie = (o, k, attrs, long) => { const e = el(long ? "textarea" : "input", attrs); e.value = o[k] ?? ""; e.addEventListener("input", () => { o[k] = e.value; e.classList.toggle("faux", attrs.type === "url" && !!e.value && !urlOk(e.value)); touche(); }); if(attrs.type === "url" && o[k] && !urlOk(o[k])) e.classList.add("faux"); return e; };
	const visible = (o, oui, non) => { const c = el("input", { type:"checkbox", checked:!o.off }); c.addEventListener("change", () => { if(c.checked) delete o.off; else o.off = 1; touche(); }); return el("label", { class:"cc-coche" }, c, el("span", {}, el("b", {}, oui), el("small", {}, non))); };

	/* ---------- les écrans ---------- */
	const VUES = { rdv:"Rendez-vous", formations:"Formations", lieux:"Lieux", jeux:"Mini-jeux", journees:"Journées types", accueil:"Accueil", hist:"Historique" };
	const ECOLE = { FGES:"FGES", ISEA:"ISEA", EDN:"École du Numérique" }, NIVEAU = { prep:"Année préparatoire", L:"Licence ou prépa", LP:"Licence professionnelle", M:"Master", DU:"Formation continue (DU)" };
	const titre = (t, p, ...b) => el("div", { class:"cc-tete" }, el("div", {}, el("h2", {}, t), p ? el("p", {}, p) : null), b);

	const ecran = {
		rdv(){
			const jour = new Date().toLocaleDateString("sv-SE"), avenir = doc.rdv.some(r => r.date >= jour);
			return [titre("Rendez-vous", "Le prochain à venir s'affiche sur l'accueil du campus et à la fin des mini-jeux. Un rendez-vous passé disparaît tout seul."),
				avenir ? null : el("p", { class:"cc-info att" }, "Aucun rendez-vous à venir : le campus n'en annonce aucun en ce moment."),
				lignes("Dates", doc.rdv, () => ({ date:"", label:"journée portes ouvertes", hours:"", url:"https://www.univ-catholille.fr/construire-son-projet/journees-portes-ouvertes/" }), r => [
					saisie(r, "date", { type:"date", class:"court", style:"flex-basis:160px;width:160px", "aria-label":"Date" }),
					saisie(r, "label", { type:"text", maxlength:80, "aria-label":"Nom du rendez-vous", placeholder:"Nom, ex. journée portes ouvertes" }),
					saisie(r, "hours", { type:"text", maxlength:60, "aria-label":"Horaires", placeholder:"Horaires, ex. de 9 h 30 à 17 h (facultatif)" }),
					saisie(r, "url", { type:"url", "aria-label":"Page d'information", placeholder:"Page d'information, https://…" })],
				"Ajouter un rendez-vous", { fixe:true, max:40, classe:r => r.date && r.date < jour ? "passe" : "" })];
		},
		accueil:() => [titre("Accueil", "Ce que le visiteur lit en arrivant, avant d'entrer sur le campus."),
			champ("Titre", doc.accueil, "titre", { max:80 }), champ("Phrase d'introduction", doc.accueil, "texte", { max:260, lignes:3 }),
			lignes("Anecdotes « Le savais-tu ? »", doc.accueil.anecdotes, () => "", (t, i) => { const e = el("textarea", { rows:2, maxlength:260, "aria-label":`Anecdote ${i + 1}`, style:"flex:1" }); e.value = t; e.addEventListener("input", () => { doc.accueil.anecdotes[i] = e.value; touche(); }); return [e]; },
				"Ajouter une anecdote", { max:40, aide:"Elles défilent pendant le chargement. Pense à revoir les chiffres à chaque rentrée." }),
			champ("Catalogue de toutes les plaquettes", doc, "catalogue", { type:"url", aide:"Envoyé quand une formation n'a pas sa propre plaquette PDF." })],
		formations:x => [titre(x.name || "Nouvelle formation", null, retablir("formations", x)),
			visible(x, "Visible sur le campus", "Décoche pour la masquer : elle disparaît des listes, avec son mini-jeu. Rien n'est perdu."),
			champ("Nom", x, "name", { max:140, suite:() => { racine.querySelector(".cc-tete h2").textContent = x.name || "Nouvelle formation"; } }),
			el("div", { class:"cc-deux" }, champ("École", x, "school", { choix:ECOLE }), champ("Niveau", x, "level", { choix:NIVEAU }), champ("Lieu des cours", x, "place", { choix:{ falise:"Michel Falise", wenov:"Wenov", ha:"Hôtel Académique" } })),
			champ("Phrase d'accroche", x, "pitch", { max:260, lignes:2, aide:"Une phrase courte, visible dans les listes." }),
			champ("Nombre de places", x, "seats", { type:"number", vide:true, aide:"0 : le nombre n'est pas affiché." }),
			champ("Rythme", x, "rhythm", { max:90, vide:true, exemple:"Alternance 2 ans", aide:"Ex. « L1-L3 · 1 stage par an »." }),
			lignes("Programme", x.p, () => ["", ""], l => [saisie(l, 0, { type:"text", maxlength:80, "aria-label":"Étape", placeholder:"Étape, ex. L1" }), saisie(l, 1, { rows:3, maxlength:700, "aria-label":"Contenu", placeholder:"Ce qu'on y apprend" }, true)], "Ajouter une étape", { max:12 }),
			champ("Et après ?", x, "j", { max:700, lignes:3, vide:true, aide:"Débouchés et poursuites d'études." }),
			champ("Admission", x, "a", { max:700, lignes:2, vide:true }),
			champ("Mots-clés de recherche", x, "k", { max:300, vide:true, aide:"Invisibles : ils aident le visiteur à trouver la formation. Sépare-les par des espaces." }),
			champ("Page officielle", x, "url", { type:"url", exemple:"https://www.fges.fr/formations/…" }),
			el("p", { class:"cc-info" }, "La plaquette PDF se choisit dans l'onglet ", el("a", { href:D.plaquettes }, "Plaquettes"), x.neuf ? ", une fois la formation publiée." : "."),
			x.neuf ? el("button", { type:"button", class:"button cfges-danger", onclick:() => fenetre("Supprimer cette formation ?", el("p", {}, `« ${x.name || "Sans nom"} » a été ajoutée ici : son texte sera effacé.`), [["Annuler"], ["Supprimer", () => { doc.formations.splice(doc.formations.indexOf(x), 1); choix.formations = null; dessiner(); }, true]]) }, "Supprimer cette formation") : null],
		lieux:x => [titre(`${x.icon} ${x.name}`, "La position sur la carte et le décor 3D ne se changent pas ici.", retablir("lieux", x)),
			champ("Nom", x, "name", { max:90 }), champ("Sous-titre", x, "kicker", { max:120, vide:true, aide:"Adresse ou précision, au-dessus du nom." }), champ("Texte", x, "text", { max:900, lignes:6 }),
			lignes("Chiffres clés", x.facts, () => "", (t, i) => { const e = el("input", { type:"text", maxlength:60, "aria-label":`Chiffre clé ${i + 1}` }); e.value = t; e.addEventListener("input", () => { x.facts[i] = e.value; touche(); }); return [e]; }, "Ajouter un chiffre clé", { max:6, aide:"Deux ou trois étiquettes courtes sous le texte." }),
			lignes("Liens", x.links, () => ({ label:"", url:"" }), l => [saisie(l, "label", { type:"text", maxlength:80, "aria-label":"Texte du lien", placeholder:"Texte du lien" }), saisie(l, "url", { type:"url", "aria-label":"Adresse du lien", placeholder:"https://…" })], "Ajouter un lien", { max:8 })],
		jeux:x => [titre(`${x.icon} ${x.title}`, (doc.formations.find(f => f.id === x.fid) || {}).name, retablir("jeux", x)),
			visible(x, "Visible sur le campus", "Décoche pour le retirer, par exemple si une erreur y est signalée."),
			champ("Titre", x, "title", { max:70 }), champ("Accroche de la carte", x, "hook", { max:160, lignes:2, aide:"Une ou deux phrases courtes." }), champ("Présentation complète", x, "pitch", { max:700, lignes:5, aide:"Affichée dans la version liste et sur fges.fr." }), champ("Durée", x, "dur", { max:60, exemple:"7 min, essai en une minute" }),
			image(x),
			el("p", { class:"cc-info" }, "Les exercices et les dialogues à l'intérieur du jeu restent dans le code : ils ont été validés avec les enseignants et s'enchaînent avec la 3D. Si tu changes le titre, pense aussi au bandeau collé sur la fiche de la formation.")],
		journees:x => [titre(`Journée de ${x.who}`, x.level, retablir("journees", x)),
			visible(x, "Proposée dans la visite guidée", "Décoche pour la retirer."),
			champ("Prénom", x, "who", { max:40 }), champ("Formation suivie", x, "level", { max:90 }), champ("Présentation", x, "pitch", { max:200, lignes:2 }),
			el("div", { class:"cc-f" }, el("div", { class:"cc-lab" }, "Étapes"), el("p", { class:"cfges-mut" }, "Les lieux et leur ordre sont fixes. L'heure règle aussi la lumière sur le campus."),
				x.steps.map(s => el("div", { class:"cc-rang" }, el("div", { class:"haut" }, saisie(s, "h", { type:"text", class:"court", maxlength:8, "aria-label":`Heure, ${s.lieu}`, placeholder:"8 h 30" }), el("b", {}, s.lieu)), saisie(s, "t", { rows:3, maxlength:400, "aria-label":`Texte, ${s.lieu}` }, true))))],
		hist:() => [titre("Historique", "Chaque publication est gardée ici (les 30 dernières). Revenir à une version la remet en brouillon : tu vérifies, puis tu publies."),
			etat.hist.length ? el("table", { class:"widefat striped" }, el("tbody", {}, etat.hist.map((h, i) => el("tr", {}, el("td", {}, el("b", {}, h.le), el("br"), h.par), el("td", {}, etat.hist[i + 1] ? versHist(resume(etat.hist[i + 1].doc, h.doc)) : "Première version"),
				el("td", { style:"text-align:right" }, i === 0 ? el("span", { class:"cfges-pill ok" }, "En ligne") : el("button", { type:"button", class:"button", onclick:() => remplacer(h.doc, `Version du ${h.le} remise en brouillon`) }, "Revenir à cette version")))))) : el("p", { class:"cfges-empty" }, "Aucune publication pour l'instant."),
			el("div", { class:"cc-f", style:"margin-top:24px" }, el("div", { class:"cc-lab" }, "Sauvegarde"), el("p", { class:"cfges-mut" }, "Un fichier avec tous les changements à l'écran, à garder ou à reprendre plus tard."),
				el("button", { type:"button", class:"button", onclick:() => { const a = el("a", { href:URL.createObjectURL(new Blob([JSON.stringify({ campus3d:1, contenu:ecarts(doc) }, null, 1)], { type:"application/json" })), download:`campus-3d-contenus-${new Date().toLocaleDateString("sv-SE")}.json` }); a.click(); } }, "Télécharger une copie"), " ",
				el("button", { type:"button", class:"button", onclick:() => { const i = el("input", { type:"file", accept:".json,application/json" }); i.addEventListener("change", async () => { try { const j = JSON.parse(await i.files[0].text()); if(!j.campus3d || typeof j.contenu !== "object") throw 0; remplacer(j.contenu, "Copie chargée en brouillon"); } catch(e){ alerte("Ce fichier n'est pas une copie des contenus du campus."); } }); i.click(); } }, "Reprendre une copie")),
			el("p", {}, el("button", { type:"button", class:"button-link", onclick:async e => { e.target.textContent = "Mise à jour…"; try { await appel("base"); location.reload(); } catch(x){ alerte(x.msg); } } }, "Relire les textes de départ du campus"), " ", el("span", { class:"cfges-mut" }, "(après une mise à jour du code ; sinon, automatique en 12 h)"))]
	};
	const versHist = l => l.length > 6 ? [...l.slice(0, 5).map(r => el("div", {}, r.t)), el("details", {}, el("summary", {}, `et ${l.length - 5} autres`), l.slice(5).map(r => el("div", {}, r.t)))] : l.map(r => el("div", {}, r.t));
	function remplacer(d, msg){ const fn = () => { doc = reunir(d); choix = {}; dessiner(); dire(msg); }; if(nonEnregistre()) fenetre("Remplacer ton travail en cours ?", el("p", {}, "Tes changements non enregistrés seront perdus."), [["Annuler"], ["Remplacer", fn, true]]); else fn(); }
	function retablir(s, x){
		const b = deBase(s, x.id);
		return b ? el("button", { type:"button", class:"button cc-retablir", hidden:!Object.keys(ecartsDe(s, x)).length, onclick:() => { doc[s][doc[s].indexOf(x)] = copie(b); dessiner(); dire("Textes d'origine remis"); } }, "Remettre les textes d'origine") : null;
	}
	function image(x){
		const im = el("img", { alt:"", src:x.img || `${D.campus}img/jeu-${x.id}.jpg` });
		const change = u => { x.img = u; im.src = u || `${D.campus}img/jeu-${x.id}.jpg`; touche(); };
		return el("div", { class:"cc-f" }, el("div", { class:"cc-lab" }, "Image de la carte"), el("div", { class:"cc-img" }, im, el("div", {},
			el("button", { type:"button", class:"button", onclick:() => { const m = wp.media({ title:"Image de la carte", button:{ text:"Utiliser cette image" }, library:{ type:"image" }, multiple:false }); m.on("select", () => { const a = m.state().get("selection").first().toJSON(); change((a.sizes && (a.sizes.large || a.sizes.medium_large) || a).url); }); m.open(); } }, "Choisir une image"), " ",
			el("button", { type:"button", class:"button-link", onclick:() => change("") }, "Image d'origine"), el("p", { class:"cfges-mut" }, "Format paysage 16/9, au moins 720 × 405."))));
	}

	/* ---------- mise en page ---------- */
	const zBarre = el("div", { class:"cc-bar" }), zNav = el("nav", { class:"cc-nav", "aria-label":"Contenus" }), zListe = el("div", { class:"cc-liste" }), zCarte = el("div", { class:"cc-carte" }), zGrille = el("div", { class:"cc-grille" }, zNav, zListe, zCarte);
	function barre(){
		const n = resume(publie, ecarts(doc)).length, sale = nonEnregistre();
		zBarre.replaceChildren(el("div", { class:"cc-etat " + (n ? "att" : "ok"), "aria-live":"polite" },
			el("b", {}, occupe ? "Envoi…" : n ? `${n} changement${n > 1 ? "s" : ""} pas encore en ligne` : "Le campus est à jour"),
			el("span", {}, sale ? "Pense à enregistrer ton brouillon" : n ? `Brouillon enregistré${etat.modifPar ? ` par ${etat.modifPar}, le ${etat.modifLe}` : ""}` : etat.publieLe ? `Publié par ${etat.publiePar}, le ${etat.publieLe}` : "Textes de départ, rien n'a encore été modifié")),
			n ? el("button", { type:"button", class:"button-link cfges-danger", disabled:occupe, onclick:() => fenetre("Abandonner les changements ?", el("p", {}, "Le brouillon revient à la version en ligne."), [["Garder mon travail"], ["Abandonner", async () => { doc = reunir(etat.publie); choix = {}; if(await envoyer("enregistrer")) dire("Brouillon abandonné"); }, true]]) }, "Abandonner") : "",
			el("button", { type:"button", class:"button", disabled:occupe || !sale, onclick:async () => { if(await envoyer("enregistrer")) dire("Brouillon enregistré ✓"); } }, "Enregistrer le brouillon"),
			el("button", { type:"button", class:"button", disabled:occupe, onclick:apercu }, "Aperçu"),
			el("button", { type:"button", class:"button button-primary", disabled:occupe || !n, onclick:publier }, "Publier"));
	}
	function nav(){
		const l = resume(publie, ecarts(doc));
		zNav.replaceChildren(...Object.entries(VUES).map(([k, t]) => { const n = l.filter(x => x.s === k).length; return el("button", { type:"button", "aria-current":String(k === vue), onclick:() => { vue = k; cherche = ""; dessiner(); } }, el("span", {}, t), n ? el("span", { class:"cc-n", title:"Changements pas encore en ligne" }, n) : null); }));
	}
	const GROUPES = { formations:[["prep", "Années préparatoires"], ["L", "Licences et prépas"], ["LP", "Licence professionnelle"], ["M", "Masters"], ["DU", "Formation continue"]].map(([k, t]) => [t, x => x.level === k]),
		lieux:[["Bâtiments des formations", x => x.zone === "batiment"], ["Campus Vauban", x => x.zone === "vauban"], ["Euratechnologies", x => x.zone === "eura"]], jeux:[["", () => true]], journees:[["", () => true]] };
	const sous = { formations:x => ECOLE[x.school], lieux:x => x.kicker, jeux:x => (doc.formations.find(f => f.id === x.fid) || {}).name || "", journees:x => x.level };
	function liste(){
		const boite = el("div", { class:"cc-defile" });
		const remplir = () => {
			const q = sansAccent(cherche), changes = new Set(resume(publie, ecarts(doc)).filter(r => r.s === vue).map(r => r.id));
			boite.replaceChildren(...GROUPES[vue].flatMap(([t, ok]) => {
				const l = doc[vue].filter(x => ok(x) && sansAccent([x.name, x.title, x.who, sous[vue](x)].join(" ")).includes(q));
				return l.length ? [t ? el("h4", {}, t) : "", ...l.map(x => el("button", { type:"button", class:"cc-item" + (x.off ? " off" : ""), "data-id":x.id, "aria-current":String(x.id === choix[vue]), onclick:() => { choix[vue] = x.id; dessiner(true); } },
					el("span", {}, el("b", {}, x.name || x.title || x.who || "Sans nom"), el("small", {}, x.off ? "Masqué" + (vue === "jeux" ? "" : "e") : sous[vue](x))), changes.has(x.id) ? el("span", { class:"cc-pt", title:"Changement pas encore en ligne" }) : null))] : [];
			}));
			if(!boite.childElementCount) boite.append(el("p", { class:"cfges-empty" }, "Aucun résultat"));
		};
		const haut = zListe.scrollTop, ancien = zListe.querySelector(".cc-defile"), y = ancien ? ancien.scrollTop : 0;
		remplir(); zListe.remplir = remplir;
		zListe.replaceChildren(doc[vue].length > 8 ? el("input", { type:"search", placeholder:"Rechercher", "aria-label":"Rechercher", value:cherche, oninput:e => { cherche = e.target.value; remplir(); } }) : "", boite,
			vue === "formations" ? el("button", { type:"button", class:"button", style:"margin-top:8px", onclick:() => { const id = "f" + Date.now().toString(36); doc.formations.push(nouvelle(id)); choix.formations = id; cherche = ""; dessiner(true); zCarte.querySelector("input[type=text]")?.focus(); } }, "Ajouter une formation") : "");
		boite.scrollTop = y; zListe.scrollTop = haut;
	}
	function marques(){
		if(SECTIONS[vue]) zListe.remplir && zListe.remplir();
		const x = SECTIONS[vue] && doc[vue].find(o => o.id === choix[vue]), b = zCarte.querySelector(".cc-retablir");
		if(b && x) b.hidden = !Object.keys(ecartsDe(vue, x)).length;
	}
	function dessiner(garder){
		barre(); nav();
		const avecListe = !!SECTIONS[vue];
		zGrille.classList.toggle("seul", !avecListe); zListe.hidden = !avecListe; zListe.style.display = avecListe ? "" : "none";
		if(avecListe){ if(!doc[vue].some(x => x.id === choix[vue])) choix[vue] = doc[vue][0] && doc[vue][0].id; liste(); }
		zCarte.replaceChildren(...ecran[vue](avecListe ? doc[vue].find(x => x.id === choix[vue]) : null).filter(Boolean));
		if(garder && zCarte.getBoundingClientRect().top < 0) zCarte.scrollIntoView();
	}
	racine.replaceChildren(zBarre, zGrille);
	dessiner();
})();
