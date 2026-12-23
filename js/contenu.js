/* Contenus modifiés par l'équipe dans WordPress (menu Campus 3D → Contenus, extension tools/wordpress/campus-fges).
   js/data.js et js/details.js restent le contenu de départ. WordPress n'envoie que ce qui a été changé, et ce module
   le pose par-dessus, avant que la page se construise.
   Si WordPress ne répond pas : la dernière version reçue sur cet appareil, sinon le contenu de départ. Le campus
   s'ouvre donc toujours.
   Tout ce qui arrive est revérifié ici (longueur, adresses, pas de balises) : les pages l'écrivent en HTML. */
import { FORMATIONS, GAMES, GAME_INFO, PLACES, LIFE, DAYS, RENDEZ_VOUS, ACCUEIL, MASQUEES, LEAD_ENDPOINT, reglerCatalogue } from "./data.js?v=ed4f4a85f4";
import { DETAILS } from "./details.js?v=ed4f4a85f4";

const DELAI = 2500, CLE = "campusfges:contenu";
const QS = new URLSearchParams(location.search);
const LOCAL = ["localhost", "127.0.0.1"].includes(location.hostname);
const APERCU = QS.get("apercu");
const SOURCE = (LOCAL && QS.get("contenu")) || LEAD_ENDPOINT.replace(/\/lead$/, "/contenu");      // ?contenu=fichier.json : essais sur ce poste seulement

const texte = (v, n = 600) => typeof v !== "string" ? undefined
	: v.replace(/</g, "‹").replace(/>/g, "›").replace(/"([^"]*)"/g, "« $1 »").replace(/"/g, "”").replace(/\s+/g, " ").trim().slice(0, n);
const lien = v => { try { const u = new URL(v); return /^https?:$/.test(u.protocol) ? u.href.replace(/["'<>]/g, encodeURIComponent) : undefined; } catch(e){ return undefined; } };
const parmi = (v, l) => l.includes(v) ? v : undefined;
const pose = (o, champs) => { for(const [k, v] of Object.entries(champs)) if(v !== undefined) o[k] = v; };
const table = v => v && typeof v === "object" ? Object.entries(v).filter(([k, x]) => /^[a-z0-9_-]{1,40}$/i.test(k) && x && typeof x === "object") : [];
const connu = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

/** Pose les contenus de WordPress par-dessus ceux du code. Les tableaux et objets de data.js sont modifiés sur place. */
export function appliquer(c){
	if(!c || typeof c !== "object") c = {};      // sans WordPress, il reste les formations masquées dans data.js

	if(c.accueil){
		pose(ACCUEIL, { titre:texte(c.accueil.titre, 80) || undefined, texte:texte(c.accueil.texte, 260) || undefined });
		ACCUEIL.change = true;
		if(Array.isArray(c.accueil.anecdotes)){
			const a = c.accueil.anecdotes.map(t => texte(t, 260)).filter(Boolean);
			if(a.length) window.campusAnecdotes = a;      // lues par l'écran de chargement (index.html)
		}
	}
	if(typeof c.catalogue === "string") reglerCatalogue(lien(c.catalogue));
	if(Array.isArray(c.rdv)){
		const l = c.rdv.map(r => ({ date:/^\d{4}-\d{2}-\d{2}$/.test(r && r.date) ? r.date : "", label:texte(r && r.label, 80), hours:texte(r && r.hours, 60) || "", url:lien(r && r.url) }))
			.filter(r => r.date && r.label && r.url).sort((a, b) => a.date < b.date ? -1 : 1);
		RENDEZ_VOUS.splice(0, RENDEZ_VOUS.length, ...l);
	}

	const caches = new Set(MASQUEES);
	for(const [id, o] of table(c.formations)){
		let f = FORMATIONS.find(x => x.id === id);
		const champs = { name:texte(o.name, 140) || undefined, school:parmi(o.school, ["FGES", "ISEA", "EDN"]), level:parmi(o.level, ["prep", "L", "LP", "M", "DU"]),
			place:parmi(o.place, ["falise", "wenov", "ha"]), seats:Number.isFinite(+o.seats) && o.seats !== undefined ? Math.max(0, Math.min(9999, Math.round(+o.seats))) : undefined,
			rhythm:texte(o.rhythm, 90), pitch:texte(o.pitch, 260), url:lien(o.url) };
		if(!f){
			if(!o.neuf || !champs.name || !champs.school || !champs.level || !champs.place || !champs.url) continue;
			f = { id, seats:0, rhythm:"", pitch:"" };
			const n = FORMATIONS.map(x => x.level).lastIndexOf(champs.level);
			FORMATIONS.splice(n < 0 ? FORMATIONS.length : n + 1, 0, f);
		}
		pose(f, champs);
		if(o.off) caches.add(id); else if(connu(o, "off")) caches.delete(id);
		const d = DETAILS[id] = DETAILS[id] || {};
		if(Array.isArray(o.p)){ const p = o.p.map(l => [texte(l && l[0], 80), texte(l && l[1], 700)]).filter(l => l[0] && l[1]); if(p.length) d.p = p; else delete d.p; }
		pose(d, { j:texte(o.j, 700), a:texte(o.a, 700), k:texte(o.k, 300) });
	}
	if(caches.size < FORMATIONS.length) for(let i = FORMATIONS.length - 1; i >= 0; i--) if(caches.has(FORMATIONS[i].id)) FORMATIONS.splice(i, 1);

	for(const [id, o] of table(c.lieux)){
		const p = connu(PLACES, id) ? PLACES[id] : connu(LIFE, id) ? LIFE[id] : null;
		if(!p) continue;
		pose(p, { name:texte(o.name, 90) || undefined, kicker:texte(o.kicker, 120), text:texte(o.text, 900) || undefined });
		if(Array.isArray(o.facts)) p.facts = o.facts.map(t => texte(t, 60)).filter(Boolean);
		if(Array.isArray(o.links)) p.links = o.links.map(l => ({ label:texte(l && l.label, 80), url:lien(l && l.url) })).filter(l => l.label && l.url);
	}

	for(const [k, o] of table(c.jeux)){
		if(!connu(GAME_INFO, k)) continue;
		pose(GAME_INFO[k], { title:texte(o.title, 70) || undefined, hook:texte(o.hook, 160) || undefined, pitch:texte(o.pitch, 700) || undefined, dur:texte(o.dur, 60) || undefined, img:o.img ? lien(o.img) : undefined });
		if(o.off) retirerJeu(k);
	}
	// une formation masquée emporte son mini-jeu et sa journée type
	const la = id => FORMATIONS.some(f => f.id === id);
	for(const k of Object.keys(GAME_INFO)) if(!la(GAME_INFO[k].fid)) retirerJeu(k);

	for(const [k, o] of table(c.journees)){
		if(!connu(DAYS, k)) continue;
		const d = DAYS[k];
		pose(d, { who:texte(o.who, 40) || undefined, level:texte(o.level, 90) || undefined, pitch:texte(o.pitch, 200) || undefined });
		if(Array.isArray(o.steps) && o.steps.length === d.steps.length) o.steps.forEach((s, i) => pose(d.steps[i], {
			h:s && /^\d{1,2} h \d{2}$/.test(s.h) ? s.h : undefined, t:texte(s && s.t, 400) || undefined }));
		if(o.off) delete DAYS[k];
	}
	for(const k of Object.keys(DAYS)) if(!la(DAYS[k].fid)) delete DAYS[k];
}
function retirerJeu(k){
	const fid = GAME_INFO[k].fid;
	delete GAME_INFO[k];
	if(GAMES[fid] !== k) return;
	const autre = Object.keys(GAME_INFO).find(x => GAME_INFO[x].fid === fid);      // la formation a un second jeu : il prend la place
	if(autre) GAMES[fid] = autre; else delete GAMES[fid];
}

/** Va chercher les contenus publiés (ou le brouillon, avec ?apercu=clé) et les applique. N'échoue jamais. */
export async function chargerContenu(){
	let c = null;
	try {
		const url = new URL(SOURCE, location.href);
		if(APERCU) url.searchParams.set("apercu", APERCU);
		const recu = fetch(url, APERCU ? { cache:"no-store" } : {}).then(r => r.ok ? r.json() : null).then(j => {
			if(!j || typeof j.contenu !== "object") return null;
			if(!APERCU && !QS.has("contenu")) try { localStorage.setItem(CLE, JSON.stringify(j.contenu)); } catch(e){}
			return j.contenu;
		}).catch(() => null);      // arrivé trop tard, il servira à la prochaine visite
		c = await Promise.race([recu, new Promise(r => setTimeout(() => r(null), APERCU ? 15000 : DELAI))]);
		if(APERCU) bandeau(!!c);
		else if(!c && !QS.has("contenu")) c = JSON.parse(localStorage.getItem(CLE) || "null");
	} catch(e){}
	try { appliquer(c); } catch(e){ console.warn("Contenus WordPress ignorés :", e); }
}
function bandeau(ok){
	const b = document.createElement("div");
	b.setAttribute("role", "status");
	b.style.cssText = "position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:99999;padding:7px 16px;border-radius:999px;font:700 13px Inter,Arial,sans-serif;color:#fff;box-shadow:0 4px 14px rgba(0,0,0,.25);pointer-events:none;max-width:92vw;background:" + (ok ? "#7a2443" : "#a32020");
	b.textContent = ok ? "Aperçu du brouillon : les visiteurs ne voient pas encore cette version" : "Aperçu expiré : reviens dans WordPress et clique à nouveau sur Aperçu";
	const la = () => document.body.append(b);
	document.body ? la() : addEventListener("DOMContentLoaded", la);
}
