/* Ce que l'extension WordPress lit du campus, tiré de js/data.js et js/details.js :
   - formations.json : les formations et leurs jeux (bloc, liens, plaquettes) ;
   - contenu-base.json : tous les textes modifiables, dans leur version de départ (onglet Contenus).
   Écrits par tools/wordpress/build.py. */
const LV = { prep:"Année préparatoire", L:"Licences et prépas", LP:"Licence professionnelle", M:"Masters", DU:"Diplômes d'université" };

export function formations(d){
	return { formations:d.FORMATIONS.filter(f => !d.MASQUEES.includes(f.id)).map(f => {
		const g = d.GAMES[f.id] && d.GAME_INFO[d.GAMES[f.id]];
		return { id:f.id, name:f.name, school:f.school, level:f.level, levelLabel:LV[f.level] || f.level, url:f.url,
			game: g ? { id:d.GAMES[f.id], title:g.title, icon:g.icon, dur:g.dur, pitch:g.pitch } : null };
	}) };
}
/** index : le texte de index.html, où se trouvent les anecdotes de l'écran de chargement (TIPS). */
export function base(d, details, index){
	const tips = new Function("return " + index.match(/const TIPS = (\[[\s\S]*?\n\t\]);/)[1])();
	const lieu = (id, p, zone) => ({ id, zone, icon:p.icon, name:p.name, kicker:p.kicker || "", text:p.text, facts:p.facts || [], links:p.links || [] });
	return {
		accueil:{ titre:d.ACCUEIL.titre, texte:d.ACCUEIL.texte, anecdotes:tips },
		catalogue:d.CATALOGUE_PLAQUETTES,
		rdv:d.RENDEZ_VOUS,
		formations:d.FORMATIONS.map(f => { const x = details[f.id] || {}; return { ...f, p:x.p || [], j:x.j || "", a:x.a || "", k:x.k || "", ...(d.MASQUEES.includes(f.id) ? { off:1 } : {}) }; }),
		lieux:[...Object.entries(d.PLACES).map(([id, p]) => lieu(id, p, "batiment")), ...Object.entries(d.LIFE).map(([id, p]) => lieu(id, p, p.zone === "eura" ? "eura" : "vauban"))],
		jeux:Object.entries(d.GAME_INFO).map(([id, g]) => ({ id, fid:g.fid, icon:g.icon, where:g.whereLabel, title:g.title, hook:g.hook, pitch:g.pitch, dur:g.dur, img:"" })),
		journees:Object.entries(d.DAYS).map(([id, j]) => ({ id, fid:j.fid, icon:j.icon, who:j.who, level:j.level, pitch:j.pitch,
			steps:j.steps.map(s => { const p = d.PLACES[s.at] || d.LIFE[s.at]; return { lieu:p ? p.name : ({ atrium:"Atrium de Michel Falise", chapelle:"Chapelle", bibli:"BU Vauban", wenovin:"Wenov, à l'intérieur" })[s.in] || s.at || s.in, h:s.h, t:s.t }; }) }))
	};
}

// node tools/wordpress/base.mjs : { "formations": …, "base": … } sur la sortie standard
if(typeof process !== "undefined" && process.argv && process.argv[1] && process.argv[1].endsWith("base.mjs")){
	const { readFileSync } = await import("node:fs");
	const d = await import(new URL("../../js/data.js", import.meta.url).href), { DETAILS } = await import(new URL("../../js/details.js", import.meta.url).href);
	process.stdout.write(JSON.stringify({ formations:formations(d), base:base(d, DETAILS, readFileSync(new URL("../../index.html", import.meta.url), "utf8")) }));
}
