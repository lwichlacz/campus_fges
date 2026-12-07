/* Rendu soigné des mini-jeux (nov. 2026) : ce qui fait passer une scène de « maquette » à « image finie ».
   - un ton neutre (Khronos PBR Neutral) : les couleurs de la charte restent justes, sans le délavage de l'ACES ;
   - une lumière d'ambiance (studio générique) : reflets doux sur le verre, le métal, le plastique ;
   - des ombres douces qui suivent la caméra : une seule carte d'ombre nette, où que l'on regarde ;
   - les modèles 3D (glTF compressés meshopt), chargés une fois et clonés, animations comprises.
   Tout est réglable par jeu, et tout se dégrade sans casser : si un modèle manque, le jeu garde sa forme simple. */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const PHONE = () => innerWidth < 760 || matchMedia("(pointer:coarse)").matches;

/* --- la qualité graphique, la même que celle du campus ---
   Le campus écrit son niveau dans <html data-qualite> (setQuality, js/main.js). Un jeu ouvert seul (?jeu=…) lit le
   réglage gardé (campusfges:quality, ou la baisse automatique campusfges:qualityAuto), sinon devine comme le campus.
   haute : tout (ombres 2048, post-traitement) ; moyenne : ombres 1024, sans post-traitement ; basse : ombres 1024,
   résolution 1, sans post-traitement. On ne retire jamais l'ombre : les jeux en ont besoin pour lire les gestes. */
export function qualiteJeu(){
	const d = document.documentElement.dataset.qualite;
	if(d === "haute" || d === "moyenne" || d === "basse") return d;
	const get = k => { try { const v = localStorage.getItem("campusfges:" + k); return v ? JSON.parse(v) : null; } catch(e){ return null; } };
	const mode = get("quality");
	if(mode === "haute" || mode === "moyenne" || mode === "basse") return mode;
	const auto = get("qualityAuto");
	if(auto && auto.until > Date.now() && ["haute", "moyenne", "basse"].includes(auto.q)) return auto.q;
	const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
	return PHONE() || cores <= 4 || mem <= 4 ? "moyenne" : "haute";
}
export const QUALITE_JEU = {
	haute:   { ratio:2,    ombre:2048, post:true },
	moyenne: { ratio:1.25, ombre:1024, post:false },
	basse:   { ratio:1,    ombre:1024, post:false }
};
/* la taille de carte d'ombre d'une lumière, selon la qualité (sans jamais dépasser ce que le jeu avait demandé) */
export function ombreSelonQualite(light, voulu = 2048){
	if(!light || !light.shadow) return;
	const s = Math.min(voulu, QUALITE_JEU[qualiteJeu()].ombre, PHONE() ? 1024 : 4096);
	if(light.shadow.mapSize.x !== s){ light.shadow.mapSize.set(s, s); if(light.shadow.map){ light.shadow.map.dispose(); light.shadow.map = null; } }
}

/* --- le rendu d'un mini-jeu : une seule fabrique, pour que les réglages ne divergent plus d'un jeu à l'autre ---
   - stencil:true : sans lui, Safari sur iPhone peut ne donner que 16 bits de profondeur, et tout ce qui est posé à
     quelques millimètres d'une surface (feuilles, affiches, étiquettes) scintille (docs/audit-qualite-3d.md) ;
   - le ton neutre (Khronos PBR Neutral) et l'espace sRGB, comme le campus et la charte ;
   - la densité de pixels plafonnée selon la qualité. */
export function rendreJeu(canvas, o = {}){
	const r = new THREE.WebGLRenderer({ canvas, antialias:true, stencil:true, alpha:!!o.alpha, preserveDrawingBuffer:!!o.preserve });
	r.outputColorSpace = THREE.SRGBColorSpace;
	r.toneMapping = THREE.NeutralToneMapping;
	r.toneMappingExposure = o.exposure ?? 1;
	r.setPixelRatio(Math.min(devicePixelRatio, o.ratio ?? QUALITE_JEU[qualiteJeu()].ratio));
	if(o.shadows !== false){ r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; }
	return r;
}

/* --- contre le scintillement (z-fighting) ---
   Ordre de rendu commun : décals (feuilles, affiches, marquages) = 1 ; étiquettes posées en plan = 2 ; sprites = 3.
   Les étiquettes flottantes du socle (label de stage3d / bureau) restent à 20, sans test de profondeur : elles passent
   devant tout, exprès. */
export const ORDRE = { decal:1, etiquette:2, sprite:3 };
/* un objet mince collé à une surface : on le décolle de delta le long de la normale de pose ("y" : posé sur une table,
   "z" : contre un mur de face, "x" : contre un mur de côté ; un signe moins pour l'autre sens, ex. "-z") */
export function eviterChevauchement(mesh, axe = "y", delta = .004){
	const neg = axe[0] === "-", k = neg ? axe.slice(1) : axe;
	mesh.position[k] += neg ? -delta : delta;
	return mesh;
}
/* une face posée exactement sur une autre (face de document, affiche, étiquette en plan) : le décalage de profondeur
   ne dépend pas de la distance, contrairement à un écart en millimètres, qui finit toujours par scintiller de loin */
export function decalSurSurface(mesh, ordre = ORDRE.decal){
	const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
	for(const m of mats){ if(!m) continue; m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -1; if(m.transparent) m.depthWrite = false; m.needsUpdate = true; }
	mesh.renderOrder = ordre;
	return mesh;
}

/* --- une boîte aux arêtes adoucies : un meuble, un bloc, une plaque construits en code ---
   Sans biseau, l'arête ne prend pas la lumière et l'objet paraît faux. Rayon par défaut 1,5 cm, borné à 18 % du plus
   petit côté (une feuille reste une feuille). Les géométries sont partagées : une seule par taille. */
const BISEAUX = new Map();
export function geoBiseau(l, h, p, r = .015){
	const rr = Math.min(r, Math.min(l, h, p)*.18);
	if(rr < .003) return new THREE.BoxGeometry(l, h, p);
	const k = [l, h, p, rr].map(v => v.toFixed(4)).join("|");
	if(!BISEAUX.has(k)) BISEAUX.set(k, new RoundedBoxGeometry(l, h, p, 2, rr));
	return BISEAUX.get(k);
}
export function boisBiseaute(l, h, p, materiau, r){
	const m = new THREE.Mesh(geoBiseau(l, h, p, r), materiau);
	m.castShadow = !materiau.transparent; m.receiveShadow = true;
	return m;
}
/* les matières de base, cohérentes d'un jeu à l'autre */
export const MATIERE = {
	bois:      { roughness:.7, metalness:0 },
	metal:     { roughness:.3, metalness:.9 },
	plastique: { roughness:.5, metalness:0 },
	verre:     { roughness:.05, metalness:0, transparent:true, opacity:.35 }
};

/* --- ombre de contact (qualité haute seulement) : un disque sombre et flou sous un objet que l'on manipule.
   Très bon marché (un plan, une texture partagée), il pose l'objet sur la table là où la carte d'ombre est trop
   grossière. Renvoie null hors qualité haute : l'appelant n'a rien à prévoir. */
let contactTex = null;
export function ombreContact(rayon = 1, opacite = .35){
	if(qualiteJeu() !== "haute") return null;
	if(!contactTex){
		const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d");
		const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(.5, "rgba(0,0,0,.45)"); g.addColorStop(1, "rgba(0,0,0,0)");
		x.fillStyle = g; x.fillRect(0, 0, 128, 128); contactTex = new THREE.CanvasTexture(c);
	}
	const m = new THREE.Mesh(new THREE.PlaneGeometry(rayon*2, rayon*2), new THREE.MeshBasicMaterial({ map:contactTex, transparent:true, opacity:opacite, depthWrite:false, toneMapped:false }));
	m.rotation.x = -Math.PI/2; m.position.y = .002; decalSurSurface(m);
	return m;
}

/* --- l'éclairage d'ensemble --- */
export function soigner(renderer, scene, o = {}){
	renderer.toneMapping = THREE.NeutralToneMapping;
	renderer.toneMappingExposure = o.exposure ?? 1;
	renderer.outputColorSpace = THREE.SRGBColorSpace;
	const pm = new THREE.PMREMGenerator(renderer);
	const room = new RoomEnvironment();
	const env = pm.fromScene(room, .04).texture;
	room.traverse(n => { if(n.isMesh){ n.geometry.dispose(); n.material.dispose(); } });
	pm.dispose();
	scene.environment = env;
	scene.environmentIntensity = o.env ?? .55;
	return env;
}

/* --- le soleil et son ombre douce, recentrée sur ce que regarde la caméra --- */
export function soleil(renderer, scene, controls, o = {}){
	const sun = new THREE.DirectionalLight(o.color || "#fff3e0", o.intensity ?? 1.6);
	const dir = new THREE.Vector3(...(o.dir || [-.45, 1, .55])).normalize();
	const R = o.radius || 22, phone = PHONE();
	if(o.shadows !== false){
		renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
		sun.castShadow = true;
		const s = Math.min(phone ? 1024 : 2048, QUALITE_JEU[qualiteJeu()].ombre); sun.shadow.mapSize.set(s, s);
		const c = sun.shadow.camera; c.left = c.bottom = -R; c.right = c.top = R; c.near = 1; c.far = R*5;
		sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 4;
	}
	scene.add(sun, sun.target);
	const at = new THREE.Vector3();
	function follow(){
		at.copy(controls.target);
		// on cale la carte d'ombre sur sa propre grille de texels : sinon l'ombre « grésille » quand la caméra bouge
		const step = 2*R/(sun.shadow.mapSize.x || 2048);
		at.x = Math.round(at.x/step)*step; at.z = Math.round(at.z/step)*step;
		sun.target.position.copy(at); sun.position.copy(at).addScaledVector(dir, R*2.2);
	}
	follow();
	return { sun, follow };
}

/* --- les modèles --- */
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();
export function modele(url){
	if(!cache.has(url)) cache.set(url, new Promise((ok, ko) => loader.load(url, ok, undefined, ko)));
	return cache.get(url);
}
/* une copie indépendante (squelette compris), qui porte et reçoit les ombres */
export function copie(gltf, o = {}){
	const root = cloneSkinned(gltf.scene);
	root.traverse(n => {
		if(!n.isMesh) return;
		n.castShadow = o.cast !== false; n.receiveShadow = o.receive !== false;
		n.frustumCulled = !n.isSkinnedMesh;      // un modèle animé déborde de sa boîte d'origine : on ne le fait pas disparaître trop tôt
	});
	return root;
}
/* un meuble du kit (modeles/mobilier.glb, Kenney CC0) : centré, posé au sol, mis à l'échelle.
   o : { w (largeur voulue) | h (hauteur voulue) | s (échelle), x, y, z, ry, parent, tint (couleur ou fonction(mat)) }
   Le kit a son origine dans un coin : on recentre, pour qu'un meuble se pose comme une boîte. */
const _b = new THREE.Box3(), _c = new THREE.Vector3(), _s = new THREE.Vector3(), lit = new WeakMap();
export function meuble(gltf, nom, o = {}){
	const src = gltf.scene.getObjectByName(nom); if(!src) return null;
	const inner = copie({ scene:src }, o), g = new THREE.Group();
	inner.position.set(0, 0, 0); inner.rotation.set(0, 0, 0); inner.scale.set(1, 1, 1); inner.updateMatrixWorld(true);
	_b.setFromObject(inner); _b.getCenter(_c); _b.getSize(_s);
	const k = o.s ?? (o.w ? o.w/_s.x : o.h ? o.h/_s.y : o.d ? o.d/_s.z : 1);
	inner.position.set(-_c.x*k, -_b.min.y*k, -_c.z*k); inner.scale.setScalar(k);
	g.add(inner); g.position.set(o.x || 0, o.y || 0, o.z || 0); g.rotation.y = o.ry || 0;
	// le kit est en matériaux « sans lumière » (plats) : on les passe en matériaux éclairés, qui prennent ombres et reflets
	recolorer(inner, m => {
		let c = lit.get(m);
		if(!c){ c = m.isMeshBasicMaterial ? new THREE.MeshStandardMaterial({ color:m.color, map:m.map, vertexColors:m.vertexColors, transparent:m.transparent, opacity:m.opacity, roughness:.72 }) : m; lit.set(m, c); }
		if(!o.tint) return c;
		if(typeof o.tint === "function") return o.tint(c) || c;
		const t = c.clone(); t.color.set(o.tint); return t;
	});
	g.userData.size = _s.clone().multiplyScalar(k);
	(o.parent || null)?.add(g);
	return g;
}
/* remplace chaque matériau par une copie (ou par ce que renvoie f) : pour recolorer un modèle sans toucher aux autres */
export function recolorer(root, f){
	const seen = new Map();
	root.traverse(n => {
		if(!n.isMesh) return;
		const swap = m => { if(!seen.has(m)) seen.set(m, f(m) || m); return seen.get(m); };
		n.material = Array.isArray(n.material) ? n.material.map(swap) : swap(n.material);
	});
	return [...new Set(seen.values())];
}

/* --- le sol : une herbe, une paille, un carrelage qui ne soient pas des aplats --- */
export function grain(renderer, base, o = {}){
	const S = o.size || 256, c = document.createElement("canvas"); c.width = c.height = S;
	const x = c.getContext("2d"); x.fillStyle = base; x.fillRect(0, 0, S, S);
	let seed = o.seed || 7; const r = () => (seed = (seed*16807) % 2147483647)/2147483647;
	const cols = o.flecks || ["rgba(0,0,0,.06)", "rgba(255,255,255,.07)"];
	for(let i = 0; i < (o.n || 2600); i++){
		x.fillStyle = cols[i % cols.length];
		const px = r()*S, py = r()*S, w = (o.w || 1.6)*(.5 + r()), h = (o.h || 5)*(.5 + r());
		x.save(); x.translate(px, py); x.rotate((r() - .5)*(o.tilt ?? .5)); x.fillRect(-w/2, -h/2, w, h); x.restore();
	}
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
	t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
	if(o.repeat) t.repeat.set(...o.repeat);
	return t;
}

/* --- le guide de geste ---
   Un point de contact (blanc cerclé de cyan) posé sur l'objet, qui mime le geste : tap (toucher), hold (maintenir),
   down / up (glisser vers le bas / le haut), vert (glisser de haut en bas), side (glisser de côté), trace (tracer une boucle),
   drag (emporter l'objet jusqu'à o.to). La flèche du jeu dit où ; le guide dit
   quoi faire. Règle de conception : on guide la MANIPULATION (prendre, poser, maintenir, glisser), jamais la DÉCISION
   (quelle pièce, quelle dose, quel logement) : la réflexion reste au joueur.
   Usage : const g = guideGeste(conteneur, camera, canevas) ; g.show(objet3D, "hold", { gy:.3, r:90 }) ; g.hide() ;
   g.update() à chaque image (ou W.onFrame(g.update)). */
const GUIDE_CSS = `.g3-g{position:absolute;left:0;top:0;z-index:4;width:0;height:0;pointer-events:none;transition:opacity .2s}
.g3-g[hidden]{display:block;opacity:0}
.g3-g i,.g3-g u{position:absolute;left:-16px;top:-16px;width:32px;height:32px;border-radius:50%;box-sizing:border-box}
.g3-g i{background:rgba(255,255,255,.95);border:3px solid #21b7cb;box-shadow:0 3px 12px rgba(15,49,104,.4)}
.g3-g u{border:3px solid #21b7cb;opacity:0}
.g3-g b{position:absolute;display:none;border-left:3px dashed rgba(255,255,255,.95);filter:drop-shadow(0 1px 2px rgba(15,49,104,.6))}
.g3-g[data-k=tap] i{animation:g3Tap 1.3s ease-in-out infinite}
.g3-g[data-k=tap] u{animation:g3Ripple 1.3s ease-out infinite}
@keyframes g3Tap{0%,60%,100%{transform:scale(1)}30%{transform:scale(.78)}}
@keyframes g3Ripple{0%,25%{transform:scale(.6);opacity:0}35%{opacity:.9}100%{transform:scale(2.4);opacity:0}}
.g3-g[data-k=hold] i{animation:g3Hold 2.2s ease-in-out infinite}
.g3-g[data-k=hold] u{animation:g3HoldRing 2.2s linear infinite}
@keyframes g3Hold{0%,100%{transform:scale(1)}12%,80%{transform:scale(.8)}}
@keyframes g3HoldRing{0%,12%{transform:scale(.9);opacity:0}15%{opacity:1}80%{transform:scale(2);opacity:1}100%{transform:scale(2);opacity:0}}
.g3-g[data-k=down] b{display:block;left:-1.5px;top:-50px;height:120px}
.g3-g[data-k=down] i{animation:g3Down 1.6s cubic-bezier(.4,0,.3,1) infinite}
@keyframes g3Down{0%{transform:translateY(-50px);opacity:0}12%{opacity:1}70%{transform:translateY(70px);opacity:1}100%{transform:translateY(70px);opacity:0}}
.g3-g[data-k=side] b{display:block;border-left:0;border-top:3px dashed rgba(255,255,255,.95);left:-50px;top:-1.5px;width:100px;height:0}
.g3-g[data-k=side] i{animation:g3Side 2s ease-in-out infinite}
@keyframes g3Side{0%,100%{transform:translateX(-50px)}50%{transform:translateX(50px)}}
.g3-g[data-k=trace] i{animation:g3Trace 2.4s linear infinite}
@keyframes g3Trace{from{transform:rotate(0) translateX(var(--r,70px)) rotate(0)}to{transform:rotate(360deg) translateX(var(--r,70px)) rotate(-360deg)}}
.g3-g[data-k=trace] b{display:block;border:3px dashed rgba(255,255,255,.9);border-radius:50%;left:calc(-1*var(--r,70px));top:calc(-1*var(--r,70px));width:calc(2*var(--r,70px));height:calc(2*var(--r,70px));box-sizing:border-box}
.g3-g[data-k=up] b{display:block;left:-1.5px;top:-70px;height:120px}
.g3-g[data-k=up] i{animation:g3Up 1.6s cubic-bezier(.4,0,.3,1) infinite}
@keyframes g3Up{0%{transform:translateY(50px);opacity:0}12%{opacity:1}70%{transform:translateY(-70px);opacity:1}100%{transform:translateY(-70px);opacity:0}}
.g3-g[data-k=vert] b{display:block;left:-1.5px;top:-50px;height:100px}
.g3-g[data-k=vert] i{animation:g3Vert 2s ease-in-out infinite}
@keyframes g3Vert{0%,100%{transform:translateY(-45px)}50%{transform:translateY(45px)}}
.g3-g[data-k=drag] i{animation:g3Drag 2s cubic-bezier(.45,0,.3,1) infinite}
.g3-g[data-k=drag] u{animation:g3Ripple 2s ease-out infinite}
@keyframes g3Drag{0%,12%{transform:translate(0,0) scale(1);opacity:0}18%{opacity:1;transform:translate(0,0) scale(.8)}75%{transform:translate(var(--dx,0),var(--dy,0)) scale(.8);opacity:1}90%,100%{transform:translate(var(--dx,0),var(--dy,0)) scale(1);opacity:0}}
@media (prefers-reduced-motion:reduce){.g3-g i,.g3-g u{animation:none!important}}`;
export function guideGeste(host, camera, canvas){
	if(!document.getElementById("g3-css")){ const st = document.createElement("style"); st.id = "g3-css"; st.textContent = GUIDE_CSS; document.head.appendChild(st); }
	const el = document.createElement("div"); el.className = "g3-g"; el.hidden = true; el.setAttribute("aria-hidden", "true");
	el.innerHTML = "<u></u><b></b><i></i>"; host.appendChild(el);
	let at = null; const v = new THREE.Vector3(), w = new THREE.Vector3();
	// l'objet peut être un Object3D ou un simple point (Vector3) ; o.to (pour "drag") : où poser l'objet
	const pos = (o, out) => o.isVector3 ? out.copy(o) : o.getWorldPosition(out);
	const px = p => [(p.x + 1)/2*canvas.clientWidth, (1 - p.y)/2*canvas.clientHeight];
	return {
		el,
		show(obj, k = "tap", o = {}){ at = obj ? { obj, dy:o.gy || 0, to:o.to || null } : null; el.hidden = !obj; el.dataset.k = k; el.style.setProperty("--r", (o.r || 70) + "px"); },
		hide(){ at = null; el.hidden = true; },
		update(){
			if(!at) return;
			pos(at.obj, v); v.y += at.dy; v.project(camera);
			if(v.z > 1){ el.style.opacity = 0; return; }
			const [x, y] = px(v);
			if(at.to){ pos(at.to, w).project(camera); const [x2, y2] = px(w); el.style.setProperty("--dx", (x2 - x) + "px"); el.style.setProperty("--dy", (y2 - y) + "px"); }
			el.style.opacity = ""; el.style.transform = `translate(${x}px,${y}px)`;
		},
		dispose(){ el.remove(); }
	};
}
