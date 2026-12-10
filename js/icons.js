/* Icônes au trait du site (dessinées pour le campus : grille de 24, trait de 2, bouts ronds), à la place des emojis.
   Les emojis changeaient de dessin d'un téléphone à l'autre et juraient avec la typographie ; ici, un seul jeu.
   - iconify(racine) : remplace dans le texte chaque emoji connu par son icône (<svg class="ic">) ;
     watchIcons() le fait aussi pour tout ce que l'interface ajoute ensuite (fiches, messages, cartes).
   - drawIcon(ctx, nom, x, y, taille, couleur) : la même icône dans un canvas (étiquettes 3D des commerces).
   Un emoji absent de la table reste tel quel. */

const P = {
	landmark:"M3 21h18 M5 18h14 M6 10v8 M10 10v8 M14 10v8 M18 10v8 M3 10h18 M12 3l9 5H3z",
	bank:"M4 21h16 M5 10h14 M12 3l8 5H4z M7 13v5 M12 13v5 M17 13v5",
	gamepad:"M6.5 6h11a4 4 0 0 1 4 3.6l.6 5.4a2.6 2.6 0 0 1-4.6 2l-1.8-2H8.3l-1.8 2A2.6 2.6 0 0 1 1.9 15l.6-5.4A4 4 0 0 1 6.5 6z M6 11h4 M8 9v4 M15 10.5h.01 M17.5 12.5h.01",
	cap:"M22 10L12 5 2 10l10 5z M6 12v5c3 2 9 2 12 0v-5 M22 10v6",
	notebook:"M5 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5z M9 3v18 M12.5 8h3 M12.5 12h3",
	compass:"M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z M15.5 8.5l-2 5-5 2 2-5z",
	metro:"M7 3h10a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z M4 11h16 M8.5 14.5h.01 M15.5 14.5h.01 M8 18l-2 3 M16 18l2 3",
	music:"M9 18V5l12-2v13 M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0z M21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
	mute:"M11 5L6 9H2v6h4l5 4z M23 9l-6 6 M17 9l6 6",
	walk:"M15 4a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 0 1 3.2 0z M9 21l3-7 3 3 1 4 M12 14l1.2-6 M8 11.5l5.2-3.5 2.8 3.2h3",
	home:"M3 11l9-7 9 7 M5 9.5V20h14V9.5 M10 20v-6h4v6",
	search:"M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0z M21 21l-5-5",
	film:"M3 5h18v14H3z M7 5v14 M17 5v14 M3 9.5h4 M3 14.5h4 M17 9.5h4 M17 14.5h4",
	medal:"M7.5 3l4.5 6.5L16.5 3 M18 15a6 6 0 1 1-12 0 6 6 0 0 1 12 0z M12 12.5v5",
	share:"M12 3v12 M7 8l5-5 5 5 M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6",
	mail:"M3 6h18v12H3z M3 7l9 6 9-6",
	heart:"M12 20s-7.5-4.6-9.2-9.3A4.9 4.9 0 0 1 12 7.5a4.9 4.9 0 0 1 9.2 3.2C19.5 15.4 12 20 12 20z",
	check:"M5 12.5l4.5 4.5L19 7",
	x:"M6 6l12 12 M18 6L6 18",
	arrow:"M7 17L17 7 M9 7h8v8",
	pin:"M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z M14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z",
	moon:"M20 14.5A8.5 8.5 0 1 1 9.5 4a6.8 6.8 0 0 0 10.5 10.5z",
	sun:"M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z M12 2v2 M12 20v2 M4.9 4.9l1.4 1.4 M17.7 17.7l1.4 1.4 M2 12h2 M20 12h2 M4.9 19.1l1.4-1.4 M17.7 6.3l1.4-1.4",
	cloud:"M7 19h10a4 4 0 0 0 .6-8A6 6 0 0 0 6.1 10 4.5 4.5 0 0 0 7 19z",
	fog:"M4 8h16 M2 12h20 M5 16h14 M8 20h8",
	umbrella:"M12 3a9 9 0 0 1 9 9H3a9 9 0 0 1 9-9z M12 12v7a2 2 0 0 1-4 0",
	bell:"M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z M10 21h4",
	pencil:"M4 20l1-4L16 5l3 3L8 19z M14 7l3 3",
	user:"M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0z M4 21a8 8 0 0 1 16 0",
	sunset:"M3 18h18 M7 18a5 5 0 0 1 10 0 M12 5v4 M5.6 10.6l1.4 1.4 M18.4 10.6L17 12 M2 14.5h2 M20 14.5h2 M9 21h6",
	file:"M14 3H6v18h12V7z M14 3v4h4 M9 12.5h6 M9 16.5h6",
	books:"M4 4h4v16H4z M10 4h4v16h-4z M16 5.2l3.4-.9 3.1 15.4-3.4.9z",
	utensils:"M5 3v7a2 2 0 0 0 4 0V3 M7 12v9 M17 21V3c-2.6 1.5-3.2 5-3.2 8H17",
	burger:"M4 11c0-4 3.6-6 8-6s8 2 8 6z M3 14.5h18 M5 18h14l-1 2.5H6z",
	coffee:"M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z M17 10h1.5a2.5 2.5 0 0 1 0 5H17 M8 3v3 M12 3v3",
	beer:"M6 8h10v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z M16 10.5h2a2 2 0 0 1 2 2v2.5a2 2 0 0 1-2 2h-2 M6 8a3 3 0 0 1 3.6-3 3 3 0 0 1 5.4.4A2.6 2.6 0 0 1 16 8 M10 12v5 M13 12v5",
	bread:"M7 20L20 7a3 3 0 0 0-4-4L3 16a3 3 0 0 0 4 4z M9 13l2 2 M12 10l2 2 M15 7l2 2",
	cart:"M3 4h2.2l2.4 11h11l2-8H6.3 M10 20a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 0 1 2.4 0z M19 20a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 0 1 2.4 0z",
	cross:"M9 3h6v6h6v6h-6v6H9v-6H3V9h6z",
	bed:"M3 19V6 M3 15h18v4 M21 15v-2.5a3 3 0 0 0-3-3h-7V15 M9 11a2 2 0 1 1-4 0 2 2 0 0 1 4 0z",
	printer:"M7 9V3h10v6 M6 18H4v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7h-2 M7 14h10v7H7z",
	church:"M12 2v4 M10 4h4 M6 21v-9l6-5 6 5v9 M10 21v-4.5a2 2 0 0 1 4 0V21 M3 21h18",
	tree:"M12 22v-6 M12 16a6 6 0 0 0 5-9.6A5 5 0 0 0 7.2 5 5 5 0 0 0 7 16z",
	bike:"M9 17a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0z M22 17a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0z M5.5 17l3.5-8h6l3.5 8 M9 9l3 8h3.5 M13.5 5.5h3",
	masks:"M3 4h9v6a4.5 4.5 0 0 1-9 0z M6 7.5h.01 M9 7.5h.01 M5.8 11.2a2 2 0 0 0 3.4 0 M14 8h7v5.5a4.5 4.5 0 0 1-8.1 2.7 M16.5 11h.01 M19 11h.01",
	leaf:"M5 19C5 10 11 5 20 5c0 9-5 15-14 15z M5 19l7-7",
	sprout:"M12 21v-9 M12 12c0-4-3-6.5-7-6.5 0 4 3 6.5 7 6.5z M12 10c0-3 2.5-5 6-5 0 3-2.5 5-6 5z",
	castle:"M4 21V8h3v3h3V8h4v3h3V8h3v13z M10 21v-4a2 2 0 0 1 4 0v4",
	snow:"M12 2v20 M3.3 7l17.4 10 M20.7 7L3.3 17 M9 4l3 2 3-2 M9 20l3-2 3 2",
	flower:"M14.5 11.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z M12 9C10 6.5 10.5 3.5 12 3c1.5.5 2 3.5 0 6z M14.4 12.6c3-.8 5.2 1 4.9 2.5-1 1.2-3.9.7-4.9-2.5z M9.6 12.6c-3-.8-5.2 1-4.9 2.5 1 1.2 3.9.7 4.9-2.5z M12 14v7",
	ball:"M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z M3 12h18 M12 3v18 M5.6 5.6c3 3 3 9.8 0 12.8 M18.4 5.6c-3 3-3 9.8 0 12.8",
	waves:"M2 7.5c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0 M2 12.5c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0 M2 17.5c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0",
	laptop:"M5 5h14v10H5z M2 19h20l-2-4H4z",
	rocket:"M12 15l-3-3c1-5 4.5-8.5 10-9-.5 5.5-4 9-9 10z M9 12l-4 .8-2 4.2 4-2 M12 15l-.8 4-4.2 2 2-4 M15 9h.01",
	bulb:"M9 18h6 M10 21h4 M12 3a6 6 0 0 0-3.5 10.9c.8.6 1.5 1.6 1.5 2.6V17h4v-.5c0-1 .7-2 1.5-2.6A6 6 0 0 0 12 3z",
	bricks:"M3 5h18v14H3z M3 9.7h18 M3 14.3h18 M12 5v4.7 M7.5 9.7v4.6 M16.5 9.7v4.6 M12 14.3V19",
	briefcase:"M3 7h18v13H3z M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2 M3 12.5h18",
	backpack:"M6 9a6 6 0 0 1 12 0v11a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1z M9.5 3.3V5 M14.5 3.3V5 M9 14h6v4H9z",
	dna:"M7 3c0 6 10 6 10 9s-10 3-10 9 M17 3c0 6-10 6-10 9s10 3 10 9 M8.5 6.5h7 M8.5 17.5h7",
	shield:"M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
	chip:"M5 5h14v14H5z M9 9h6v6H9z M9 2v3 M15 2v3 M9 19v3 M15 19v3 M2 9h3 M2 15h3 M19 9h3 M19 15h3",
	bag:"M5 8h14l-1 13H6z M9 8V6a3 3 0 0 1 6 0v2",
	phone:"M7 2h10v20H7z M11 18h2",
	handshake:"M2 11.5L6 7.5l4 2 3-2 3 1 6 3.5 M2 11.5l6 6 2-1 2 2 2-1 2 1 5-6.5 M13 7.5l-4.2 4 1.6 1.6 3.1-2.2",
	scroll:"M8 4h11v13a3 3 0 0 1-3 3H6 M6 20a3 3 0 0 1-3-3v-1h11v1a3 3 0 0 0 3 3 M8 4a2 2 0 0 0-2 2v10 M11 8h5 M11 12h5",
	bars:"M4 20h16 M7 20v-9 M12 20V5 M17 20v-7",
	up:"M3 20h18 M4 16l5-5 4 3 7-8 M15 6h5v5",
	down:"M3 20h18 M4 7l5 5 4-3 7 8 M15 17h5v-5",
	pen:"M12 19l7-7 3 3-7 7z M18 13l-1.5-7.5L3 2l3.5 13.5L14 17z M3 2l7.6 7.6 M13 11a2 2 0 1 1-4 0 2 2 0 0 1 4 0z",
	eye:"M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
	flame:"M12 22a7 7 0 0 0 7-7c0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-3 3-5 5-5 8a7 7 0 0 0 7 7z",
	factory:"M2 21V10l6 4v-4l6 4V6h4l2 15z M2 21h20 M7 17.5h1 M12 17.5h1 M17 17.5h1",
	ship:"M2 15l3 5h14l3-5-10-3z M12 12V3 M12 3l5 5h-5",
	flask:"M9 3h6 M10 3v6L4 19a1.5 1.5 0 0 0 1.3 2h13.4a1.5 1.5 0 0 0 1.3-2L14 9V3 M7 15h10",
	barn:"M3 21V10l9-6 9 6v11z M9 21v-6h6v6 M9 15l6 6 M15 15l-6 6",
	sparkle:"M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z M19 3v4 M17 5h4",
	hand:"M7 11V6.5a1.5 1.5 0 0 1 3 0V11 M10 10V4.5a1.5 1.5 0 0 1 3 0V10 M13 10V5.5a1.5 1.5 0 0 1 3 0V12 M16 11a1.5 1.5 0 0 1 3 0v3a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-2.8l-2.5-4a1.5 1.5 0 0 1 2.5-1.6L7 14",
	clock:"M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z M12 7v5l3 2",
	info:"M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z M12 11v5 M12 8h.01",
	star:"M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z",
	map:"M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z M9 4v14 M15 6v14",
	dot:"M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z"
};
const FILLED = new Set(["heart"]);          // ♥ : le cœur plein (le ♡ reste au trait)

// emoji (avec ou sans sélecteur de variante) → icône
const E = {
	"🏛":"landmark", "🏦":"bank", "🎮":"gamepad", "🎓":"cap", "📒":"notebook", "📓":"notebook", "🧭":"compass", "🚇":"metro", "🚉":"metro",
	"🎵":"music", "🎶":"music", "🔇":"mute", "🔈":"music", "🔊":"music", "🚶":"walk", "🏠":"home", "🏡":"home", "🔎":"search", "🔍":"search", "🎬":"film",
	"🏅":"medal", "🥇":"medal", "📤":"share", "✉":"mail", "📬":"mail", "📧":"mail", "📨":"mail", "♡":"heart", "♥":"heart!", "❤":"heart!", "✓":"check", "✔":"check", "✅":"check",
	"✕":"x", "✖":"x", "❌":"x", "↗":"arrow", "📍":"pin", "📌":"pin", "🌙":"moon", "☀":"sun", "🌞":"sun", "⛅":"cloud", "☁":"cloud", "🌥":"cloud", "🌫":"fog",
	"☔":"umbrella", "🌧":"umbrella", "☂":"umbrella", "🔔":"bell", "✏":"pencil", "📝":"pencil", "👤":"user", "🌇":"sunset", "🌆":"sunset", "📄":"file", "📃":"file",
	"📚":"books", "📖":"books", "🍽":"utensils", "🍴":"utensils", "🍔":"burger", "🍕":"burger", "☕":"coffee", "🍺":"beer", "🍻":"beer", "🥖":"bread", "🥐":"bread",
	"🛒":"cart", "💊":"cross", "🏨":"bed", "🛏":"bed", "🖨":"printer", "⛪":"church", "🌳":"tree", "🌲":"tree", "🚲":"bike", "🎭":"masks", "🍂":"leaf", "🍁":"leaf",
	"🌿":"leaf", "🌱":"sprout", "🏰":"castle", "❄":"snow", "🧣":"snow", "⛄":"snow", "🌸":"flower", "🌷":"flower", "🏀":"ball", "⚽":"ball", "🌊":"waves",
	"👩‍💻":"laptop", "💻":"laptop", "🚀":"rocket", "💡":"bulb", "🧱":"bricks", "💼":"briefcase", "🎒":"backpack", "🧬":"dna", "🛡":"shield", "🦾":"chip", "🤖":"chip",
	"🛍":"bag", "📱":"phone", "🤝":"handshake", "📜":"scroll", "📊":"bars", "📈":"up", "📉":"down", "🖋":"pen", "🕵":"eye", "👀":"eye", "🔥":"flame", "🏭":"factory",
	"🚢":"ship", "🧪":"flask", "🐄":"barn", "✨":"sparkle", "👋":"", "👏":"",          // salut, bravo : retirés (en icône, ils se lisaient comme un curseur)
	 "⏱":"clock", "⏰":"clock", "🕐":"clock", "ℹ":"info", "⭐":"star", "🌟":"star",
	"🗺":"map", "⌂":"home", "🎉":"sparkle", "🏆":"medal", "👉":"arrow", "➜":"arrow", "→":null
};
delete E["→"];
const KEYS = Object.keys(E).sort((a, b) => b.length - a.length);
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const RE = new RegExp("(" + KEYS.map(esc).join("|") + ")(\\uFE0F|\\uFE0E)?(\\u200D[\\u2640\\u2642]\\uFE0F?)?", "gu");

export function iconSVG(name, cls = "ic"){
	const filled = name.endsWith("!"), n = filled ? name.slice(0, -1) : name, d = P[n] || P.dot;
	return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"${filled ? ' style="fill:currentColor"' : ""}><path d="${d}"/></svg>`;
}
export const iconOf = emoji => { RE.lastIndex = 0; const m = RE.exec(emoji || ""); return m ? E[m[1]] : null; };

const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA", "INPUT", "CANVAS", "SVG", "OPTION", "TITLE"]);
function swapText(node){
	const t = node.nodeValue; RE.lastIndex = 0;
	if(!t || !RE.test(t)) return;
	const p = node.parentNode; if(!p || SKIP.has(p.nodeName.toUpperCase()) || p.closest && p.closest("[data-noicon]")) return;
	RE.lastIndex = 0;
	const tpl = document.createElement("template");
	tpl.innerHTML = t.replace(/[&<>]/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;" })[c]).replace(/\s?[\u{1F44B}\u{1F44F}][\u{1F3FB}-\u{1F3FF}]?\uFE0F?/gu, "").replace(RE, (_, e) => E[e] ? iconSVG(E[e]) : "");
	p.replaceChild(tpl.content, node);
}
export function iconify(root){
	if(!root) return;
	if(root.nodeType === 3){ swapText(root); return; }
	if(root.nodeType !== 1 || SKIP.has(root.nodeName.toUpperCase())) return;
	const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [];
	for(let n = w.nextNode(); n; n = w.nextNode()) list.push(n);
	list.forEach(swapText);
}
export function watchIcons(root = document.body){
	iconify(root);
	new MutationObserver(ms => { for(const m of ms){ if(m.type === "characterData") swapText(m.target); else m.addedNodes.forEach(iconify); } })
		.observe(root, { childList:true, subtree:true, characterData:true });
}

const P2D = {};
export function drawIcon(x, name, cx, cy, size, color, lw = 2){
	const filled = name.endsWith("!"), n = filled ? name.slice(0, -1) : name;
	const path = P2D[n] || (P2D[n] = new Path2D(P[n] || P.dot)), k = size/24;
	x.save(); x.translate(cx - size/2, cy - size/2); x.scale(k, k);
	x.lineWidth = lw; x.lineCap = "round"; x.lineJoin = "round"; x.strokeStyle = color; x.fillStyle = color;
	if(filled) x.fill(path); x.stroke(path); x.restore();
}
