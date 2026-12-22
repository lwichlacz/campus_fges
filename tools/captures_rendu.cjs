/* Captures avant/après du rendu du campus : mêmes points de vue, mêmes heures, mêmes réglages (météo « soleil »,
   saison « automne », qualité haute), dans Chrome sans écran avec le vrai processeur graphique.

   Usage :  python3 tools/serve.py           (dans un autre terminal)
            npm i --no-save puppeteer-core
            node tools/captures_rendu.cjs <étiquette> [date]       ex. : node tools/captures_rendu.cjs apres 2026-12-08
   Écrit docs/captures/rendu/<étiquette>/<vue>-<heure>.jpg (ordinateur 1280×800) et <vue>-<heure>-390.jpg (téléphone).
   Variable CHROME : chemin de Chrome (par défaut celui de Windows).

   Heures : 9 h, 15 h, 19 h à la date donnée (8 décembre 2026 par défaut). Si le campus ne connaît pas l'heure solaire
   (version d'avant la phase 1), l'heure est traduite par l'ambiance qu'il aurait montrée : jour, jour, nuit. */
const puppeteer = require("puppeteer-core");
const fs = require("fs"), path = require("path");
const [,, label = "essai", date = "2026-12-08"] = process.argv;
const OUT = path.join(__dirname, "..", "docs", "captures", "rendu", label);
const BASE = process.env.BASE || "http://localhost:8765/";          // autre adresse : comparer avec une ancienne version servie ailleurs
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const HOURS = [9, 15, 19];
// [scène, nom, caméra x y z, cible x y z] ; null = point de départ de la scène
const VIEWS = [
	["ext", "accueil", null],
	["ext", "pieton", [10, 1.7, 40, 0, 4, -14]],
	["ext", "rasant", [-120, 20, 120, 0, 0, -14]],
	["ext", "rue", [-19, .75, -24, -31, .5, -34]],               // à hauteur d'homme, face au square le plus meublé (phase 3)
	["ext", "ciel", [60, 12, 60, -40, 22, 100]],
	["ext", "dessus", [0, 260, -13.5, 0, 0, -14]],          // à la verticale du campus : à comparer à la photo aérienne          // vers le sud-ouest, caméra relevée : le ciel et le soleil
	["eura", "eura", null]
];
(async () => {
	fs.mkdirSync(OUT, { recursive:true });
	const b = await puppeteer.launch({ executablePath:CHROME, headless:"new", args:["--ignore-gpu-blocklist", "--enable-gpu", "--use-angle=d3d11", "--hide-scrollbars", "--mute-audio"] });
	for(const [w, h, dpr, suffix] of [[1280, 800, 1, ""], [390, 844, 2, "-390"]]){
		const p = await b.newPage();
		await p.setViewport({ width:w, height:h, deviceScaleFactor:dpr, isMobile:w < 768, hasTouch:w < 768 });
		p.on("pageerror", e => console.log("ERREUR page :", e.message));
		p.on("console", m => { if(m.type() === "error") console.log("console :", m.text()); });
		await p.evaluateOnNewDocument(() => {
			for(const [k, v] of [["introSeen", true], ["onboarded", true], ["music", false], ["metroSeen", true], ["weather", "soleil"], ["season", "automne"], ["profile", "lycee"]])
				localStorage.setItem("campusfges:" + k, JSON.stringify(v));
		});
		await p.goto(BASE + "?debug", { waitUntil:"load", timeout:120000 });
		await p.waitForFunction(() => window.campus && window.campus.far.horizon, { timeout:180000 });
		await p.evaluate(() => { document.querySelector('#welcome [data-p="lycee"]').click(); });
		await new Promise(r => setTimeout(r, 3000));
		await p.addStyleTag({ content:"body > *:not(#scene){ visibility:hidden !important }" });
		const info = await p.evaluate(() => { const C = window.campus; C.setQuality("haute"); return { solaire:typeof C.heure === "function", qualite:C.quality }; });
		console.log(`${w}×${h} :`, info);
		for(const [scene, name, v] of VIEWS){
			if(w < 768 && name !== "accueil" && name !== "pieton" && name !== "rue") continue;
			for(const hr of HOURS){
				await p.evaluate(async (scene, v, hr, date) => {
					const C = window.campus, frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
					if(scene === "eura" && C.mode !== "eura"){ await C.loadInterior("eura"); C.placeIn("eura"); }
					if(scene === "ext" && C.mode !== "ext") C.placeExt("ha");
					if(C.heure) C.heure(`${date}T${String(hr).padStart(2, "0")}:00`);
					else C.set("time", hr >= 19 ? "nuit" : "jour");
					if(scene === "eura" && C.interiors.eura.setAmbiance) C.syncEura && C.syncEura();
					C.controls.autoRotate = false; C.controls.maxPolarAngle = 1.62; C.controls.minPolarAngle = 0; C.controls.minDistance = 1; C.controls.maxDistance = 400;
					if(v) C.view(...v);
					else if(scene === "ext"){ const a = innerWidth/innerHeight, d = a < 1 ? 230 : 165, n = Math.hypot(.18, .55, .82); C.view(.18/n*d, .55/n*d, -14 + .82/n*d, 0, 0, -14); }
					else { const I = C.interiors.eura; C.view(...I.home.pos.toArray(), ...I.home.target.toArray()); }
					for(let i = 0; i < 30; i++) await frame();          // fondus terminés, ombres recalculées
				}, scene, v, hr, date);
				await new Promise(r => setTimeout(r, 600));
				const file = path.join(OUT, `${name}-${hr}h${suffix}.jpg`);
				await p.screenshot({ path:file, type:"jpeg", quality:86 });
				console.log("  ", path.relative(process.cwd(), file));
			}
		}
		await p.close();
	}
	await b.close();
})();
