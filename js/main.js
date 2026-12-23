/* Campus FGES — le quartier Vauban, l'interface et les intérieurs (atrium, chapelle). */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rng, R, pick, BOX, BOXC, cached, std, mesh, box, cyl, cone, gable, mansard, windowBatch, makeStudent, makePerson, beam } from "./kit.js?v=ed4f4a85f4";
import { TIME, bakeStatic, proxyInstances, blobShadow, blobMaterial, createSky, createPost, contactShade, windSway, waterRipples, windowsGate, GLINT, CLOUDS, cloudShade, createRain, GRADE, gradeAll, bakeGroundAO, groundAO, crownGeo, glassLook, sunAt, sunVector, orthoLook, ORTHO_U } from "./render.js?v=ed4f4a85f4";
import "./contenu-campus.js?v=ed4f4a85f4";      // contenus modifiés dans WordPress : posés sur data.js et details.js avant tout le reste
import { ACCUEIL, FORMATIONS as F, GAMES, GAME_INFO, PROFILES, PLACES, LIFE, DAYS, SEASONS, NIGHT, GOLDEN, SEASON_ORDER, PLAQUETTES, CATALOGUE_PLAQUETTES, LEAD_ENDPOINT, RENDEZ_VOUS } from "./data.js?v=ed4f4a85f4";
import { MAP } from "./vauban.js?v=ed4f4a85f4";
import { buildLandmarks } from "./landmarks.js?v=ed4f4a85f4";
import { buildMonuments } from "./monuments.js?v=ed4f4a85f4";
import { buildCity, pointInPoly, polyDist, FACADE } from "./city.js?v=ed4f4a85f4";
import { CIT } from "./citadelle_osm.js?v=ed4f4a85f4";
import { createTraffic } from "./traffic.js?v=ed4f4a85f4";
import { buildCitadel, porteDauphine, handExclude, champDeMars } from "./citadelle.js?v=ed4f4a85f4";
import { buildStation } from "./station.js?v=ed4f4a85f4";
import { createRame } from "./rame.js?v=ed4f4a85f4";
import { Audio } from "./audio.js?v=ed4f4a85f4";
import { DETAILS } from "./details.js?v=ed4f4a85f4";
import { ORTHO } from "./ortho.js?v=ed4f4a85f4";
import { MOBILIER } from "./mobilier.js?v=ed4f4a85f4";
import { watchIcons } from "./icons.js?v=ed4f4a85f4";
watchIcons();          // emojis de l'interface → icônes au trait (js/icons.js)
document.querySelector(".osm")?.addEventListener("click", e => { const o = e.currentTarget; if(innerWidth <= 720 && !o.classList.contains("open")){ e.preventDefault(); o.classList.add("open"); setTimeout(() => o.classList.remove("open"), 6000); } });          // téléphone : le « i » se déplie

window.campusProgress?.(78, "Construction du quartier");          // tous les modules sont là : main.js s'exécute

// lieu → mini-jeu qui s'y trouve (badge sur l'épingle, bouton dans la fiche)
const GAME_AT = {};   // lieu → mini-jeux qui s'y trouvent (un lieu peut en accueillir plusieurs)
for(const [k, g] of Object.entries(GAME_INFO)) (GAME_AT[g.where] = GAME_AT[g.where] || []).push(k);

const store = {
	get(k,d){ try{ const v = localStorage.getItem("campusfges:"+k); return v ? JSON.parse(v) : d; }catch(e){ return d; } },
	set(k,v){ try{ localStorage.setItem("campusfges:"+k, JSON.stringify(v)); }catch(e){} }
};
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const small = Math.min(innerWidth, innerHeight) < 720;
const $ = id => document.getElementById(id);
const V = (x,y,z) => new THREE.Vector3(x,y,z);

/* =====================================================================
   Moteur
   ===================================================================== */
let renderer;
// stencil:true : sans lui, Safari sur iPhone peut ne donner que 16 bits de profondeur, et les surfaces proches
// (sols, façades, fenêtres) se disputent l'écran et scintillent ; avec lui, il alloue 24 bits.
try { renderer = new THREE.WebGLRenderer({ antialias:true, stencil:true, powerPreference:"high-performance" }); }
catch(e){
	$("loader").innerHTML = '<p style="padding:24px;text-align:center">Ton navigateur ne peut pas afficher le campus en 3D.<br><a href="liste.html">Découvre toutes nos formations en version liste</a>.</p>';
	throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;     // le quartier est immobile : la carte d'ombres n'est recalculée que si le soleil ou la vue bouge
let shadowDirty = true;
// rendu des couleurs « Neutral » (Khronos) : fidèle aux teintes choisies, sans virer à l'orange ni saturer les rouges comme ACES
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
$("scene").appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, innerWidth/innerHeight, 2, 1100);
camera.position.set(260, 160, -60);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = .07;
controls.screenSpacePanning = false;
controls.enabled = false;
controls.autoRotate = !reduceMotion;
controls.autoRotateSpeed = .3;
/* Zone du quartier dessinée à l'échelle réelle (campus + chemin jusqu'aux stations de métro) : la caméra peut s'y promener. */
const ZONE = MAP.zone ? MAP.zone.reduce((a, v, i) => (i % 2 ? a[a.length-1].push(v) : a.push([v]), a), []) : null;
const zx = ZONE ? ZONE.map(p => p[0]) : [0], zz = ZONE ? ZONE.map(p => p[1]) : [0];
const EXT_LIMITS = { minDistance:22, maxDistance:300, minPolarAngle:.3, maxPolarAngle:1.2, box:[Math.min(-260, Math.min(...zx) + 10), 230, -320, Math.max(150, Math.max(...zz) - 10)] };
let limits = EXT_LIMITS;
function applyLimits(l){ limits = l; Object.assign(controls, { minDistance:l.minDistance, maxDistance:l.maxDistance, minPolarAngle:l.minPolarAngle, maxPolarAngle:l.maxPolarAngle }); }
applyLimits(EXT_LIMITS);

const hemi = new THREE.HemisphereLight();
scene.add(hemi);
const sun = new THREE.DirectionalLight();
sun.castShadow = true;
sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left:-95, right:95, top:75, bottom:-75, near:10, far:330 });
sun.shadow.bias = -.0005;
sun.shadow.normalBias = .04;
scene.add(sun, sun.target);
scene.fog = new THREE.Fog("#f5dcb6", 170, 430);

/* ---------- fenêtres & matériaux des bâtiments faits main ---------- */
const WB = windowBatch(.55);
const win = WB.win;
const glassLit = std("#2f3c54", { roughness:.3, metalness:.15, flatShading:false, emissive:"#ffb25e", emissiveIntensity:0 });
const glassDark = std("#2f3c54", { roughness:.3, metalness:.15, flatShading:false });
glassLook(glassLit); glassLook(glassDark);          // vitres : reflet du ciel, rideaux (js/render.js)
const frameMat = std("#efe3cf");
const slateMats = [];
function mats(brick, stone="#e8d9bf"){
	const m = { brick:std(brick), stone:std(stone), slate:std("#4f5767",{roughness:.8}), dark:std("#2b2a33") };
	slateMats.push(m.slate);
	return m;
}
function dormer(g, x, y, z, ry, style, M){
	const d = new THREE.Group(); d.position.set(x,y,z); d.rotation.y = ry; g.add(d);
	if(style === "slate"){
		box(d, 1.5, 1.6, 2, M.stone, 0, 0, -.1);
		mesh(gable(2.2, 1.9, 1.1), M.slate, d, 0, 1.6, -.1, Math.PI/2);
		win(d, 0, .85, .9, .75, 1);
	} else {
		box(d, 1.6, 1.7, 2, M.brick, 0, 0, -.1);
		mesh(gable(.3, 1.9, 1.5), M.brick, d, 0, 1.7, .75, Math.PI/2);
		mesh(gable(2, 1.8, 1.3), M.slate, d, 0, 1.7, -.3, Math.PI/2);
		win(d, 0, .85, .9, .75, .9, 0, { arch: style === "brickTall" });
	}
}
function wing(parent, o){
	const g = new THREE.Group(); g.position.set(o.x, 0, o.z); g.rotation.y = o.ry || 0; parent.add(g);
	const { L, D, m:M } = o, fh = o.fh || 3.4, Fl = o.floors, H = Fl*fh;
	const faces = o.faces || "fb";
	box(g, L, H, D, M.brick, 0, 0, 0);
	box(g, L+.3, M.base ? 1.1 : .7, D+.3, M.base || M.stone, 0, 0, 0);          // soubassement (pierre bleue à l'Hôtel Académique)
	if(o.bands !== false) for(let f=1; f<Fl; f++) box(g, L+.16, .24, D+.16, M.stone, 0, f*fh-.12, 0);
	box(g, L+.5, .4, D+.5, M.stone, 0, H, 0);
	const top = H + .4;
	const ww = o.ww || 1.3, wh = o.wh || fh*.5, sp = o.sp || 3.2;
	const row = len => { const n = Math.max(1, Math.floor((len-1.6)/sp)); return Array.from({length:n}, (_,i) => (i-(n-1)/2)*sp); };
	for(let f=0; f<Fl; f++){
		const y = f*fh + fh*.48;
		if(faces.includes("f")) for(const x of row(L)) win(g, x, y, D/2, ww, wh, 0, { arch:o.arch });
		if(faces.includes("b")) for(const x of row(L)) win(g, x, y, -D/2, ww, wh, Math.PI, { arch:o.arch });
		if(faces.includes("s")) for(const z of row(D)) { win(g, L/2, y, z, ww, wh, Math.PI/2, { arch:o.arch }); win(g, -L/2, y, z, ww, wh, -Math.PI/2, { arch:o.arch }); }
	}
	const rh = o.rh || D*.55;
	if(o.roof === "gable"){
		mesh(gable(L+.6, D+1, rh), M.slate, g, 0, top, 0);
		if(o.gableEnds){ const t = gable(.5, D+.6, rh+.6); mesh(t, M.brick, g, L/2+.12, top-.1, 0); mesh(t, M.brick, g, -L/2-.12, top-.1, 0); }   // dépasse du toit (L/2+.3) : jamais dans le même plan
	} else if(o.roof === "mansard"){
		mesh(mansard(L+.4, D+.6, rh), M.slate, g, 0, top, 0);
	} else if(o.roof === "parapet"){
		mesh(gable(L-.4, D-.6, rh), M.slate, g, 0, top, 0);
		box(g, L+.5, 1, .35, M.stone, 0, top, D/2+.08); box(g, L+.5, 1, .35, M.stone, 0, top, -D/2-.08);
		box(g, .35, 1, D+.5, M.stone, L/2+.08, top, 0); box(g, .35, 1, D+.5, M.stone, -L/2-.08, top, 0);
		for(const x of row(L).map(v => v + sp/2).slice(0,-1).concat([-L/2+.2, L/2-.2])){
			for(const s of [1,-1]){ box(g, .45, 1.4, .45, M.stone, x, top, s*(D/2+.08)); cone(g, .32, 1.3, M.stone, x, top+1.4, s*(D/2+.08), 4, Math.PI/4); }
		}
		for(let f=1; f<Fl; f++) box(g, L, .75, .4, M.stone, 0, f*fh-.1, D/2+.22);
	}
	if(o.dormers){
		const n = o.dormers;
		let zf, y;
		if(o.roof === "mansard"){ const hw = (D+.6)/2; zf = hw - 1.15; y = top + rh*.8*(1.15/1.3) - .55; }
		else { const hw = (D+1)/2; zf = D/2*.55; y = top + rh*(1 - zf/hw) - .6; }
		const at = (n, span) => Array.from({ length:n }, (_, i) => n === 1 ? 0 : -span/2 + span*i/(n-1));
		for(const x of o.front || at(n, L - 5)) dormer(g, x, y, zf, 0, o.dstyle, M);
		// côté cour d'un bâtiment en carré (o.front ou o.inner : positions données), les lucarnes s'arrêtent avant les ailes en retour (sinon elles traversent leur toit)
		if(!o.oneSide) for(const x of o.inner || at(n, L - 5)) dormer(g, x, y, -zf, Math.PI, o.dstyle, M);
	}
	return g;
}

/* =====================================================================
   Sol & quartier (OpenStreetMap)
   ===================================================================== */
// le sol passe derrière toutes les couches posées dessus (eau, quais, trottoirs, pelouses…), même vues de biais
const groundMat = Object.assign(std("#a9b05c", { flatShading:false }), { polygonOffset:true, polygonOffsetFactor:6, polygonOffsetUnits:12 });
const ground = new THREE.Mesh(new THREE.CircleGeometry(900, 80).rotateX(-Math.PI/2), groundMat);
/* Dans la zone à l'échelle réelle, le sol suit la photo aérienne de l'IGN (img/sol.png) : herbe dans les jardins,
   cour pavée ailleurs (parkings, cœurs d'îlots minéraux). Au-delà, tout reste en herbe. */
const solU = { uSol:{ value:null }, uSolBox:{ value:new THREE.Vector4(0, 0, 1, 1) }, uPaved:{ value:new THREE.Color("#b3aa9b") }, uSolOn:{ value:0 } };
if(MAP.sol){
	const [x0, z0, w, h] = MAP.sol;
	solU.uSolBox.value.set(x0, z0, w, h);
	new THREE.TextureLoader().load("img/sol.png", t => { t.flipY = false; t.colorSpace = THREE.NoColorSpace; solU.uSol.value = t; solU.uSolOn.value = 1; });
	groundMat.onBeforeCompile = sh => {
		Object.assign(sh.uniforms, solU);
		sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vSolXZ;")
			.replace("#include <project_vertex>", "#include <project_vertex>\n	vSolXZ = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;");
		sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uSol; uniform vec4 uSolBox; uniform vec3 uPaved; uniform float uSolOn; varying vec2 vSolXZ;")
			.replace("#include <color_fragment>", `#include <color_fragment>
	{ vec2 st = ( vSolXZ - uSolBox.xy )/uSolBox.zw;
	  if( uSolOn > 0.5 && st.x > 0.0 && st.y > 0.0 && st.x < 1.0 && st.y < 1.0 ){
	    float veg = smoothstep( 0.25, 0.75, texture2D( uSol, st ).r );
	    // cours pavées : pavés en quinconce, chacun sa teinte ; le motif s'efface au loin
	    vec2 q = vSolXZ*6.5; q.x += step( 1.0, mod( floor( q.y ), 2.0 ) )*0.5; vec2 f = fract( q );
	    float j = smoothstep( 0.0, 0.12, f.x )*smoothstep( 1.0, 0.88, f.x )*smoothstep( 0.0, 0.12, f.y )*smoothstep( 1.0, 0.88, f.y );
	    float fade = 1.0 - smoothstep( 35.0, 90.0, length( vViewPosition ) );
	    vec3 pav = uPaved*mix( 1.0, mix( 0.84, 1.0, j )*( 0.9 + 0.13*fract( sin( dot( floor( q ), vec2( 12.9898, 78.233 ) ) )*43758.5453 ) ), fade );
	    diffuseColor.rgb = mix( pav, diffuseColor.rgb, veg ); } }`);
	};
	groundMat.customProgramCacheKey = () => "sol2";
}
ground.receiveShadow = true; scene.add(ground);
/* Repère « historique » de l'Hôtel Académique (ancienne racine en z = -6), calé sur la carte. */
const HAG = new THREE.Group();
{
	const a = MAP.ha.ang, c = Math.cos(a), s = Math.sin(a);
	const rx = MAP.ha.x + .75*s, rz = MAP.ha.z - .75*c;
	HAG.position.set(rx - 6*s, 0, rz + 6*c);
	HAG.rotation.y = -a;
	scene.add(HAG); HAG.updateMatrixWorld(true);
}
const city = buildCity(scene, MAP, { exclude:handExclude(CIT), mobilier:MOBILIER });          // chapelle, poudrière et corps de garde de la Citadelle : faits main (js/citadelle.js)
const lawnMat = city.ground.lawn, waterMat = city.ground.water;
// ombres de nuages sur le sol, les rues, les toits et les façades
for(const m of [groundMat, lawnMat, city.ground.road, city.ground.ped, city.ground.walk, ...city.roofs, ...city.flats, ...city.walls]) if(m) cloudShade(m);
/* Photo aérienne de la MEL : plus appliquée (ni toits, ni rues, ni sol). Plaquée, elle salissait le dessin (ombres d'été,
   voitures, houppiers vus d'en haut qui faisaient des halos verts au sol) ; le sol garde sa couleur dessinée, unie.
   Le mécanisme (orthoLook, js/render.js ; tools/build_ortho.py) reste disponible si on veut en tirer des couleurs. */
const ortho = { zone:null, coeur:null, k:0 };
function orthoTex(name, box, then){
	new THREE.TextureLoader().load(`img/ortho/${name}.webp`, t => {
		t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
		then(t);
	}, undefined, () => console.warn("photo aérienne indisponible :", name));
	return box;
}
function updateOrtho(){
	ortho.started = true;
	const rank = QUALITY[quality].rank;
	ortho.want = rank >= 1 ? (season.snowy ? .2 : 1) : 0;
}
function stepOrtho(dt){          // fondu d'apparition (et de disparition en qualité basse)
	const want = ortho.zoneOk ? ortho.want : 0, wantC = ortho.coeurOk && QUALITY[quality].rank >= 2 ? 1 : 0;
	const v = ORTHO_U.uOK, c = ORTHO_U.uOCK;
	if(v.value !== want) v.value = want > v.value ? Math.min(want, v.value + dt*.8) : Math.max(want, v.value - dt*.8);
	if(c.value !== wantC) c.value = wantC > c.value ? Math.min(1, c.value + dt*.8) : Math.max(0, c.value - dt*.8);
}
const rain = createRain(scene);
const traffic = createTraffic(scene, MAP);          // voitures et cyclistes (js/traffic.js)
// rues mouillées : chaussée et trottoirs plus sombres et brillants sous la pluie
const wetBase = [city.ground.road, city.ground.ped].map(m => ({ m, c:m.color.clone(), r:m.roughness }));
function setWet(on){
	try { if(poolWet !== on){ poolWet = on; placePools(); } } catch(e){}          // flaques de lumière (déclarées plus bas : ignoré pendant le démarrage)
	for(const { m, c, r } of wetBase){ m.color.copy(c).multiplyScalar(on ? .7 : 1); m.roughness = on ? .26 : r; m.metalness = on ? .15 : 0; }
	ORTHO_U.uOWet.value = on ? .74 : 1;          // la photo aussi fonce sous la pluie
	const w = city.ground.walk; w.color.multiplyScalar(on ? .74 : 1); w.roughness = on ? .32 : .92; w.metalness = on ? .1 : 0;
	if(on) solU.uPaved.value.multiplyScalar(.74);
}
const woodMat = std("#9b6b45"), benchLeg = std("#3a3540");
function flat(parent, w, d, mat, x, z, y=.03, ry=0){
	const m = new THREE.Mesh(BOX, mat); m.scale.set(w, .04, d); m.position.set(x, y-.02, z); m.rotation.y = ry; m.receiveShadow = true; parent.add(m); return m;
}
function bench(parent, x, z, ry){
	const g = new THREE.Group(); g.position.set(x,0,z); g.rotation.y = ry; parent.add(g);
	box(g, 2.2, .14, .7, woodMat, 0, .55, 0);
	box(g, 2.2, .55, .12, woodMat, 0, .75, -.32);
	for(const s of [-1,1]) box(g, .12, .55, .6, benchLeg, s*.95, 0, 0);
}

/* =====================================================================
   Hôtel Académique (+ chapelle) posé sur son emprise réelle
   ===================================================================== */
const pickables = [];
function register(root, id){ root.traverse(o => { if(o.isMesh){ o.userData.place = id; if(!pickables.includes(o)) pickables.push(o); } }); }
const ball = () => cached("ball", () => new THREE.SphereGeometry(.2, 8, 6));
let cedarMat, courtFlowers, courtLawn, flags = [], clockHands;
const snowRoofs = [];          // toits plats faits main (BU, Rizomm) : blancs sous la neige
function flagTexture(kind){
	const c = document.createElement("canvas"); c.width = 96; c.height = 64;
	const x = c.getContext("2d");
	if(kind === "fr"){ x.fillStyle="#1f3f8f"; x.fillRect(0,0,32,64); x.fillStyle="#f4f1ea"; x.fillRect(32,0,32,64); x.fillStyle="#d1343b"; x.fillRect(64,0,32,64); }
	else if(kind === "eu"){ x.fillStyle="#1f3f9a"; x.fillRect(0,0,96,64); x.fillStyle="#f6cf3a"; for(let i=0;i<12;i++){ const a=i/12*Math.PI*2; x.beginPath(); x.arc(48+Math.cos(a)*19, 32+Math.sin(a)*19, 2.6, 0, 7); x.fill(); } }
	else { x.fillStyle="#1f5fbf"; x.fillRect(0,0,96,32); x.fillStyle="#f6cf3a"; x.fillRect(0,32,96,32); }   // Ukraine, en signe de soutien
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function signTexture(lines){
	const c = document.createElement("canvas"); c.width = 512; c.height = 220;
	const x = c.getContext("2d");
	x.fillStyle = "#6b4a35"; x.fillRect(0,0,512,220);
	x.fillStyle = "#f6ead6"; x.fillRect(12,12,488,196);
	x.fillStyle = "#0b7a8e"; x.textAlign = "center";
	x.font = "bold 54px Times New Roman,serif"; x.fillText(lines[0], 256, 96);
	x.fillStyle = "#4f5c69"; x.font = "28px Times New Roman,serif"; x.fillText(lines[1], 256, 150);
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function buildHA(){
	const cs = MAP.ha.chapelSide;
	const root = new THREE.Group(); root.position.set(0,0,-6); HAG.add(root);
	const M = mats("#a9533c"); PLACES.ha.mats = M;
	M.base = std("#56606b");          // de bas en haut : pierre bleue, brique, pierre blanche, ardoise (Louis Dutouquet, 1879-1881)
	wing(root, { x:0, z:-9, L:46, D:11, floors:3, roof:"gable", rh:6.5, dormers:8, front:[-12.2, -9.3, 9.3, 12.2], dstyle:"slate", m:M, faces:"fbs", sp:3.3 });
	for(const x of [-16,-5.3,10.5,16]) box(root, 1, 3.2, 1.3, M.brick, x, 12.5, -12.4);
	// pinacles de pierre aux angles de la grande aile
	for(const x of [-23.2, 23.2]) for(const z of [-3.6, -14.4]){ box(root, .7, 1.6, .7, M.stone, x, 10.6, z); cone(root, .5, 2.4, M.stone, x, 12.2, z, 4, Math.PI/4); }
	// l'observatoire astronomique (1888-1889) posé sur le toit, sa coupole de zinc
	const obs = new THREE.Group(); obs.position.set(-cs*8, 15.2, -9); root.add(obs);
	cyl(obs, 1.7, 1.7, 2.2, M.stone, 0, 0, 0, 12);
	const dome = new THREE.Mesh(new THREE.SphereGeometry(1.85, 14, 8, 0, Math.PI*2, 0, Math.PI/2), std("#9aa5b1", { metalness:.4, roughness:.45 }));
	dome.position.y = 2.2; obs.add(dome);
	box(obs, .5, 1.6, 3.5, M.dark, 0, 2.3, 0);          // la fente de la coupole

	const P = new THREE.Group(); P.position.set(0,0,-2.5); root.add(P);
	const ph = 13.6, pd = 7, pl = 14;
	box(P, pl, ph, pd, M.brick, 0, 0, 0);
	box(P, pl+.3, 1.1, pd+.3, M.base, 0, 0, 0);
	box(P, 7, ph - 1.1, .3, M.stone, 0, 1.1, pd/2);          // au-dessus du soubassement : pas deux faces au même endroit
	for(let f=1; f<4; f++) box(P, pl+.16, .24, pd+.16, M.stone, 0, f*3.4-.12, 0);
	box(P, pl+.5, .4, pd+.5, M.stone, 0, ph, 0);
	box(P, 6.6, .35, 1.2, M.stone, 0, 6.5, pd/2+.5);
	box(P, 6.6, .8, .2, M.stone, 0, 6.85, pd/2+1);
	const fz = pd/2 + .3;
	for(let f=1; f<4; f++){
		for(const x of [-1.6,0,1.6]) win(P, x, f*3.4+1.35, fz, .95, 1.4, 0, { arch:true });
		for(const x of [-5.3,5.3]) win(P, x, f*3.4+1.6, pd/2, 1.3, 1.7);
	}
	for(const x of [-2.3,0,2.3]) win(P, x, 1.2, fz, 1.6, 2, 0, { arch:true, door:true });
	for(const x of [-5.3,5.3]) win(P, x, 2.05, pd/2, 1.3, 1.5, 0, { arch:true });          // au-dessus du soubassement (1,1 m)
	mesh(gable(pl+.4, pd+1, 5.5), M.slate, P, 0, ph+.4, 0);
	const G = new THREE.Group(); G.position.set(0, ph+.4, pd/2-.1); P.add(G);
	mesh(gable(1.2, 7.6, 8), M.stone, G, 0, 0, 0, Math.PI/2);
	mesh(gable(.3, 6.2, 6.5), M.brick, G, 0, .3, .55, Math.PI/2);
	mesh(gable(6, 7.2, 7.4), M.slate, G, 0, 0, -3, Math.PI/2);
	for(const x of [-1.3,0,1.3]) win(G, x, 1.2, .75, .75, 1.2, 0, { arch:true });
	const clock = new THREE.Group(); clock.position.set(0, 4, .75); G.add(clock);
	const face = new THREE.Mesh(cached("clock", () => new THREE.CylinderGeometry(1.05,1.05,.2,28).rotateX(Math.PI/2)), std("#f6efe2", { flatShading:false }));
	face.castShadow = true; clock.add(face);
	const handM = std("#2b2a33"), hourHand = new THREE.Group(), minHand = new THREE.Group();
	hourHand.position.z = minHand.position.z = .14;
	clock.add(hourHand, minHand);
	const hh = new THREE.Mesh(BOX, handM); hh.scale.set(.12,.55,.04); hourHand.add(hh);
	const mh = new THREE.Mesh(BOX, handM); mh.scale.set(.08,.85,.04); minHand.add(mh);
	clockHands = { hourHand, minHand };
	hourHand.userData.dynamic = minHand.userData.dynamic = true;
	box(G, .16, 1.6, .16, M.dark, 0, 7.6, 0);
	box(G, .8, .16, .16, M.dark, 0, 8.6, 0);
	for(const s of [-1,1]){
		const x = s*3.75, z = pd/2 + .45;
		cyl(P, .95, .25, 1.4, M.stone, x, 3, z);
		cyl(P, .95, .95, 13.4, M.stone, x, 4.4, z);
		cyl(P, 1.1, 1.1, .35, M.stone, x, 17.8, z);
		cone(P, 1.2, 4.6, M.slate, x, 18.15, z);
		mesh(ball(), M.dark, P, x, 22.9, z);
	}
	P.traverse(o => { o.userData.chime = true; });

	// la chapelle (aile à galeries et pinacles) et l'aile aux pignons de brique
	// chapelle Saint-Joseph (1911-1924) : croix latine, deux rangs de baies superposées, grand toit d'ardoise au-dessus du parapet
	// nef haute et étroite vue du ciel : grand toit d'ardoise à forte pente (comme sur les vues de drone)
	const chapel = wing(root, { x:cs*19, z:5, ry:-cs*Math.PI/2, L:22, D:10, floors:2, fh:5, roof:"parapet", rh:8.4, m:M, faces:"fbs", arch:true, ww:1.7, wh:2.3, sp:3.6, bands:false });
	const tr = wing(chapel, { x:1.5, z:0, ry:Math.PI/2, L:15, D:6.5, floors:2, fh:5, roof:"gable", rh:5.4, m:M, faces:"fb", arch:true, ww:1.6, wh:2.3, sp:3.4, bands:false });
	for(const s of [-1, 1]){ cone(tr, .45, 2.6, M.stone, 0, 10.4 + 5.4*.0, s*7.55, 4, Math.PI/4); }
	cyl(root, .5, .7, 2.2, M.stone, cs*14.6, 10.4, 15.6);
	// l'aile en retour face à la chapelle : toits de zinc gris clair et lucarnes de pierre, comme vus du ciel
	const zinc = std("#9aa5b1", { metalness:.35, roughness:.5 }); zincMats.push(zinc);          // blanchit sous la neige comme les autres zincs
	wing(root, { x:-cs*19, z:5, ry:cs*Math.PI/2, L:22, D:10, floors:3, roof:"gable", rh:5.6, dormers:5, dstyle:"slate", m:{ ...M, slate:zinc }, faces:"fbs", gableEnds:true });
	// (pas de tour d'angle : la BD TOPO ne relève aucun volume à plus de 4,8 m au-dessus des gouttières)
	register(root, "ha");
	register(chapel, "chapelle");
	LIFE.chapelle.anchor = chapel;

	// cour d'honneur, comme sur les photos : esplanade pavée de briques, pelouses bordées de buis, massifs fleuris
	// et le grand cèdre ; rien ne touche les ailes (cour : x de -13,8 à 13,8, z de -9,5 à 10,3)
	const pave = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d");
		x.fillStyle = "#7c665d"; x.fillRect(0, 0, 128, 128);
		const tones = ["#a07462", "#ad8270", "#93685a", "#b58f7c", "#9a7a6c", "#a8705c"];
		for(let r = 0; r < 16; r++) for(let k = -1; k < 8; k++){ x.fillStyle = tones[(r*5 + k*3 + (r*k & 3)) % tones.length]; x.fillRect(k*16 + (r % 2)*8 + 1, r*8 + 1, 14, 6); }
		const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
	{
		const g = new THREE.PlaneGeometry(27.6, 19.8).rotateX(-Math.PI/2), uv = g.attributes.uv;
		for(let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k)*27.6/1.6, uv.getY(k)*19.8/1.6);
		const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map:pave, roughness:.85 })); m.position.set(0, .06, .4); m.receiveShadow = true; HAG.add(m);
	}
	const wallM = std("#d9cbb2"), iron = std("#2c2a30");
	// grille en fer forgé sur muret, barreaux à pointes de lance, et portail à deux battants (ouverts vers la cour).
	// Barreaux, lisses et volutes sont peints sur des panneaux ajourés plutôt que modélisés un par un : la carte
	// graphique les moyenne avec la distance (mipmaps), donc plus de scintillement des barreaux plus fins qu'un pixel.
	const PXM = 200;                                                    // pixels par mètre dans les dessins
	const ironTex = (w, h, draw) => {
		const c = document.createElement("canvas"); c.width = Math.ceil(w*PXM); c.height = Math.ceil(h*PXM);
		const x = c.getContext("2d"); x.fillStyle = x.strokeStyle = "#2c2a30"; x.lineCap = "round";
		draw(x, v => v*PXM, v => c.height - v*PXM);                      // conversions mètres → pixels (y vers le haut)
		const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
	};
	const ironPanel = (tex, w, h) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map:tex, transparent:true, alphaTest:.04, side:THREE.DoubleSide, roughness:.6, metalness:.3 }));
	// une travée de grille : de 3,4 à 14 m de l'axe, du muret (0,82 m) aux pointes (2,2 m)
	const FX0 = 3.4, FW = 10.6, FY0 = .76, FH = 1.48;
	const fenceTex = ironTex(FW, FH, (x, X, Y) => {
		const yy = v => Y(v - FY0);
		for(const y of [1.05, 1.82]) x.fillRect(0, yy(y) - .025*PXM, FW*PXM, .05*PXM);                        // lisses
		for(let bx = 3.5; bx <= 13.9; bx += .26){
			const px = X(bx - FX0);
			x.fillRect(px - .0225*PXM, yy(2), .045*PXM, (2 - .82)*PXM);                                       // barreau
			x.beginPath(); x.moveTo(px - .05*PXM, yy(2)); x.lineTo(px, yy(2.16)); x.lineTo(px + .05*PXM, yy(2)); x.fill();   // pointe de lance
		}
		x.lineWidth = .05*PXM;
		for(let sx = 4.2; sx <= 13.6; sx += 1.3){ x.beginPath(); x.arc(X(sx - FX0), yy(1.43), .16*PXM, 0, 7); x.stroke(); }   // volutes
	});
	// un battant : du pilier (u = 0) au milieu du portail (u = 1), sommet en arc
	const GW = 2.55, GH = 2.9, top = t => 2.15 + .55*Math.sin(Math.PI/2*t);
	const leafTex = ironTex(GW, GH, (x, X, Y) => {
		for(let k = 0; k <= 12; k++){ const t = k/12, h = top(t); x.fillRect(X(t*GW) - .025*PXM, Y(h), .05*PXM, (h - .12)*PXM); x.beginPath(); x.moveTo(X(t*GW) - .05*PXM, Y(h)); x.lineTo(X(t*GW), Y(h + .16)); x.lineTo(X(t*GW) + .05*PXM, Y(h)); x.fill(); }
		for(const y of [.12, .9, 1.6]) x.fillRect(0, Y(y) - .03*PXM, GW*PXM, .06*PXM);
		x.lineWidth = .06*PXM; x.beginPath(); for(let k = 0; k <= 24; k++){ const t = k/24; k ? x.lineTo(X(t*GW), Y(top(t) - .3)) : x.moveTo(X(0), Y(top(0) - .3)); } x.stroke();
		x.lineWidth = .05*PXM; for(let k = 0; k < 4; k++){ x.beginPath(); x.arc(X(.35 + k*.6), Y(1.25), .16*PXM, 0, 7); x.stroke(); }
	});
	for(const s of [-1,1]){
		box(HAG, 11, .7, .5, wallM, s*8.5, 0, 10.3);
		box(HAG, 11.2, .12, .6, wallM, s*8.5, .7, 10.3);
		const f = ironPanel(fenceTex, FW, FH); f.position.set(s*(FX0 + FW/2), FY0 + FH/2, 10.3); f.scale.x = s; HAG.add(f);
		box(HAG, .8, 2.6, .8, wallM, s*3, 0, 10.3);
		box(HAG, .95, .18, .95, wallM, s*3, 2.6, 10.3);
		cone(HAG, .55, .7, wallM, s*3, 2.78, 10.3, 4, Math.PI/4);
		const leaf = new THREE.Group(); leaf.position.set(s*2.58, 0, 10.3); leaf.rotation.y = -s*1.15; HAG.add(leaf);
		const l = ironPanel(leafTex, GW, GH); l.position.set(-s*GW/2, GH/2, 0); l.scale.x = -s; leaf.add(l);
		mesh(cached("gateDisc", () => new THREE.CylinderGeometry(.22, .22, .05, 16).rotateX(Math.PI/2)), std("#c9a640", { metalness:.6, roughness:.35 }), leaf, -s*(GW - .25), 1.25, 0);
	}
	// gazon propre à la cour : celui de la ville se peint en pavé là où la photo aérienne voit du minéral
	courtLawn = std("#9cb257", { flatShading:false });
	const buis = std("#2f5a35"), soil = std("#5b4334"), flowers = [];
	const bloom = ["#d8344a", "#e8577a", "#f2a2b8", "#f4f0e8", "#c9243c", "#f0c24a", "#b8325a"];
	// une pelouse : gazon, bordure de buis (ouverte côté allée), massif fleuri le long de l'allée et au bout
	const lawn = (x0, x1, z0, z1, side) => {
		const cx = (x0 + x1)/2, cz = (z0 + z1)/2, w = x1 - x0, d = z1 - z0;
		flat(HAG, w, d, courtLawn, cx, cz, .1);
		const ex = side > 0 ? x0 : x1, far = side > 0 ? x1 : x0;          // ex : bord côté allée centrale
		box(HAG, .3, .32, d, buis, far, .1, cz);
		box(HAG, w, .32, .3, buis, cx, .1, z0);
		box(HAG, w, .32, .3, buis, cx, .1, z1);
		for(const [za, zb] of [[z0, cz - .9], [cz + .9, z1]]) box(HAG, .3, .32, zb - za, buis, ex, .1, (za + zb)/2);
		const beds = [[ex + side*.85, cz - .9 - (cz - .9 - z0 - .5)/2, .9, cz - .9 - z0 - .5], [ex + side*.85, cz + .9 + (z1 - .5 - cz - .9)/2, .9, z1 - .5 - cz - .9], [cx, z1 - .8, w - 1.2, .9]];
		for(const [bx, bz, bw, bd] of beds){
			box(HAG, bw, .14, bd, soil, bx, .1, bz);
			for(let k = 0; k < bw*bd*9; k++) flowers.push([bx + (R(0, 1) - .5)*(bw - .2), bz + (R(0, 1) - .5)*(bd - .2), bloom[Math.floor(R(0, bloom.length))]]);
		}
	};
	lawn(-12.6, -3.3, -1.2, 8.4, -1);
	lawn(3.3, 12.6, -3, 8.4, 1);
	{
		const fm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.13, 0), std("#ffffff"), flowers.length), d = new THREE.Object3D(), c = new THREE.Color();
		flowers.forEach(([x, z, col], k) => { d.position.set(x, .3 + R(0, .1), z); d.scale.setScalar(R(.7, 1.2)); d.updateMatrix(); fm.setMatrixAt(k, d.matrix); fm.setColorAt(k, c.set(col)); });
		HAG.add(fm); courtFlowers = fm;
	}
	// bornes noires de l'esplanade
	for(const x of [-2.7, 2.7]) for(const z of [5.2, 9.2]){ cyl(HAG, .09, .1, .85, iron, x, 0, z, 8); mesh(ball(), iron, HAG, x, .88, z).scale.setScalar(.6); }
	// le cèdre du Liban : tronc apparent, grandes nappes horizontales étagées, un peu de travers
	cyl(HAG, .35, .55, 5.2, std("#5e4433"), -7.6, 0, 3.4, 7);
	cedarMat = std("#3e5a3c");
	[[4.1, 3.2, .2, .1], [3.6, 4.6, -.3, .3], [3.1, 6, .3, -.2], [2.4, 7.3, -.1, .1], [1.5, 8.4, .1, 0]].forEach(([r, y, ox, oz]) => {
		const c = mesh(cached(`cd${r}`, () => new THREE.CylinderGeometry(r*.55, r, 1.3, 10)), cedarMat, HAG, -7.6 + ox, y, 3.4 + oz, R(0, 3));
		c.scale.set(1, 1, .85);
	});
	[["fr",-cs*3.6],["eu",-cs*6.4],["ua",-cs*9.2]].forEach(([k, x]) => {
		cyl(HAG, .07, .09, 11, std("#e8e4dc"), x, 0, -2.4);
		const geo = new THREE.PlaneGeometry(2.2, 1.45, 10, 1).translate(1.1, 0, 0);
		const f = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map:flagTexture(k), side:THREE.DoubleSide, roughness:.9 }));
		f.position.set(x+.05, 10.1, -2.4); f.userData.dynamic = true; HAG.add(f);
		flags.push({ mesh:f, base:geo.attributes.position.array.slice(), ph:R(0,6) });
	});
	for(const [x,z,r] of [[-7.5,9.3,Math.PI],[7.5,9.3,Math.PI],[-11.5,-4.2,0],[11.5,-4.2,0]]) bench(HAG, x, z, r);
	// pancarte et station de vélos sur le trottoir du boulevard
	const sg = new THREE.Group(); sg.position.set(-cs*10, 0, 11.3); HAG.add(sg);
	for(const s of [-1,1]) box(sg, .2, 2.4, .2, woodMat, s*1.8, 0, 0);
	const board = new THREE.Mesh(BOXC, [woodMat, woodMat, woodMat, woodMat, new THREE.MeshStandardMaterial({ map:signTexture(["Campus Vauban","FGES · ISEA · Université Catholique"]), roughness:.85 }), woodMat]);
	board.scale.set(3.9, 1.7, .16); board.position.y = 1.7; board.castShadow = true; sg.add(board);
	mesh(gable(4.2, .6, .4), std("#4f5767"), sg, 0, 2.55, 0);
	const red = std("#c8463f"), grey = std("#4a4a52"), tyre = std("#222024");
	const wheel = cached("wheel", () => new THREE.TorusGeometry(.33, .05, 6, 14));
	for(let i=0;i<6;i++){
		const b = new THREE.Group(); b.position.set(cs*(5 + i*1.1), 0, 11.6); b.rotation.y = Math.PI/2 + R(-.05,.05); HAG.add(b);
		for(const s of [-1,1]) mesh(wheel, tyre, b, s*.55, .38, 0, 0);
		const f1 = new THREE.Mesh(BOXC, i % 3 ? red : grey); f1.scale.set(1.1,.07,.07); f1.position.set(0,.62,0); f1.rotation.z = -.15; b.add(f1);
		box(b, .07, .45, .07, i % 3 ? red : grey, -.2, .4, 0);
		box(b, .3, .06, .14, tyre, -.22, .86, 0);
		box(b, .06, .06, .5, grey, .45, .92, 0);
	}
}

/* =====================================================================
   Bâtiment Michel Falise : quatre ailes autour de l'atrium vitré
   ===================================================================== */
let faliseGlass, atriumRoof, atriumGlow;
function buildFalise(){
	const Fm = MAP.falise;
	const root = new THREE.Group(); root.position.set(Fm.x, 0, Fm.z); root.rotation.y = -Fm.ang; scene.add(root);
	const M = mats("#c45a3b", "#ead9c2"); PLACES.falise.mats = M;
	// côtés mitoyens (Rizomm, maisons de la rue) : 40 cm de retrait pour que le débord du toit ne morde pas sur les voisins
	const L = Fm.L, D = Fm.D - .8, wd = 6.4, H = 3*3.4;
	// 18,5 m à la gouttière (BD TOPO) : cinq niveaux sous le comble à lucarnes
	const common = { floors:5, fh:3*3.4/5, roof:"mansard", rh:4, m:M, arch:true, ww:1.15, wh:1.25, sp:2.9, bands:false, dstyle:"brickTall" };
	const inner = [-(L/2 - wd - 1.3), L/2 - wd - 1.3];
	wing(root, { ...common, x:0, z:D/2 - wd/2, L, D:wd, faces:"fb", dormers:5, inner });
	wing(root, { ...common, x:0, z:-(D/2 - wd/2), ry:Math.PI, L, D:wd, faces:"fb", dormers:5, inner });
	wing(root, { ...common, rh:3.85, x:L/2 - wd/2, z:0, ry:Math.PI/2, L:D - 2*wd, D:wd, faces:"fb", dormers:1 });
	wing(root, { ...common, rh:3.85, x:-(L/2 - wd/2), z:0, ry:-Math.PI/2, L:D - 2*wd, D:wd, faces:"fb", dormers:1 });
	// l'atrium et sa verrière, visibles depuis le ciel
	const iL = L - 2*wd, iD = D - 2*wd;
	box(root, iL, .1, iD, std("#9e9a95", { flatShading:false }), 0, 0, 0);
	atriumGlow = std("#fff2d8", { emissive:"#ffd391", emissiveIntensity:0, flatShading:false });
	for(const x of [-iL/4, iL/4]) for(const z of [-1.4, 1.4]) box(root, 1.6, .8, .8, std("#d6b384"), x, .1, z);
	for(let k=0;k<2;k++) box(root, iL*.35, .12, .25, atriumGlow, -iL*.22 + k*iL*.44, 8.4, 0);
	atriumRoof = new THREE.MeshStandardMaterial({ color:"#dcecf2", transparent:true, opacity:.32, roughness:.1, metalness:.2, emissive:"#ffd08a", emissiveIntensity:0, side:THREE.DoubleSide, depthWrite:false });
	const gl = mesh(gable(iL + .4, iD + .4, 2.6), atriumRoof, root, 0, H + .45, 0, 0, false); gl.renderOrder = 3;
	const steel = std("#8f979e", { metalness:.35, roughness:.5 });
	for(let x = -iL/2; x <= iL/2 + .01; x += iL/5){
		beam(root, V(x, H+.45, -iD/2), V(x, H+3.05, 0), .12, .16, steel);
		beam(root, V(x, H+3.05, 0), V(x, H+.45, iD/2), .12, .16, steel);
	}
	beam(root, V(-iL/2, H+3.05, 0), V(iL/2, H+3.05, 0), .18, .2, steel);
	// rotonde et couronne de verre, sur la façade qui donne sur le jardin
	const [face, off] = Fm.rotunda || ["+z", 0];
	const Pv = new THREE.Group(); root.add(Pv); Pv.scale.setScalar(.78);
	if(face === "+x"){ Pv.position.set(L/2 - .6, 0, off); Pv.rotation.y = Math.PI/2; }
	else if(face === "-x"){ Pv.position.set(-L/2 + .6, 0, off); Pv.rotation.y = -Math.PI/2; }
	else if(face === "-z"){ Pv.position.set(off, 0, -D/2 + .6); Pv.rotation.y = Math.PI; }
	else Pv.position.set(off, 0, D/2 - .6);
	const r = 6.2, h = 10.6/.78;
	cyl(Pv, r, r, h, M.brick, 0, 0, 0, 8).rotation.y = Math.PI/8;
	const ap = r*Math.cos(Math.PI/8);
	for(let k=-2; k<=2; k++){ const a = Math.PI/8 + k*Math.PI/4; if(Math.cos(a) < .05) continue; box(Pv, .9, h-.25, 1.3, M.brick, Math.sin(a)*r, 0, Math.cos(a)*r, a); }
	for(const a of [-Math.PI/4, 0, Math.PI/4]){
		const x = Math.sin(a)*ap, z = Math.cos(a)*ap, big = a === 0;
		win(Pv, x, big ? 1.5 : 1.35, z, big ? 2.4 : 1.7, big ? 2.6 : 2.3, a, { arch:true, door:true });
		win(Pv, x, 7.6, z, big ? 2.3 : 1.8, 3.6, a, { arch:true });
	}
	faliseGlass = std("#cfe2e8", { transparent:true, opacity:.6, roughness:.15, metalness:.2, emissive:"#ffc77a", emissiveIntensity:0 });
	const crown = cyl(Pv, 6.5, 6.5, 3, faliseGlass, 0, h, 0, 8); crown.rotation.y = Math.PI/8; crown.castShadow = false;
	const white = std("#f3f1ec");
	cyl(Pv, 6.9, 6.9, .5, white, 0, h-.2, 0, 8).rotation.y = Math.PI/8;
	cyl(Pv, 6.9, 6.9, .35, white, 0, h+3, 0, 8).rotation.y = Math.PI/8;
	for(let k=0;k<8;k++){ const a = Math.PI/8 + k*Math.PI/4; box(Pv, .18, 3, .18, white, Math.sin(a)*6.55, h, Math.cos(a)*6.55); }
	register(root, "falise");
	PLACES.falise.root = root;

	// le jardin entre l'Hôtel Académique et Michel Falise (l'espace libre de l'îlot)
	scene.updateMatrixWorld(true);
	const facePt = Pv.localToWorld(V(0, 0, 0));
	const back = HAG.localToWorld(V(0, 0, -20.5)).z;           // façade arrière de l'Hôtel Académique
	const g0 = facePt.z + 4.2, g1 = back - .6, gz = (g0 + g1)/2, gd = g1 - g0, gx = facePt.x;
	flat(scene, 30, gd, lawnMat, gx - 3, gz, .06);
	const gravel = std("#dec59c", { flatShading:false });
	flat(scene, 2.6, gd, gravel, gx, gz, .1);
	flat(scene, 26, 2.2, gravel, gx - 3, gz, .1);
	for(const [x,z] of [[-9, -3.2],[7, -3.4],[-11, 3.2],[8.5, 3.2]]) picnic(scene, gx + x, gz + z);
	for(const x of [-4.5, 4.5]) bench(scene, gx + x, g1 - 1.2, Math.PI);
	const planter = std("#b9ad9a");
	for(const x of [-3.6, 3.6]) box(scene, 2.6, .6, .9, planter, gx + x, 0, g0 + .8);
	for(const [x,z] of [[-15, -4],[13, -4.5],[-15, 4],[-4, 4.6],[12, 4.4]]) gardenTrees.push({ x:gx + x, z:gz + z, k:"d", s:R(.8,1.05) });
	for(const [x,z] of [[-3, -1],[3, 2]]) for(let k=0;k<2;k++){ const s = makeStudent(scene), a = k ? Math.PI : 0; s.g.position.set(gx + x + Math.sin(a)*.75, 0, gz + z + Math.cos(a)*.75); s.g.rotation.y = a + Math.PI; gardenChat.push(s); }
}
const gardenTrees = [], gardenChat = [], extraCrowd = [];
let declutterN = 0;
let citWood = null;          // la forêt de la Citadelle, voir woodGroups
const clearings = [], forestTrees = [];          // forestTrees : bois de la Citadelle, dessinés comme le lointain (sans tronc ni ombre)          // [x, z, rayon] : aucun arbre (abords des portes de la Citadelle)
function picnic(parent, x, z){
	const g = new THREE.Group(); g.position.set(x,0,z); parent.add(g);
	box(g, 2.8, .14, 1.2, woodMat, 0, .85, 0);
	for(const s of [-1,1]) box(g, 2.8, .12, .4, woodMat, 0, .5, s*1);
	for(const s of [-1,1]) box(g, .14, .85, 1.1, woodMat, s*1.1, 0, 0);
}

/* =====================================================================
   Euratechnologies : Wenov et le Blan-Lafont
   ===================================================================== */
let wenovGlass;
const pineMats = [];
function buildWenov(){
	const bp = MAP.blan.pts, n = bp.length/2;
	let cx = 0, cz = 0; for(let i=0;i<bp.length;i+=2){ cx += bp[i]; cz += bp[i+1]; } cx /= n; cz /= n;
	// le Blan-Lafont : grande filature de brique
	const brick = std("#a9533c"), M = mats("#a9533c");
	const pts = []; for(let i=0;i<bp.length;i+=2) pts.push(new THREE.Vector2(bp[i], -bp[i+1]));
	const shape = new THREE.Shape(pts);
	const blan = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth:9, bevelEnabled:false }).rotateX(-Math.PI/2), brick);
	blan.castShadow = blan.receiveShadow = true; scene.add(blan);
	const ang = MAP.blan.ang;
	const sheds = new THREE.Group(); sheds.position.set(cx, 9, cz); sheds.rotation.y = -ang; scene.add(sheds);
	for(let k=-3;k<=3;k++) mesh(extrudeShed(), std("#cfe2e8", { transparent:true, opacity:.8 }), sheds, 0, 0, k*3.2, 0);
	const chim = cyl(scene, 1.1, 1.5, 22, brick, cx + Math.cos(ang)*14, 0, cz + Math.sin(ang)*14, 10);
	// Wenov ne se voit plus depuis Vauban : on le rejoint uniquement en métro (ligne 2, station Cormontaigne)
	wenovGlass = std("#ffffff", { emissive:"#ffd08a", emissiveIntensity:0 });
	buildMetroVauban();
	LIFE.euratech = { x:cx, z:cz };
}
/* Station Cormontaigne (ligne 2), rue de Turenne : la porte d'entrée vers Wenov */
/* Les stations de la ligne 2 côté Vauban (Cormontaigne, Port de Lille) : bouches réelles, îlot de bâtiments réels
   autour (js/vauban.js), et une station souterraine pour les cinématiques d'arrivée. */
const vStations = {};
function buildMetroVauban(){
	const metal = std("#2f3a4a", { metalness:.4, roughness:.4 }), dark = std("#3c3a40"), pave = std("#c9c0b2", { flatShading:false });
	const tex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"); x.fillStyle = "#d6213a"; x.fillRect(0,0,64,64); x.fillStyle = "#fff"; x.font = "bold 48px Arial"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("M", 32, 35); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
	const signM = new THREE.MeshStandardMaterial({ map:tex, emissive:"#ffffff", emissiveMap:tex, emissiveIntensity:.25 });
	for(const st of MAP.stations || []){
		const exits = st.exits.length ? st.exits : [[st.x, st.z]];
		const grp = new THREE.Group(); scene.add(grp);
		const cx = exits.reduce((a, e) => a + e[0], 0)/exits.length, cz = exits.reduce((a, e) => a + e[1], 0)/exits.length;
		exits.forEach(([x, z], i) => {
			// trémie d'escalier, garde-corps, et le totem « M » sur la première bouche
			const a = Math.atan2(-z, -x);
			const e = new THREE.Group(); e.position.set(x, 0, z); e.rotation.y = -a; grp.add(e);
			flat(e, 4, 6.4, pave, 0, 0, .11);
			box(e, 1.6, .2, 3.4, dark, 0, 0, 0);
			for(const sx of [-.95, .95]) box(e, .1, .9, 3.4, metal, sx, .2, 0);
			{ cyl(e, .1, .1, 4.6, metal, 1.4, 0, -2, 6); const sg = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, .16), signM); sg.position.set(1.4, 4.9, -2); e.add(sg); }
		});
		register(grp, st.id);
		const d = Math.hypot(cx, cz + 4) || 1, ux = -cx/d, uz = -(cz + 4)/d;
		Object.assign(LIFE[st.id], { pin:[cx, 8, cz], target:[cx, 1, cz], cam:[cx - ux*38 + uz*10, 30, cz - uz*38 - ux*10] });
		vStations[st.id] = buildStation(scene, { exit:exits[0], face:[0, -4], name:st.name });
	}
	const c = LIFE.cormontaigne;
	if(c && c.target) Object.assign(PLACES.wenov, { target:c.target, cam:c.cam });
}
function extrudeShed(){
	return cached("shed", () => new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-1.6,0), new THREE.Vector2(1.6,0), new THREE.Vector2(1.6,2.2)]), { depth:20, bevelEnabled:false }).rotateY(Math.PI/2).translate(-10,0,0));
}

/* =====================================================================
   Citadelle, Jardin Vauban et son kiosque
   ===================================================================== */
function starShape(rOut, rIn, n=5){
	const s = new THREE.Shape();
	for(let i=0;i<=n*2;i++){ const r = i % 2 ? rIn : rOut, a = i*Math.PI/n - Math.PI/2; const x = Math.cos(a)*r, y = Math.sin(a)*r; i ? s.lineTo(x, y) : s.moveTo(x, y); }
	return s;
}
// la vraie Citadelle (MAP.citadel) : enceinte bastionnée de Vauban en brique, rempart engazonné, place d'armes ;
// les douves sont dessinées avec l'eau du quartier (MAP.water), les bâtiments avec la ville (MAP.buildings)
let citadelTurf = null;
const citadelRing = MAP.citadel ? (() => { const f = MAP.citadel.outline, p = []; for(let i=0;i<f.length;i+=2) p.push([f[i], f[i+1]]); return p; })() : null;
const inCitadel = (x, z) => citadelRing ? pointInPoly(x, z, citadelRing) : Math.hypot(x - MAP.citadelle[0], z - MAP.citadelle[1]) < 56;
function buildCitadelleReal(){
	const [cx, cz] = MAP.citadelle, P = citadelRing;
	const turf = std("#8fa957", { flatShading:false }); citadelTurf = turf;          // remparts engazonnés et sous-bois (teinte de saison)
	const C = buildCitadel({ scene, CIT, MAP, outline:P, waterMat:city.ground.water, turf });
	for(const t of C.trees) forestTrees.push(t);
	for(const t of champDeMars(scene, CIT)) gardenTrees.push(t);
	// la couronne boisée autour de l'enceinte (photo IGN : la boucle de la Deûle est une forêt), hors eau, rues et esplanade
	{
		const xs = P.map(q => q[0]), zs = P.map(q => q[1]), champ = (CIT.champ || []).map(f => { const p = []; for(let i=0;i<f.length;i+=2) p.push([f[i], f[i+1]]); return p; });
		const water = [...(MAP.citadel.water || []), ...(MAP.water || [])].map(f => { const p = []; for(let i=0;i<f.length;i+=2) p.push([f[i], f[i+1]]); return p; });
		const bois = (MAP.parks || []).filter(([n]) => n === "Bois de Boulogne").map(([, f]) => { const p = []; for(let i=0;i<f.length;i+=2) p.push([f[i], f[i+1]]); return p; });          // déjà planté (js/city.js)
		const fr = mulberry(23); let n = 0;
		for(let x = Math.min(...xs) - 40; x < Math.max(...xs) + 40; x += 3.1) for(let z = Math.min(...zs) - 40; z < Math.max(...zs) + 40; z += 3.1){
			const tx = x + (fr() - .5)*2.6, tz = z + (fr() - .5)*2.6;
			if(inCitadel(tx, tz) || polyDist(tx, tz, P) > 34) continue;
			if(bois.some(b => pointInPoly(tx, tz, b))) continue;
			if(water.some(w => pointInPoly(tx, tz, w)) || champ.some(c => pointInPoly(tx, tz, c)) || nearCanal(tx, tz, 6.5)) continue;
			if(city.roadGap(tx, tz).g < 1.2 || city.inBuilding(tx, tz, 1)) continue;
			forestTrees.push({ x:tx, z:tz, k: fr() < .25 ? "c" : "d", s:.85 + fr()*.45 }); n++;
		}
	}
	const g = new THREE.Group(); g.position.set(cx, 0, cz); scene.add(g);
	buildPorteRoyale(P, cx, cz, g);
	// Porte Dauphine : là où la direction du sud-ouest coupe l'enceinte, façade vers l'extérieur
	if(CIT.sw){
		const [rx, rz] = CIT.sw; let hitT = 0;
		for(let i=0;i<P.length;i++){
			const [ax, az] = P[i], [bx, bz] = P[(i+1) % P.length], ex = bx - ax, ez = bz - az, den = rx*ez - rz*ex;
			if(Math.abs(den) < 1e-9) continue;
			const t = ((ax - cx)*ez - (az - cz)*ex)/den, u = ((ax - cx)*rz - (az - cz)*rx)/den;
			if(t > 0 && u >= 0 && u <= 1) hitT = Math.max(hitT, t);
		}
		if(hitT){ porteDauphine(scene, [cx + rx*(hitT - .6), cz + rz*(hitT - .6)], Math.atan2(rx, rz)); clearings.push([cx + rx*(hitT + 3), cz + rz*(hitT + 3), 7]); }
	}
	LIFE.citadelle.pos = V(cx, 0, cz);
	register(g, "citadelle"); register(C.group, "citadelle");
}
/* La Porte Royale (1670), entrée principale de la Citadelle côté ville : pavillon de brique à façade de pierre blanche,
   arche, fronton et soleil de Louis XIV, et son pont sur les douves. Position : OpenStreetMap, nœud 897130482. */
const PORTE_ROYALE = [169.55, -108.73];
function buildPorteRoyale(P, cx, cz, g){
	// le rempart du jeu est plus épais que le vrai : on garde la vraie direction (du centre vers la porte) et l'on pose
	// la porte là où elle coupe l'enceinte, façade vers l'extérieur
	let rx = PORTE_ROYALE[0] - cx, rz = PORTE_ROYALE[1] - cz; const rl = Math.hypot(rx, rz); rx /= rl; rz /= rl;
	let hitT = 0;
	for(let i=0;i<P.length;i++){
		const [ax, az] = P[i], [bx, bz] = P[(i+1) % P.length], ex = bx - ax, ez = bz - az, den = rx*ez - rz*ex;
		if(Math.abs(den) < 1e-9) continue;
		const t = ((ax - cx)*ez - (az - cz)*ex)/den, u = ((ax - cx)*rz - (az - cz)*rx)/den;
		if(t > 0 && u >= 0 && u <= 1) hitT = Math.max(hitT, t);
	}
	const best = { px:cx + rx*(hitT - .4), pz:cz + rz*(hitT - .4) }, nx = rx, nz = rz;
	clearings.push([best.px + rx*4, best.pz + rz*4, 7]);
	const G = new THREE.Group(); G.position.set(best.px - cx, 0, best.pz - cz); G.rotation.y = Math.atan2(nx, nz); g.add(G);
	const brick = std("#a9533c"), stone = std("#e8dcc6"), dark = std("#2a2226"), slate = std("#4a4f5c"), gold = std("#d9a441", { metalness:.5, roughness:.35 });
	box(G, 7.2, 5.2, 3.2, brick, 0, 0, -.6);                                   // pavillon dans le rempart
	box(G, 5.2, 5.4, .3, stone, 0, 0, 1.05);                                   // façade de pierre
	for(const x of [-2.25, 2.25]) box(G, .45, 5.4, .45, stone, x, 0, 1.15);     // pilastres
	box(G, 1.9, 2.6, .2, dark, 0, 0, 1.15);                                    // passage
	mesh(new THREE.CircleGeometry(.95, 16, 0, Math.PI), dark, G, 0, 2.6, 1.26, 0, false);          // arc en plein cintre
	box(G, 5.6, .35, .5, stone, 0, 5.2, 1.0);                                  // corniche
	const tri = new THREE.Shape([new THREE.Vector2(-2.7, 0), new THREE.Vector2(2.7, 0), new THREE.Vector2(0, 1.5)]);
	mesh(new THREE.ExtrudeGeometry(tri, { depth:.5, bevelEnabled:false }), stone, G, 0, 5.55, .75);            // fronton
	const sun = mesh(new THREE.CylinderGeometry(.42, .42, .1, 20).rotateX(Math.PI/2), gold, G, 0, 6.05, 1.3);   // soleil de Louis XIV
	for(let k=0;k<12;k++){ const r = box(G, .07, .32, .06, gold, Math.sin(k/12*Math.PI*2)*.55, 6.05 + Math.cos(k/12*Math.PI*2)*.55 - .16, 1.32); r.rotation.z = -k/12*Math.PI*2; r.geometry = BOXC; r.position.y += .16; }
	box(G, 7.6, .25, 3.6, slate, 0, 5.2, -.6);                                 // toiture
	// le pont sur les douves, dans l'axe du passage
	box(G, 2.4, .35, 11, std("#bdb2a3"), 0, .7, 6.6);
	for(const x of [-1.3, 1.3]) box(G, .25, .55, 11, stone, x, 1.05, 6.6);
	for(const z of [3.4, 7, 10.6]) box(G, 2.6, .7, .7, std("#a9a091"), 0, 0, z);   // piles
	sun.castShadow = false;
}
function buildCitadelle(){
	if(citadelRing) return buildCitadelleReal();
	const [cx, cz] = MAP.citadelle;
	const slab = (shape, h, mat, y) => { const g = new THREE.ExtrudeGeometry(shape, { depth:h, bevelEnabled:false }).rotateX(-Math.PI/2); const m = new THREE.Mesh(g, mat); m.position.set(cx, y, cz); m.receiveShadow = m.castShadow = true; scene.add(m); return m; };
	slab(starShape(52, 34), .1, waterMat, .03).castShadow = false;
	slab(starShape(45, 29), 2.4, std("#a9533c"), 0);
	slab(starShape(43.5, 28), .35, lawnMat, 2.4);
	const g = new THREE.Group(); g.position.set(cx, 2.75, cz); scene.add(g);
	const M = mats("#b4603f");
	for(let i=0;i<5;i++){ const a = i/5*Math.PI*2 + Math.PI/5; wing(g, { x:Math.cos(a)*15, z:Math.sin(a)*15, ry:-Math.PI/2 - a, L:16, D:6, floors:2, fh:3.2, roof:"gable", rh:3.6, m:M, faces:"f", sp:3 }); }
	cyl(g, 1.8, 1.8, 6, std("#e8d9bf"), 0, 0, -4, 10);
	cone(g, 2.2, 4.5, M.slate, 0, 6, -4, 10);
	const cp = V(cx, 0, cz);
	LIFE.citadelle.pos = cp;
	register(g, "citadelle");
}
function buildKiosque(){
	const jv = MAP.parks.find(p => p[0] === "Jardin Vauban");
	if(!jv) return;
	const p = jv[1]; let x = 0, z = 0; for(let i=0;i<p.length;i+=2){ x += p[i]; z += p[i+1]; } x /= p.length/2; z /= p.length/2;
	const k = new THREE.Group(); k.position.set(x, 0, z); scene.add(k);
	const stone = std("#ddd2c0"), iron = std("#2f5a48"), roofM = std("#3f6b5a");
	cyl(k, 4.2, 4.4, .8, stone, 0, 0, 0, 8);
	for(let i=0;i<8;i++){ const a = i/8*Math.PI*2; cyl(k, .1, .1, 3.2, iron, Math.cos(a)*3.8, .8, Math.sin(a)*3.8, 6); }
	cyl(k, 4.4, 4.4, .25, iron, 0, 4, 0, 8);
	cone(k, 5, 2.4, roofM, 0, 4.25, 0, 8);
	mesh(ball(), std("#d9a441"), k, 0, 6.7, 0);
	for(const [bx,bz,r] of [[-6,-5,.6],[6,-5,-.6]]) bench(k, bx, bz, r);
}

/* =====================================================================
   La ville continue à l'horizon (silhouettes instanciées)
   ===================================================================== */
/* Faces jamais vues d'en haut (dessous des volumes posés au sol) retirées : le lointain compte ses triangles. */
function withoutFaces(geo, drop){
	const g = geo.index ? geo.toNonIndexed() : geo.clone(), n = g.attributes.normal.array, keep = [];
	for(let t=0; t<n.length/9; t++) if(!drop(n[t*9], n[t*9+1], n[t*9+2])) keep.push(t);
	const out = new THREE.BufferGeometry();
	for(const [k, a] of Object.entries(g.attributes)){
		const s = a.itemSize, arr = new Float32Array(keep.length*3*s);
		keep.forEach((t, j) => arr.set(a.array.subarray(t*3*s, (t+1)*3*s), j*3*s));
		out.setAttribute(k, new THREE.BufferAttribute(arr, s));
	}
	return out;
}
/* Le lointain est découpé en carreaux : chaque carreau hors du cadre (derrière la caméra, au-delà de la brume)
   n'est pas dessiné. Dans chaque carreau, les bâtiments sont rangés du plus visible au moins visible : une qualité
   plus basse n'en dessine que le début (setFarLevel). */
const FAR_TILE = 150;
// rang 0 : grands volumes, gardés même en qualité basse ; rang 1 : ajoutés en moyenne ; rang 2 : tout, en haute
const farRank = (d, v) => v >= 30 || (d < 200 && v >= 12) ? 0 : d < 260 || v >= 14 ? 1 : 2;
function farTiles(items, at){
	const tiles = new Map();
	for(const it of items){
		const [x, z] = at(it), k = Math.floor(x/FAR_TILE) + "," + Math.floor(z/FAR_TILE);
		if(!tiles.has(k)) tiles.set(k, []);
		tiles.get(k).push(it);
	}
	return [...tiles.values()];
}
function fitInstances(m, counts){
	m.computeBoundingSphere();          // sur toutes les instances : la sphère reste juste quand on en dessine moins
	m.counts = counts; m.frustumCulled = true;
	return m;
}
/* Les blocs du lointain sont les rectangles englobants des vrais bâtiments : un immeuble en L ou autour d'une cour
   déborde sur ses voisins, et leurs toits se croisent. Du plus grand au plus petit : un bloc recouvert à plus de 30 %
   par un bloc déjà posé disparaît ; s'il le touche seulement, il garde son volume mais perd son toit en pente. */
function untangleFar(list){
	const quad = s => { const W = Math.max(.8, s[3])/2, D = Math.max(.8, s[4])/2, c = Math.cos(s[2]), n = Math.sin(s[2]);
		return [[-W, -D], [W, -D], [W, D], [-W, D]].map(([a, b]) => [s[0] + a*c - b*n, s[1] + a*n + b*c]); };
	const area = p => { let a = 0; for(let i = 0; i < p.length; i++){ const q = p[i], r = p[(i+1)%p.length]; a += q[0]*r[1] - r[0]*q[1]; } return Math.abs(a)/2; };
	const ccw = p => { let a = 0; for(let i = 0; i < p.length; i++){ const q = p[i], r = p[(i+1)%p.length]; a += q[0]*r[1] - r[0]*q[1]; } return a < 0 ? p.slice().reverse() : p; };
	// intersection de deux quadrilatères convexes (Sutherland-Hodgman)
	const clip = (subject, by) => {
		let out = subject;
		for(let i = 0; i < by.length && out.length; i++){
			const A = by[i], B = by[(i+1)%by.length], inside = p => (B[0]-A[0])*(p[1]-A[1]) - (B[1]-A[1])*(p[0]-A[0]) >= 0, inp = out; out = [];
			for(let k = 0; k < inp.length; k++){
				const P = inp[k], Q = inp[(k+1)%inp.length], ip = inside(P), iq = inside(Q);
				if(ip) out.push(P);
				if(ip !== iq){ const d1 = (B[0]-A[0])*(P[1]-A[1]) - (B[1]-A[1])*(P[0]-A[0]), d2 = (B[0]-A[0])*(Q[1]-A[1]) - (B[1]-A[1])*(Q[0]-A[0]), t = d1/(d1 - d2); out.push([P[0] + (Q[0]-P[0])*t, P[1] + (Q[1]-P[1])*t]); }
			}
		}
		return out;
	};
	const G = 16, grid = new Map(), keep = [];
	const cells = q => { const xs = q.map(p => p[0]), zs = q.map(p => p[1]), out = []; for(let a = Math.floor(Math.min(...xs)/G); a <= Math.floor(Math.max(...xs)/G); a++) for(let b = Math.floor(Math.min(...zs)/G); b <= Math.floor(Math.max(...zs)/G); b++) out.push(a*100003 + b); return out; };
	const items = list.map(s => { const q = ccw(quad(s)); return { s, q, A:area(q) }; }).sort((a, b) => b.A - a.A);
	for(const it of items){
		const near = new Set(); for(const k of cells(it.q)) for(const o of grid.get(k) || []) near.add(o);
		let over = 0; for(const o of near){ const x = clip(it.q, o.q); if(x.length > 2) over += area(x); }
		if(over > .3*it.A) continue;
		if(over > .03*it.A) it.s[6] = 0;
		keep.push(it.s); for(const k of cells(it.q)){ if(!grid.has(k)) grid.set(k, []); grid.get(k).push(it); }
	}
	return keep;
}
function buildHorizon(F){
	// les vrais bâtiments au-delà de la zone à l'échelle réelle (BD TOPO), en miniature puisque le lointain est compressé ;
	// la Citadelle et Euratechnologies ont leurs propres modèles
	const blockedFar = (x, z) => {
		if(inCitadel(x, z)) return true;
		if(LIFE.euratech && Math.hypot(x-LIFE.euratech.x, z-LIFE.euratech.z) < 60) return true;
		return false;
	};
	// valeurs entières du fichier : positions et tailles au dixième, angle au centième, hauteur du toit au dixième
	// le fichier contient certains bâtiments deux fois : un seul exemplaire, sinon leurs faces confondues clignotent
	const twice = new Set();
	const all = F.filter(([x, z, a]) => { const k = x + "," + z + "," + a; if(twice.has(k)) return false; twice.add(k); return true; })
		.map(([x, z, a, w, dp, lv, rh, col, rm]) => [x/10, z/10, a/100, w/10, dp/10, lv, rh/10, col, rm])
		.filter(([x, z]) => !blockedFar(x, z) && !monuments.covers(x, z) && !(ZONE && pointInPoly(x, z, ZONE)));
	all.forEach((s, i) => s.push(i));          // la teinte du toit dépend du rang d'origine
	const spots = untangleFar(all);
	const H0 = (MAP.fh || 2.3)*.85;
	for(const s of spots) s.rank = farRank(Math.hypot(s[0], s[1]), Math.max(.8, s[3])*Math.max(.8, s[4])*s[5]);
	const bodyGeo = withoutFaces(BOX, (nx, ny) => ny < -.5), roofGeo = withoutFaces(gable(1, 1, 1), (nx, ny) => ny < -.5);
	const wallMat = std("#ffffff"), roofMat = std("#ffffff");
	// fenêtres dessinées par le shader, en coordonnées du monde (une travée de 1,4, un étage de H0) : de près, les blocs
	// ressemblent à des immeubles ; elles s'effacent avant 150 unités (pas de moiré qui scintille au loin)
	wallMat.onBeforeCompile = sh => {
		sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>
varying vec3 vFarP; varying vec3 vFarN;`)
			.replace("#include <project_vertex>", `#include <project_vertex>
	mat4 farM = modelMatrix;
	#ifdef USE_INSTANCING
	farM = modelMatrix*instanceMatrix;
	#endif
	vFarP = (farM*vec4(transformed, 1.0)).xyz; vFarN = normalize(mat3(farM)*objectNormal);`);
		sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 vFarP; varying vec3 vFarN;`)
			.replace("#include <color_fragment>", `#include <color_fragment>
	if(abs(vFarN.y) < .5){
		vec3 t = normalize(cross(vec3(0.0, 1.0, 0.0), vFarN));
		vec2 q = vec2(dot(vFarP, t)/1.4, vFarP.y/${H0.toFixed(3)});
		vec2 f = fract(q), w = fwidth(q)*1.5;
		float wx = smoothstep(.26, .26 + w.x, f.x) - smoothstep(.74 - w.x, .74, f.x);
		float wy = (smoothstep(.34, .34 + w.y, f.y) - smoothstep(.82 - w.y, .82, f.y))*step(.7, q.y);
		float fade = 1.0 - smoothstep(80.0, 150.0, distance(vFarP, cameraPosition));
		diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.25, .3, .37), clamp(wx*wy, 0.0, 1.0)*fade*.85);
	}`);
	};
	wallMat.customProgramCacheKey = () => "farWindows";
	const d = new THREE.Object3D(), c = new THREE.Color(), tiles = [];
	const walls = ["#b5563d","#a84e3a","#c46a4a","#9c4a38","#b9603f","#efe6d6","#e6d9c1","#d9cbb5","#f3eee6","#cdbfa8","#e9d3b4","#c9c2b8"];
	const roofs = { 0:["#4f5767","#5d6170","#8d4a3a"], 1:["#8d4a3a","#7a4234","#9a5a43"], 2:["#4f5767","#4a505d"], 3:["#7f8791"] };
	for(const list of farTiles(spots, s => s)){
		list.sort((a, b) => a.rank - b.rank);
		const roofed = list.filter(s => s[6] > 0);
		const upTo = (arr, lv) => arr.filter(s => s.rank <= lv).length;
		const body = new THREE.InstancedMesh(bodyGeo, wallMat, list.length);
		const roof = new THREE.InstancedMesh(roofGeo, roofMat, Math.max(1, roofed.length));
		const base = [];
		// chaque bloc a sa hauteur et sa largeur légèrement à lui (de 0 à 3 %, quelques centimètres) : deux voisins
		// mitoyens n'ont jamais de façade ni de toit dans le même plan
		const jit = s => ((s[9]*.618034) % 1)*.03;
		list.forEach(([x, z, ang, w, dp, lv, rh, col], j) => {
			const e = jit(list[j]);
			d.position.set(x, 0, z); d.rotation.set(0, -ang, 0); d.scale.set(Math.max(.8, w)*(1 + e*.5) + e, lv*H0*(1 + e), Math.max(.8, dp)*(1 - e*.5) + e); d.updateMatrix(); body.setMatrixAt(j, d.matrix);
			c.set(walls[col % walls.length]); body.setColorAt(j, c);
		});
		roofed.forEach(([x, z, ang, w, dp, lv, rh, col, rm, i], j) => {
			const r = (i*.618) % 1, rc = roofs[rm] || roofs[0];
			const e = jit(roofed[j]);
			d.position.set(x, lv*H0*(1 + e), z); d.rotation.set(0, -ang, 0); d.scale.set(Math.max(.8, w)*(1 + e*.5) + e + .3, Math.min(rh, dp*.6), Math.max(.8, dp)*(1 - e*.5) + e + .3); d.updateMatrix(); roof.setMatrixAt(j, d.matrix);
			base.push(rc[Math.floor(r*rc.length)]); c.set(base[j]); roof.setColorAt(j, c);
		});
		roof.count = roofed.length;
		fitInstances(body, [0, 1, 2].map(lv => upTo(list, lv)));
		fitInstances(roof, [0, 1, 2].map(lv => upTo(roofed, lv)));
		body.castShadow = roof.castShadow = false; body.receiveShadow = true;
		if(roofed.length) scene.add(roof);
		scene.add(body);
		tiles.push({ body, roof, base });
	}
	return { tiles, spots, meshes: tiles.flatMap(t => t.base.length ? [t.body, t.roof] : [t.body]) };
}
/* niveau de détail du lointain : 0 grands volumes, 1 allégé, 2 tout */
function setFarLevel(level){
	if(horizon) for(const m of horizon.meshes) m.count = m.counts[level];
	if(farWood) for(const m of farWood.meshes){ m.count = m.counts[level]; m.visible = m.count > 0; }
	if(citWood) for(const m of citWood.meshes){ m.count = m.counts[level]; m.visible = m.count > 0; }
}
function mulberry(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }

/* =====================================================================
   Construction
   ===================================================================== */
/* =====================================================================
   Palais Rameau (Junia) : halle de 1878 posée sur son emprise réelle.
   Pavillon d'entrée à deux tours et dômes à bulbe, maçonnerie rayée crème / brique,
   grande halle couverte de zinc avec lanterne octogonale, serre-rotonde vitrée à l'arrière.
   ===================================================================== */
const zincMats = [];
let rameauGlass = null;
function buildRameau(){
	const P = MAP.pois.rameau, rec = P && MAP.buildings[P.i];
	if(!rec || !city.pois.rameau) return;
	const f = rec[4], pts = []; for(let k=0;k<f.length;k+=2) pts.push([f[k], f[k+1]]);
	// rectangle minimal (calé sur une arête) pour trouver l'axe long du bâtiment
	let best = null;
	for(let i=0;i<pts.length;i++){
		const a = pts[i], b = pts[(i+1)%pts.length], an = Math.atan2(b[1]-a[1], b[0]-a[0]), c = Math.cos(an), s = Math.sin(an);
		const us = pts.map(q => q[0]*c + q[1]*s), vs = pts.map(q => -q[0]*s + q[1]*c);
		const A = (Math.max(...us) - Math.min(...us))*(Math.max(...vs) - Math.min(...vs));
		if(!best || A < best.A) best = { A, an, du:Math.max(...us) - Math.min(...us), dv:Math.max(...vs) - Math.min(...vs) };
	}
	const axis = best.du >= best.dv ? best.an : best.an + Math.PI/2;
	const ctr = [pts.reduce((a,q) => a + q[0], 0)/pts.length, pts.reduce((a,q) => a + q[1], 0)/pts.length];
	// la rotonde (beaucoup de sommets rapprochés) marque l'arrière : l'axe va de l'entrée vers elle
	let fwd = [Math.cos(axis), Math.sin(axis)];
	const along = q => (q[0]-ctr[0])*fwd[0] + (q[1]-ctr[1])*fwd[1];
	const tA = Math.min(...pts.map(along)), tB = Math.max(...pts.map(along));
	if(pts.filter(q => along(q) < tA + 7).length > pts.filter(q => along(q) > tB - 7).length) fwd = [-fwd[0], -fwd[1]];
	const side = [fwd[1], -fwd[0]];
	const LL = pts.map(q => [(q[0]-ctr[0])*side[0] + (q[1]-ctr[1])*side[1], (q[0]-ctr[0])*fwd[0] + (q[1]-ctr[1])*fwd[1]]);
	const T0 = Math.min(...LL.map(q => q[1])), T1 = Math.max(...LL.map(q => q[1])), len = T1 - T0;
	const span = sel => { const s = LL.filter(sel); return s.length ? [Math.min(...s.map(q => q[0])), Math.max(...s.map(q => q[0]))] : [-3, 3]; };
	const pav = span(q => q[1] < T0 + 2.5), hall = span(q => Math.abs(q[1] - (T0 + len*.4)) < len*.22);
	const circ = LL.filter(q => q[1] > T1 - 8.6);
	const R0 = Math.min(4.6, Math.max(3.2, circ.length ? (Math.max(...circ.map(q => q[0])) - Math.min(...circ.map(q => q[0])))/2 : 4));
	const RX = circ.length ? (Math.max(...circ.map(q => q[0])) + Math.min(...circ.map(q => q[0])))/2 : 0;
	const rotZ = T1 - R0, hallZ0 = T0 + len*.12, hallZ1 = rotZ - R0 - len*.055;
	const root = new THREE.Group(); root.position.set(ctr[0], 0, ctr[1]); root.rotation.y = Math.atan2(fwd[0], fwd[1]); scene.add(root);
	// local : x = côté (side), z = de l'entrée vers la rotonde (fwd) ; rotation.y = atan2(fwd) envoie +z sur fwd et +x sur side

	// matériaux : bandes crème et brique (texture répétée selon la hauteur), pierre, zinc, ardoise des bulbes, verre
	const stripeTex = (() => { const c = document.createElement("canvas"); c.width = 16; c.height = 64; const x = c.getContext("2d");
		x.fillStyle = "#efe4cf"; x.fillRect(0, 0, 16, 64); x.fillStyle = "#bd5f47"; x.fillRect(0, 38, 16, 9); x.fillRect(0, 51, 16, 4); x.fillStyle = "rgba(120,90,60,.18)"; x.fillRect(0, 18, 16, 1);
		const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
	const striped = h => { const t = stripeTex.clone(); t.needsUpdate = true; t.repeat.set(1, Math.max(1, Math.round(h/1.1))); return new THREE.MeshStandardMaterial({ map:t, roughness:.9 }); };
	const stone = std("#f0e6d2"), zinc = std("#9aa5b1", { metalness:.3, roughness:.45 }), onion = std("#3b414c", { roughness:.6 });
	const glass = std("#d3e7ef", { transparent:true, opacity:.42, roughness:.1, metalness:.2, emissive:"#ffd391", emissiveIntensity:0, depthWrite:false });
	const steel = std("#8d969e", { metalness:.4, roughness:.45 }), dark = std("#2b2a33"), white = std("#eef1f2");
	// toiture de la serre : verre bleuté plus dense, comme sur les photos
	const roofGlass = std("#a9c6d8", { transparent:true, opacity:.78, roughness:.08, metalness:.35, emissive:"#ffd391", emissiveIntensity:0, depthWrite:false });
	zincMats.push(zinc); rameauGlass = [glass, roofGlass];
	const sbox = (w, h, d, x, y, z) => box(root, w, h, d, striped(h), x, y, z);
	// toit à 4 pans (tronc de pyramide) : base w1 × l1, sommet w2 × l2
	const frustum = (w1, l1, w2, l2, h) => {
		const a = [[-w1/2,0,-l1/2],[w1/2,0,-l1/2],[w1/2,0,l1/2],[-w1/2,0,l1/2]], b = [[-w2/2,h,-l2/2],[w2/2,h,-l2/2],[w2/2,h,l2/2],[-w2/2,h,l2/2]];
		const v = []; for(let i=0;i<4;i++){ const j = (i+1)%4; v.push(...a[i], ...b[j], ...a[j], ...a[i], ...b[i], ...b[j]); }
		if(w2 > .01 && l2 > .01) v.push(...b[0], ...b[2], ...b[1], ...b[0], ...b[3], ...b[2]);
		const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
	};
	const onionGeo = r => new THREE.LatheGeometry([[0,0],[1,0],[1.22,.32],[1.3,.68],[1.18,1.05],[.9,1.36],[.52,1.66],[.22,1.92],[.06,2.15],[0,2.25]].map(([a,b]) => new THREE.Vector2(a*r, b*r)), 16);
	const urn = (x, y, z) => { cyl(root, .2, .26, .45, stone, x, y, z, 8); mesh(new THREE.SphereGeometry(.3, 10, 8), stone, root, x, y + .66, z); };

	// --- la halle : angles avant arrondis, fenêtres cintrées, toit de zinc à claire-voie, lanterne octogonale ---
	const HW = hall[1] - hall[0], HX = (hall[0] + hall[1])/2, HL = hallZ1 - hallZ0, HZ = (hallZ0 + hallZ1)/2, H = 6.6;
	const rr = Math.min(2.2, HW*.16);
	sbox(HW, H, HL - rr, HX, 0, HZ + rr/2);
	sbox(HW - 2*rr, H, rr + .02, HX, 0, hallZ0 + rr/2);
	for(const sx of [-1, 1]) cyl(root, rr, rr, H, striped(H), HX + sx*(HW/2 - rr), 0, hallZ0 + rr, 16);
	box(root, HW + .3, .45, HL + .3, stone, HX, H - .1, HZ);
	box(root, HW + .2, .5, HL + .2, stone, HX, 0, HZ);
	const nWin = Math.max(3, Math.floor((HL - 3)/3.1));
	for(let k=0;k<nWin;k++){ const z = hallZ0 + 2.8 + k*((HL - 4.4)/Math.max(1, nWin - 1)); for(const sx of [-1, 1]) win(root, HX + sx*HW/2, 3, z, 1.2, 2.3, sx*Math.PI/2, { arch:true }); }
	const CW = HW*.62, CL = HL*.86;
	mesh(frustum(HW + .4, HL + .4, CW, CL, 1.5), zinc, root, HX, H + .35, HZ);
	box(root, CW, 1.6, CL, white, HX, H + 1.85, HZ);
	for(let k=0;k<Math.floor(CL/1.6);k++){ const z = HZ - CL/2 + .8 + k*1.6; for(const sx of [-1, 1]) box(root, .1, 1.2, 1.2, glass, HX + sx*(CW/2 + .03), H + 2.05, z); }
	mesh(frustum(CW + .4, CL + .4, .2, CL*.55, 2.4), zinc, root, HX, H + 3.45, HZ);
	const lzz = HZ + HL*.08;
	cyl(root, 2.3, 2.3, 1.6, white, HX, H + 4.6, lzz, 8).rotation.y = Math.PI/8;
	for(let k=0;k<8;k++){ const a = Math.PI/8 + k*Math.PI/4; box(root, .5, 1.1, .08, glass, HX + Math.sin(a)*2.32, H + 4.85, lzz + Math.cos(a)*2.32, a); }
	mesh(new THREE.ConeGeometry(2.6, 2.2, 8).translate(0, 1.1, 0), zinc, root, HX, H + 6.2, lzz).rotation.y = Math.PI/8;
	cyl(root, .08, .08, 1, steel, HX, H + 8.4, lzz, 6);
	for(const sx of [-1, 1]) for(const z of [hallZ0 + rr, hallZ1 - .3]) urn(HX + sx*(HW/2 - .25), H + .35, z);

	// --- pavillon d'entrée : grand arc, loggia, fronton, et ses deux tours à belvédère et bulbe ---
	const PW = Math.max(6.4, pav[1] - pav[0]), PX = (pav[0] + pav[1])/2, PZ0 = T0, PZ1 = hallZ0 + .6, PD = PZ1 - PZ0, PH = 8.6;
	sbox(PW, PH, PD, PX, 0, (PZ0 + PZ1)/2);
	box(root, PW + .3, .5, PD + .3, stone, PX, 0, (PZ0 + PZ1)/2);
	win(root, PX, 2.3, PZ0, PW*.36, 3.4, Math.PI, { arch:true, door:true });
	box(root, PW*.36 + .7, .3, .3, stone, PX, 4.05 + PW*.18 + .2, PZ0 - .1);
	box(root, PW*.58, .35, .5, stone, PX, PH*.66, PZ0 - .05);
	for(let k=0;k<5;k++) win(root, PX + (k - 2)*PW*.11, PH*.79, PZ0, PW*.07, .9, Math.PI, { arch:true, lit:false });
	box(root, PW + .4, .45, PD + .4, stone, PX, PH, (PZ0 + PZ1)/2);
	mesh(gable(1.4, PW*.52, 1.4), striped(1.4), root, PX, PH + .45, PZ0 + 1.3, Math.PI/2);
	const TW = Math.min(2.6, PW*.3), TH = 12.2;
	for(const sx of [-1, 1]){
		const tx = PX + sx*(PW/2 - TW/2 + .15), tz = PZ0 + TW/2 - .15;
		sbox(TW, TH, TW, tx, 0, tz);
		box(root, TW + .3, .4, TW + .3, stone, tx, TH, tz);
		win(root, tx, 6.4, tz - TW/2, .55, 1.2, Math.PI, { arch:true });
		win(root, tx, 3.4, tz - TW/2, .55, 1.2, Math.PI, { arch:true });
		box(root, TW*.62, 1.9, TW*.62, dark, tx, TH + .4, tz);
		for(const [ax, az] of [[-1,-1],[1,-1],[1,1],[-1,1]]) box(root, .36, 1.9, .36, stone, tx + ax*(TW/2 - .1), TH + .4, tz + az*(TW/2 - .1));
		box(root, TW + .35, .4, TW + .35, stone, tx, TH + 2.3, tz);
		mesh(onionGeo(TW*.42), onion, root, tx, TH + 2.7, tz);
		cone(root, .1, 1.1, steel, tx, TH + 2.7 + TW*.42*2.25, tz, 6);
	}

	// --- passage puis serre-rotonde vitrée à deux étages, encadrée de cheminées rayées ---
	const cz0 = hallZ1 - .2, cz1 = rotZ - R0 + .6, cw = Math.min(6, HW*.42);
	sbox(cw, 4.6, cz1 - cz0, HX, 0, (cz0 + cz1)/2);
	box(root, cw + .3, .35, cz1 - cz0 + .3, stone, HX, 4.6, (cz0 + cz1)/2);
	cyl(root, R0, R0, 1.1, stone, RX, 0, rotZ, 16);
	const drum = cyl(root, R0 - .1, R0 - .1, 3.4, glass, RX, 1.1, rotZ, 16); drum.castShadow = false;
	for(let k=0;k<16;k++){ const a = k/16*Math.PI*2; box(root, .12, 3.4, .12, steel, RX + Math.sin(a)*(R0 - .05), 1.1, rotZ + Math.cos(a)*(R0 - .05)); }
	const tier = new THREE.Mesh(new THREE.CylinderGeometry(R0*.72, R0 + .3, 1, 16, 1, true).translate(0, .5, 0), roofGlass); tier.position.set(RX, 4.5, rotZ); root.add(tier);
	mesh(new THREE.TorusGeometry(R0 + .25, .06, 4, 32).rotateX(Math.PI/2), steel, root, RX, 4.55, rotZ);
	cyl(root, R0*.7, R0*.7, 2, glass, RX, 5.5, rotZ, 16).castShadow = false;
	for(let k=0;k<12;k++){ const a = k/12*Math.PI*2; box(root, .1, 2, .1, steel, RX + Math.sin(a)*R0*.7, 5.5, rotZ + Math.cos(a)*R0*.7); }
	mesh(new THREE.ConeGeometry(R0*.82, 2.1, 16).translate(0, 1.05, 0), roofGlass, root, RX, 7.5, rotZ).castShadow = false;
	for(let k=0;k<16;k++){ const a = k/16*Math.PI*2; beam(root, V(RX + Math.sin(a)*R0*.82, 7.5, rotZ + Math.cos(a)*R0*.82), V(RX, 9.6, rotZ), .06, .06, steel); }
	mesh(new THREE.TorusGeometry(R0*.82, .06, 4, 32).rotateX(Math.PI/2), steel, root, RX, 7.55, rotZ);
	cyl(root, .55, .55, .8, glass, RX, 9.6, rotZ, 8); cone(root, .7, .7, steel, RX, 10.4, rotZ, 8);
	for(const sx of [-1, 1]){ cyl(root, .42, .42, 6.4, striped(6.4), HX + sx*(cw/2 + .45), 0, cz1 - .3, 12); cyl(root, .5, .5, .3, stone, HX + sx*(cw/2 + .45), 6.4, cz1 - .3, 12); }

	// l'ancien bloc générique d'OpenStreetMap laisse la place
	city.pois.rameau.group.visible = false;
	city.pois.rameau.H = TH + 4;
	register(root, "rameau");
}

/* =====================================================================
   BU Vauban (bâtiment Robert Schuman), d'après les photos de la façade.
   Le long de la rue, une façade entièrement vitrée (verre vert d'eau, montants gris, corniche claire) ;
   à l'angle, le grand mur rouge courbe, plus haut que le bâtiment, granité et percé de hublots, avec le
   totem noir « Bibliothèque Universitaire Vauban » à son pied ; puis la lanterne de verre sombre au-dessus
   de l'entrée, un volume gris foncé, et l'aile de bureaux grise : vitrée en bas, brise-soleil bruns en haut.
   Tout est posé sur l'emprise réelle (OpenStreetMap), hauteur d'après l'IGN (12,6 m).
   ===================================================================== */
let buGlass = null;
function buildBU(){
	const P = MAP.pois.bu, rec = P && MAP.buildings[P.i];
	if(!rec || !city.pois.bu) return;
	const f = rec[4]; let pts = []; for(let k=0;k<f.length;k+=2) pts.push([f[k], f[k+1]]);
	let sa = 0; for(let i=0;i<pts.length;i++){ const a = pts[i], b = pts[(i+1)%pts.length]; sa += a[0]*b[1] - b[0]*a[1]; }
	if(sa < 0) pts = pts.reverse();
	const FHm = MAP.fh || 1.64, H = 4*FHm + .1, GF = FHm;          // 4 niveaux (12,6 m), rez-de-chaussée d'un étage
	const root = new THREE.Group(); scene.add(root);

	// ---------- textures dessinées (un étage de haut) ----------
	const tex = (w, h, draw, rx = 1, ry = 1) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
		const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(rx, ry); return t; };
	// verre vert d'eau de la façade sur rue : deux modules, montants gris clairs, allège sombre
	const greenGlass = tex(128, 128, (x, w, h) => {
		const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#9cc8bd"); g.addColorStop(.55, "#6f9f95"); g.addColorStop(1, "#4f7c74"); x.fillStyle = g; x.fillRect(0, 0, w, h);
		x.fillStyle = "rgba(255,255,255,.16)"; x.beginPath(); x.moveTo(10, h); x.lineTo(50, 0); x.lineTo(70, 0); x.lineTo(30, h); x.fill();
		x.fillStyle = "#3d5c58"; x.fillRect(0, h - 22, w, 22);
		x.fillStyle = "#d6dbdb"; for(const px of [0, 64]) x.fillRect(px, 0, 5, h); x.fillRect(0, h - 24, w, 3); x.fillRect(0, 0, w, 3); x.fillRect(0, 54, w, 2);
	});
	// verre fumé de la lanterne et du rez-de-chaussée : reflets du ciel en haut, salle de lecture visible derrière
	// (plafond éclairé, rayonnages, lecteurs), cadres gris anthracite
	const darkGlass = tex(128, 128, (x, w, h) => {
		const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#8ea4b6"); g.addColorStop(.45, "#5f7486"); g.addColorStop(1, "#46576a"); x.fillStyle = g; x.fillRect(0, 0, w, h);
		x.fillStyle = "rgba(255,244,214,.55)"; x.fillRect(0, 14, w, 3);                       // ligne de luminaires
		const books = ["#b0624a", "#d6b46a", "#6d8c6a", "#8f5a6e", "#c98f4f", "#5d7da0"];
		for(let px = 6; px < w - 6; px += 4){ x.fillStyle = books[(px*7 + (px >> 3)) % books.length]; x.globalAlpha = .55; x.fillRect(px, 70, 3, 22); x.fillRect(px, 96, 3, 18); }
		x.globalAlpha = 1; x.fillStyle = "rgba(60,48,40,.5)"; x.fillRect(4, 92, w - 8, 3); x.fillRect(4, 114, w - 8, 3);
		x.fillStyle = "rgba(255,255,255,.18)"; x.beginPath(); x.moveTo(14, h); x.lineTo(56, 0); x.lineTo(74, 0); x.lineTo(32, h); x.fill();
		x.fillStyle = "#2f343c"; for(const px of [0, 64]) x.fillRect(px, 0, 5, h); x.fillRect(0, 0, w, 5); x.fillRect(0, h - 8, w, 8);
	});
	// aile de bureaux : vitrage cadré de gris
	const wingGlass = tex(128, 128, (x, w, h) => {
		x.fillStyle = "#5d6d78"; x.fillRect(0, 0, w, h);
		const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#a9c2cf"); g.addColorStop(1, "#6b8796"); x.fillStyle = g; x.fillRect(6, 8, w - 12, h - 30);
		x.fillStyle = "#4b5660"; x.fillRect(62, 8, 4, h - 30); x.fillRect(0, h - 22, w, 22);
	});
	// brise-soleil bruns des deux derniers étages de l'aile
	const louvres = tex(128, 128, (x, w, h) => {
		x.fillStyle = "#3c3f45"; x.fillRect(0, 0, w, h);
		for(let y = 4; y < h - 14; y += 9){ x.fillStyle = "#8c6c52"; x.fillRect(0, y, w, 5); x.fillStyle = "#6e523d"; x.fillRect(0, y + 5, w, 1); }
		x.fillStyle = "#4a4d55"; x.fillRect(0, h - 14, w, 14); x.fillStyle = "#30333a"; for(const px of [0, 64]) x.fillRect(px, 0, 3, h);
	});
	// bardage gris foncé (arrière et volume d'entrée), joints de panneaux
	const cladding = tex(128, 128, (x, w, h) => {
		x.fillStyle = "#7d838c"; x.fillRect(0, 0, w, h); x.fillStyle = "#6a7079"; x.fillRect(0, 63, w, 2); x.fillRect(63, 0, 2, h);
		x.fillStyle = "rgba(255,255,255,.04)"; x.fillRect(0, 0, w, 30);
	});
	// granité rouge du grand mur courbe, percé de hublots en quinconce
	// une seule image pour tout le mur (de bas en haut) : hublots en quinconce irrégulière, plus serrés vers le haut, comme sur les photos
	const terrazzo = tex(384, 1024, (x, w, h) => {
		x.fillStyle = "#8a2a2c"; x.fillRect(0, 0, w, h);
		const r = mulberryLocal(7);
		for(let i = 0; i < 16000; i++){ x.fillStyle = ["#a63c3a", "#6d1d20", "#b9574c", "#d9a59a", "#5a1618", "#c46a5a"][Math.floor(r()*6)]; const s = 1 + r()*2.6; x.fillRect(r()*w, r()*h, s, s); }
		for(let j = 0; j < 13; j++){ const y = 50 + j*68 + (r() - .5)*16; if(y > h - 150) break;
			for(let i = 0; i < 5; i++){ if(r() < .18) continue; const cx = 34 + i*76 + (j % 2)*38 + (r() - .5)*14, rad = 13 + r()*4;
				x.fillStyle = "#2a1416"; x.beginPath(); x.arc(cx, y, rad, 0, 7); x.fill(); x.fillStyle = "rgba(0,0,0,.4)"; x.beginPath(); x.arc(cx + 2, y + 3, rad*.85, 0, 7); x.fill(); } }
	});
	function mulberryLocal(a){ return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; }; }
	const M = (map, o = {}) => new THREE.MeshStandardMaterial({ map, roughness:.55, metalness:0, ...o });
	const mGreen = M(greenGlass, { roughness:.18, metalness:.35, emissive:"#ffd9a0", emissiveIntensity:0, emissiveMap:greenGlass });
	const mDark = M(darkGlass, { roughness:.22, metalness:.1, emissive:"#ffd391", emissiveIntensity:0, emissiveMap:darkGlass });
	const mWing = M(wingGlass, { roughness:.25, metalness:.25, emissive:"#ffe2b0", emissiveIntensity:0, emissiveMap:wingGlass });
	const mLouvre = M(louvres, { roughness:.8 }), mClad = M(cladding, { roughness:.75 }), mRed = M(terrazzo, { roughness:.7 });
	const cornice = std("#dfe2e3", { flatShading:false }), roofM = std("#8e9195"), black = std("#16181d", { roughness:.5 });

	// ---------- les façades, côté par côté ----------
	// rue = côté le plus à l'est, tourné vers l'est ; square = côtés tournés vers -z (vers l'Hôtel Académique) ; le reste : bardage
	// normale vers l'extérieur : vérifiée en sortant un peu du milieu de chaque côté (l'emprise peut tourner dans un sens ou l'autre)
	const edges = pts.map((a, i) => { const b = pts[(i+1)%pts.length], dx = b[0]-a[0], dz = b[1]-a[1], len = Math.hypot(dx, dz); return { a, b, len, n:[dz/len, -dx/len], m:[(a[0]+b[0])/2, (a[1]+b[1])/2] }; }).filter(e => e.len > .05);
	const flip = edges.filter(e => e.len > 1).reduce((s, e) => s + (pointInPoly(e.m[0] + e.n[0]*.15, e.m[1] + e.n[1]*.15, pts) ? 1 : -1), 0) > 0;
	if(flip) edges.forEach(e => { e.n = [-e.n[0], -e.n[1]]; });
	const xMax = Math.max(...pts.map(p => p[0]));
	// façade sur rue : la plus longue arête tournée vers l'est, et les arêtes alignées sur elle (pas les petits décrochements)
	const main = edges.filter(e => e.n[0] > .75 && e.m[0] > xMax - 9).reduce((s, e) => e.len > s.len ? e : s, { len:0 });
	const lineDist = e => Math.abs((e.m[0] - main.a[0])*main.n[0] + (e.m[1] - main.a[1])*main.n[1]);
	const street = edges.filter(e => e.n[0]*main.n[0] + e.n[1]*main.n[1] > .97 && lineDist(e) < .6);
	const cz = pts.reduce((s, p) => s + p[1], 0)/pts.length;
	const se = street.reduce((s, e) => [e.a, e.b].reduce((q, p) => p[1] < q[1] ? p : q, s), [0, 1e9]);       // l'angle de la rue côté square
	// l'arrondi de l'angle : trois points de l'emprise pour le cercle du mur rouge
	const arc = pts.filter(p => Math.hypot(p[0] - se[0], p[1] - se[1]) < 5.2 && p[1] <= se[1] + 1.4);
	const circle = (A, B, C) => { const d = 2*(A[0]*(B[1]-C[1]) + B[0]*(C[1]-A[1]) + C[0]*(A[1]-B[1])); if(Math.abs(d) < 1e-6) return null;
		const ux = ((A[0]**2 + A[1]**2)*(B[1]-C[1]) + (B[0]**2 + B[1]**2)*(C[1]-A[1]) + (C[0]**2 + C[1]**2)*(A[1]-B[1]))/d;
		const uz = ((A[0]**2 + A[1]**2)*(C[0]-B[0]) + (B[0]**2 + B[1]**2)*(A[0]-C[0]) + (C[0]**2 + C[1]**2)*(B[0]-A[0]))/d; return [ux, uz, Math.hypot(A[0]-ux, A[1]-uz)]; };
	arc.sort((p, q) => q[0] - p[0]);
	let C0 = arc.length >= 3 ? circle(arc[0], arc[Math.floor(arc.length/2)], arc[arc.length - 1]) : null;
	if(!C0 || C0[2] > 9 || C0[2] < 1.2) C0 = [se[0] - 2.4, se[1] + 2.4, 3.2];
	const arcEndX = arc.length ? Math.min(...arc.map(p => p[0])) : se[0] - 4;
	const kindOf = e => {
		if(street.includes(e)) return "rue";
		if(Math.hypot(e.m[0] - C0[0], e.m[1] - C0[1]) < C0[2] + .6) return "angle";
		const square = e.m[1] < cz;                     // côté du square Robert Schuman (vers l'Hôtel Académique)
		if(square && e.n[1] < -.55 && e.m[0] > arcEndX - 8.5) return "lanterne";
		if(square && e.n[1] < -.55 && e.m[0] > arcEndX - 12) return "entree";
		if(square && e.n[1] < -.4) return "aile";
		return "dos";
	};
	const buckets = new Map();
	const bucket = m => { if(!buckets.has(m)) buckets.set(m, { pos:[], nor:[], uv:[] }); return buckets.get(m); };
	const quad = (m, e, y0, y1, u0, modW, floorH, off = 0) => {
		const B = bucket(m), [ax, az] = [e.a[0] + e.n[0]*off, e.a[1] + e.n[1]*off], [bx, bz] = [e.b[0] + e.n[0]*off, e.b[1] + e.n[1]*off];
		const U0 = u0/modW, U1 = (u0 + e.len)/modW, V0 = y0/floorH, V1 = y1/floorH;
		let v = [[ax, y0, az, U0, V0], [bx, y0, bz, U1, V0], [bx, y1, bz, U1, V1], [ax, y0, az, U0, V0], [bx, y1, bz, U1, V1], [ax, y1, az, U0, V1]];
		if(-(bz - az)*e.n[0] + (bx - ax)*e.n[1] < 0) v = [v[0], v[2], v[1], v[3], v[5], v[4]];      // face avant tournée vers l'extérieur
		for(const [x, y, z, u, w] of v){ B.pos.push(x, y, z); B.nor.push(e.n[0], 0, e.n[1]); B.uv.push(u, w); }
	};
	let run = 0;
	for(const e of edges){
		const k = kindOf(e), mod = 1.5*.4;            // module de façade : 1,5 m réel à l'échelle de la carte
		if(k === "rue"){ quad(mDark, e, 0, GF, run, mod*2, FHm, -.12); quad(mGreen, e, GF, H, run, mod*2, FHm); }
		else if(k === "lanterne"){ quad(mDark, e, 0, H + .5, run, mod*2, FHm); }
		else if(k === "entree"){ quad(mDark, e, 0, GF, run, mod*2, FHm, -.1); quad(mClad, e, GF, H + .5, run, mod*3, FHm); }
		else if(k === "aile"){ quad(mWing, e, 0, H - 2*FHm, run, mod*2, FHm); quad(mLouvre, e, H - 2*FHm, H, run, mod*2, FHm); }
		else if(k === "angle"){ quad(mDark, e, 0, H, run, mod*2, FHm, -.05); }
		else { quad(mClad, e, 0, H, run, mod*3, FHm); }
		// corniche claire au sommet (la lanterne et le volume d'entrée montent un peu plus haut)
		const top = k === "lanterne" || k === "entree" ? H + .5 : H;
		quad(cornice, e, top, top + .22, 0, 1, 1, .02);
		run += e.len;
	}
	for(const [m, B] of buckets){
		const g = new THREE.BufferGeometry();
		g.setAttribute("position", new THREE.Float32BufferAttribute(B.pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(B.nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(B.uv, 2));
		const me = new THREE.Mesh(g, m); me.castShadow = me.receiveShadow = true; root.add(me);
	}
	// toit plat gravillonné, édicules techniques
	{
		const shape = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1])));
		const g = new THREE.ShapeGeometry(shape).rotateX(-Math.PI/2);
		const roof = new THREE.Mesh(g, roofM); roof.position.y = H + .02; roof.receiveShadow = true; root.add(roof);
		snowRoofs.push(roofM);
		const cx = pts.reduce((a, p) => a + p[0], 0)/pts.length, cz = pts.reduce((a, p) => a + p[1], 0)/pts.length;
		for(const [dx, dz, w, d] of [[-6, 1, 2.2, 1.4], [4, -1, 1.6, 1.2], [-14, 2, 1.8, 1.8]]){
			if(!pointInPoly(cx + dx, cz + dz, pts)) continue;
			box(root, w, .7, d, std("#c9c7c1"), cx + dx, H, cz + dz);
		}
	}

	// ---------- le grand mur rouge courbe ----------
	{
		const [ox, oz, r0] = C0, th = .28, N = 18;
		// ouverture de l'arc : du bout de la façade sur rue au départ du square, vue depuis le centre du cercle
		const angOf = p => Math.atan2(p[1] - oz, p[0] - ox);
		let a0 = angOf(se), a1 = angOf(arc.length ? arc[arc.length - 1] : [se[0] - 4, se[1]]);
		while(a1 - a0 > Math.PI) a1 -= 2*Math.PI; while(a0 - a1 > Math.PI) a1 += 2*Math.PI;
		// le mur déborde un peu de chaque côté de l'arrondi, comme sur les photos
		// une voile étroite, centrée sur l'angle (environ les deux tiers de l'arrondi), qui dépasse nettement du toit
		const mid = (a0 + a1)/2, half = .36*(a1 - a0); a0 = mid - half; a1 = mid + half;
		const Htop = H + 3.1, Hlow = H + 1.5;               // sommet arrondi, plus haut côté rue
		const pos = [], uv = [], idx = [];
		const ring = (r, out) => { const base = pos.length/3;
			for(let i = 0; i <= N; i++){ const t = i/N, a = a0 + (a1 - a0)*t, x = ox + Math.cos(a)*r, z = oz + Math.sin(a)*r, ht = Hlow + (Htop - Hlow)*Math.sin(t*Math.PI*.5 + Math.PI*.15)*1.05;
				pos.push(x, 0, z, x, ht, z); uv.push(t, 0, t, ht/Htop); }
			for(let i = 0; i < N; i++){ const p = base + i*2; out ? idx.push(p, p + 2, p + 1, p + 1, p + 2, p + 3) : idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); }
			return base; };
		const bo = ring(r0 + th, true), bi = ring(r0, false);
		// dessus et chants
		for(let i = 0; i < N; i++){ const po = bo + i*2 + 1, pi = bi + i*2 + 1; idx.push(po, pi, po + 2, pi, pi + 2, po + 2); }
		for(const [o, ii] of [[bo, bi], [bo + N*2, bi + N*2]]) idx.push(o, ii, o + 1, ii, ii + 1, o + 1);
		const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
		const wall = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map:terrazzo, roughness:.7, side:THREE.DoubleSide })); wall.castShadow = wall.receiveShadow = true; root.add(wall);
		// le totem noir de la bibliothèque, au pied du mur, tourné vers l'angle des rues
		const am = (a0 + a1)/2, tx = ox + Math.cos(am)*(r0 + th + .14), tz = oz + Math.sin(am)*(r0 + th + .14);
		const sign = (() => { const c = document.createElement("canvas"); c.width = 128; c.height = 256; const x = c.getContext("2d");
			x.fillStyle = "#1b1d22"; x.fillRect(0, 0, 128, 256); x.fillStyle = "#f2f2f2"; x.textAlign = "center";
			x.font = "600 13px Arial, sans-serif"; x.fillText("BIBLIOTHÈQUE", 64, 40); x.fillText("UNIVERSITAIRE", 64, 58); x.font = "700 24px Arial, sans-serif"; x.fillText("VAUBAN", 64, 88);
			x.fillStyle = "#f2f2f2"; x.beginPath(); x.moveTo(52, 104); x.lineTo(76, 104); x.lineTo(76, 120); x.quadraticCurveTo(64, 132, 52, 120); x.closePath(); x.fill();
			x.font = "600 9px Arial, sans-serif"; x.fillText("UNIVERSITÉ", 64, 148); x.fillText("CATHOLIQUE", 64, 160); x.fillText("DE LILLE", 64, 172);
			const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
		const totem = new THREE.Mesh(BOXC, [black, black, black, black, new THREE.MeshStandardMaterial({ map:sign, roughness:.5 }), black]);
		// grand panneau noir plaqué au pied du mur, comme sur la façade
		totem.scale.set(1.25, 2.5, .12); totem.position.set(tx, .55 + 1.25, tz); totem.rotation.y = Math.atan2(Math.cos(am), Math.sin(am)); totem.castShadow = true; root.add(totem);
		const foot = box(root, .5, .55, .25, black, tx, 0, tz); foot.rotation.y = totem.rotation.y;
	}

	// ---------- devant l'aile : bouleaux du square Robert Schuman ----------
	{
		const birch = std("#ece9e2"), mark = std("#2a2a2a"), leaf = std("#e3c45c");
		const wing = edges.filter(e => kindOf(e) === "aile" && e.len > 3);
		let n = 0;
		for(const e of wing) for(const t of [.3, .7]){
			if(n >= 4) break;
			const x = e.a[0] + (e.b[0] - e.a[0])*t + e.n[0]*2.2, z = e.a[1] + (e.b[1] - e.a[1])*t + e.n[1]*2.2;
			cyl(root, .09, .12, 4.2, birch, x, 0, z, 6);
			for(const y of [.8, 1.7, 2.6]) box(root, .2, .05, .2, mark, x, y, z);
			for(let k = 0; k < 4; k++) mesh(cached("buLeaf", () => new THREE.IcosahedronGeometry(.55, 0)), leaf, root, x + Math.sin(k*1.9)*.45, 3.5 + k*.35, z + Math.cos(k*1.9)*.45);
			n++;
		}
	}

	buGlass = [mGreen, mDark, mWing];
	if(/[?&]debug/.test(location.search)) window.__buDebug = { se, arc, C0, flip, kinds:edges.map(e => [kindOf(e), e.m.map(v => +v.toFixed(1)), e.n.map(v => +v.toFixed(2))]) };
	// l'ancien bloc générique d'OpenStreetMap laisse la place
	city.pois.bu.group.visible = false;
	city.pois.bu.H = H + 1;
	city.pois.bu.mats = [mGreen, mWing, mLouvre, mClad, mRed];
	register(root, "bu");
}

/* =====================================================================
   Bâtiment Rizomm (41 rue du Port), d'après les photos : rénové de 2016 à 2018.
   Socle sombre (brique noire, piliers de pierre claire, grandes vitrines), quatre étages habillés de lames
   horizontales de toutes les teintes (gris, argent, beige, brun, blanc) où s'ouvrent des fenêtres, certaines
   cadrées de jaune d'or ; au-dessus, le grand toit brisé noir entièrement couvert de panneaux solaires,
   percé de deux rangs de fenêtres de toit. Emprise réelle (OpenStreetMap), hauteurs de l'IGN (15,8 m + 7,3 m).
   ===================================================================== */
let rizommGlass = null;
function buildRizomm(){
	const P = MAP.pois.rizomm, rec = P && MAP.buildings[P.i];
	if(!rec || !city.pois.rizomm) return;
	const f = rec[4]; let pts = []; for(let k=0;k<f.length;k+=2) pts.push([f[k], f[k+1]]);
	// contour simplifié : les segments de moins de 1,6 m et les angles presque plats du relevé retournaient des pentes
	// du toit (trous entre façade et toit) ; on retire à chaque fois le sommet qui change le moins la surface
	for(;;){
		const n = pts.length; if(n <= 4) break;
		let best = -1, bestA = Infinity;
		for(let i = 0; i < n; i++){
			const a = pts[(i+n-1)%n], b = pts[i], c = pts[(i+1)%n], ux = b[0]-a[0], uz = b[1]-a[1], vx = c[0]-b[0], vz = c[1]-b[1];
			const turn = Math.abs(Math.atan2(ux*vz - uz*vx, ux*vx + uz*vz));
			if(Math.min(Math.hypot(ux, uz), Math.hypot(vx, vz)) >= 1.6 && turn >= .14) continue;
			const A = Math.abs(ux*(c[1]-a[1]) - uz*(c[0]-a[0])); if(A < bestA){ bestA = A; best = i; }
		}
		if(best < 0) break; pts.splice(best, 1);
	}
	const FHm = MAP.fh || 1.64, GF = FHm*1.15, H = GF + 4*FHm, RH = 3.9, IN = 2.1;       // socle un peu plus haut, 4 étages, toit de 7,3 m
	const root = new THREE.Group(); scene.add(root);
	const rnd = (a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; })(41);
	const tex = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
		const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

	// lames horizontales : deux étages de haut, huit modules de large ; fenêtres sombres, quelques cadres jaune d'or
	// teintes tirées au sort, les claires (argent, gris perle, beige) bien plus fréquentes que les foncées
	// palette resserrée (plus de lames presque noires) : de près, l'écart clair-sombre faisait vibrer la façade
	const LAMES = [["#e4e2dd", 5], ["#d6d4cf", 5], ["#c7c5c1", 4], ["#b7b5b0", 3], ["#cdc3b4", 3], ["#b3a899", 2], ["#a2a4a7", 2], ["#eeede9", 2]];
	const tot = LAMES.reduce((s, [, w]) => s + w, 0), lame = () => { let r = rnd()*tot; for(const [c, w] of LAMES){ r -= w; if(r < 0) return c; } return LAMES[0][0]; };
	const slats = tex(512, 256, (x, w, h) => {
		x.fillStyle = "#8d8c89"; x.fillRect(0, 0, w, h);          // joints gris moyen, plus noirs
		const row = 10;
		for(let y = 0; y < h; y += row){ let px = -rnd()*60; while(px < w){ const L = 40 + rnd()*130; x.fillStyle = lame(); x.fillRect(Math.max(0, px), y + 1, Math.min(L, w - px) - 2, row - 2); px += L; } }
		// montants verticaux fins
		x.fillStyle = "rgba(30,32,36,.25)"; for(let px = 0; px < w; px += 64) x.fillRect(px, 0, 2, h);
		// fenêtres : une par module et par étage, pas partout
		for(let fl = 0; fl < 2; fl++) for(let m = 0; m < 8; m++){
			if(rnd() < .42) continue;
			const wx = m*64 + 14, wy = fl*128 + 30, ww = 34 + rnd()*12, wh = 66;
			const gold = rnd() < .22;
			if(gold){ x.fillStyle = "#d9a83a"; x.fillRect(wx - 7, wy - 7, ww + 14, wh + 14); }
			const g = x.createLinearGradient(wx, wy, wx + ww, wy + wh); g.addColorStop(0, "#5d7288"); g.addColorStop(1, "#1f2a36"); x.fillStyle = g; x.fillRect(wx, wy, ww, wh);
			x.fillStyle = "rgba(255,255,255,.18)"; x.fillRect(wx + 3, wy + 3, 6, wh - 6);
			x.fillStyle = "#25282d"; x.fillRect(wx + ww/2 - 1, wy, 2, wh);
		}
	});
	// socle : brique sombre, piliers de pierre claire, vitrines
	const base = tex(256, 128, (x, w, h) => {
		x.fillStyle = "#2b2a2e"; x.fillRect(0, 0, w, h);
		x.fillStyle = "#34333a"; for(let y = 0; y < h; y += 8) for(let px = (y/8 % 2)*10; px < w; px += 20) x.fillRect(px, y, 18, 6);
		for(const px of [0, 128]){ x.fillStyle = "#cfc6b4"; x.fillRect(px, 0, 22, h); x.fillStyle = "rgba(0,0,0,.12)"; x.fillRect(px + 18, 0, 4, h); }
		for(const px of [30, 158]){ const g = x.createLinearGradient(0, 16, 0, h); g.addColorStop(0, "#8ea3b2"); g.addColorStop(1, "#3f4f5c"); x.fillStyle = g; x.fillRect(px, 16, 90, h - 24); x.fillStyle = "#1c1f24"; x.fillRect(px + 44, 16, 3, h - 24); }
		x.fillStyle = "#c9a640"; x.fillRect(0, 0, w, 4);
	});
	// toit : panneaux solaires noirs (comme en vrai) en rangées, cadres anthracite, cellules à peine visibles ; quelques fenêtres de toit
	const pv = (x, px, py, pw, ph) => {
		// bleu ardoise mat plutôt que noir : vu du ciel, le champ de panneaux faisait une tache noire quadrillée
		x.fillStyle = "#6c7480"; x.fillRect(px, py, pw, ph);
		const g = x.createLinearGradient(px, py, px + pw, py + ph); g.addColorStop(0, "#56647a"); g.addColorStop(.55, "#4a576c"); g.addColorStop(1, "#435064");
		x.fillStyle = g; x.fillRect(px + 2, py + 2, pw - 4, ph - 4);
		x.fillStyle = "rgba(200,210,225,.06)";
		for(let k = 1; k < 4; k++) x.fillRect(px + 2 + k*(pw - 4)/4, py + 2, 1, ph - 4);
		for(let k = 1; k < 6; k++) x.fillRect(px + 2, py + 2 + k*(ph - 4)/6, pw - 4, 1);
		x.fillStyle = "rgba(255,255,255,.07)"; x.beginPath(); x.moveTo(px + 2, py + 2); x.lineTo(px + pw*.6, py + 2); x.lineTo(px + 2, py + ph*.5); x.fill();
	};
	const solar = tex(256, 256, (x, w, h) => {
		x.fillStyle = "#3c4048"; x.fillRect(0, 0, w, h);
		for(let px = 0; px < w; px += 32) for(let y = 0; y < h; y += 52) pv(x, px + 1, y + 1, 30, 49);
		for(const [px, y] of [[48, 78], [176, 78], [112, 182]]){ x.fillStyle = "#d5dbe1"; x.fillRect(px - 13, y - 18, 26, 36); x.fillStyle = "#6f8aa3"; x.fillRect(px - 10, y - 15, 20, 30); }
	});
	const pvTex = tex(64, 104, (x, w, h) => pv(x, 0, 0, w, h));
	const gravel = tex(128, 128, (x, w, h) => { x.fillStyle = "#b9b7b1"; x.fillRect(0, 0, w, h); for(let k = 0; k < 900; k++){ const v = 150 + rnd()*80 | 0; x.fillStyle = `rgb(${v},${v - 2},${v - 6})`; x.fillRect(rnd()*w, rnd()*h, 2, 2); } });
	const mSlats = new THREE.MeshStandardMaterial({ map:slats, roughness:.55, metalness:.25, emissive:"#ffd9a0", emissiveIntensity:0, emissiveMap:slats });
	const mBase = new THREE.MeshStandardMaterial({ map:base, roughness:.7, emissive:"#ffe0b0", emissiveIntensity:0, emissiveMap:base });
	const mRoof = new THREE.MeshStandardMaterial({ map:solar, roughness:.3, metalness:.2, envMapIntensity:1.2 });
	const zinc = std("#9aa2ab", { metalness:.45, roughness:.4, flatShading:false });

	// ---------- côtés de l'emprise, normales vers l'extérieur ----------
	const edges = pts.map((a, i) => { const b = pts[(i+1)%pts.length], dx = b[0]-a[0], dz = b[1]-a[1], len = Math.hypot(dx, dz); return { a, b, len, n:[dz/len, -dx/len] }; }).filter(e => e.len > .05);
	const flip = edges.filter(e => e.len > 1).reduce((s, e) => { const mx = (e.a[0] + e.b[0])/2, mz = (e.a[1] + e.b[1])/2; return s + (pointInPoly(mx + e.n[0]*.15, mz + e.n[1]*.15, pts) ? 1 : -1); }, 0) > 0;
	if(flip) edges.forEach(e => { e.n = [-e.n[0], -e.n[1]]; });
	const buckets = new Map(), bucket = m => { if(!buckets.has(m)) buckets.set(m, { pos:[], nor:[], uv:[] }); return buckets.get(m); };
	// quadrilatère quelconque (a0, b0 en bas ; b1, a1 en haut), face avant vers n
	const quad4 = (m, A0, B0, B1, A1, n, uv) => {
		const B = bucket(m); let v = [[A0, uv[0]], [B0, uv[1]], [B1, uv[2]], [A0, uv[0]], [B1, uv[2]], [A1, uv[3]]];
		const e1 = [B0[0]-A0[0], B0[1]-A0[1], B0[2]-A0[2]], e2 = [B1[0]-A0[0], B1[1]-A0[1], B1[2]-A0[2]];
		const cr = [e1[1]*e2[2] - e1[2]*e2[1], e1[2]*e2[0] - e1[0]*e2[2], e1[0]*e2[1] - e1[1]*e2[0]];
		if(cr[0]*n[0] + cr[1]*n[1] + cr[2]*n[2] < 0) v = [v[0], v[2], v[1], v[3], v[5], v[4]];
		for(const [p, t] of v){ B.pos.push(...p); B.nor.push(...n); B.uv.push(...t); }
	};
	const MOD = 8*1.35*.4;                 // largeur de la texture des lames : huit modules de 1,35 m réels
	let run = 0;
	for(const e of edges){
		const [ax, az] = e.a, [bx, bz] = e.b, n3 = [e.n[0], 0, e.n[1]], u0 = run/MOD, u1 = (run + e.len)/MOD;
		quad4(mBase, [ax - e.n[0]*.12, 0, az - e.n[1]*.12], [bx - e.n[0]*.12, 0, bz - e.n[1]*.12], [bx - e.n[0]*.12, GF, bz - e.n[1]*.12], [ax - e.n[0]*.12, GF, az - e.n[1]*.12], n3, [[u0*2, 0], [u1*2, 0], [u1*2, 1], [u0*2, 1]]);
		quad4(mSlats, [ax, GF, az], [bx, GF, bz], [bx, H, bz], [ax, H, az], n3, [[u0, 0], [u1, 0], [u1, 2], [u0, 2]]);
		run += e.len;
	}
	// ---------- toit brisé : chaque pente monte du bord de la façade vers le contour rentré ----------
	const mit = [], inner = pts.map((b, i) => {
		const n = pts.length, a = pts[(i+n-1)%n], c = pts[(i+1)%n];
		const l1 = Math.hypot(b[0]-a[0], b[1]-a[1]) || 1, l2 = Math.hypot(c[0]-b[0], c[1]-b[1]) || 1;
		let n1 = [(b[1]-a[1])/l1, -(b[0]-a[0])/l1], n2 = [(c[1]-b[1])/l2, -(c[0]-b[0])/l2];
		if(flip){ n1 = [-n1[0], -n1[1]]; n2 = [-n2[0], -n2[1]]; }
		const k = Math.max(.45, 1 + n1[0]*n2[0] + n1[1]*n2[1]);
		return [(n1[0] + n2[0])/k, (n1[1] + n2[1])/k];                  // décalage en onglet, vers l'extérieur
	}).map((m, i) => (mit[i] = m, [pts[i][0] - IN*m[0], pts[i][1] - IN*m[1]]));
	const idx = new Map(pts.map((p, i) => [p, i]));
	for(const e of edges){
		const ia = idx.get(e.a), ib = idx.get(e.b), A1 = inner[ia], B1 = inner[ib];
		const nr = [e.n[0]*RH, IN, e.n[1]*RH], L = Math.hypot(...nr), n3 = [nr[0]/L, nr[1]/L, nr[2]/L];
		const s = Math.hypot(IN, RH)/(8*.4*1.35/2), u = e.len/(4*.4*1.35);
		// bandeau de zinc entre façade et toit, raccordé en onglet aux angles ; le pied de la pente part de son haut
		const Za = [e.a[0] + mit[ia][0]*.06, e.a[1] + mit[ia][1]*.06], Zb = [e.b[0] + mit[ib][0]*.06, e.b[1] + mit[ib][1]*.06];
		quad4(zinc, [Za[0], H - .05, Za[1]], [Zb[0], H - .05, Zb[1]], [Zb[0], H + .25, Zb[1]], [Za[0], H + .25, Za[1]], [e.n[0], 0, e.n[1]], [[0, 0], [1, 0], [1, 1], [0, 1]]);
		quad4(mRoof, [Za[0], H + .25, Za[1]], [Zb[0], H + .25, Zb[1]], [B1[0], H + RH, B1[1]], [A1[0], H + RH, A1[1]], n3, [[0, 0], [u, 0], [u, s], [0, s]]);
	}
	for(const [m, B] of buckets){
		const g = new THREE.BufferGeometry();
		g.setAttribute("position", new THREE.Float32BufferAttribute(B.pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(B.nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(B.uv, 2));
		const me = new THREE.Mesh(g, m); me.castShadow = me.receiveShadow = true; root.add(me);
	}
	// le haut du toit, plat (gravier clair), couvert de rangées de panneaux solaires inclinés vers le sud
	{
		const g = new THREE.ShapeGeometry(new THREE.Shape(inner.map(p => new THREE.Vector2(p[0], -p[1])))).rotateX(-Math.PI/2);
		const uv = g.attributes.uv; for(let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k)/3, uv.getY(k)/3);
		const top = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map:gravel, roughness:.95 })); top.position.y = H + RH; top.receiveShadow = true; root.add(top);
		snowRoofs.push(top.material);
		const xs = inner.map(p => p[0]), zs = inner.map(p => p[1]), list = [];
		for(let z = Math.min(...zs) + 1; z < Math.max(...zs) - .6; z += 1.5) for(let x = Math.min(...xs) + .7; x < Math.max(...xs) - .5; x += .62)
			if([[-.35, -.5], [.35, -.5], [-.35, .5], [.35, .5]].every(([a, b]) => pointInPoly(x + a, z + b, inner))) list.push([x, z]);
		const panel = new THREE.InstancedMesh(new THREE.BoxGeometry(.58, .04, 1, 1, 1, 1).rotateX(.3).translate(0, .3, 0), new THREE.MeshStandardMaterial({ map:pvTex, roughness:.3, metalness:.2 }), Math.max(1, list.length));
		const d = new THREE.Object3D();
		list.forEach(([x, z], k) => { d.position.set(x, H + RH, z); d.updateMatrix(); panel.setMatrixAt(k, d.matrix); });
		panel.count = list.length; panel.castShadow = true; panel.receiveShadow = true; root.add(panel);
		const legs = new THREE.InstancedMesh(new THREE.BoxGeometry(.5, .3, .06).translate(0, .15, -.42), std("#9aa2ab", { metalness:.5 }), Math.max(1, list.length));
		list.forEach(([x, z], k) => { d.position.set(x, H + RH, z); d.updateMatrix(); legs.setMatrixAt(k, d.matrix); });
		legs.count = list.length; root.add(legs);
	}
	rizommGlass = [mSlats, mBase];
	// l'ancien bloc générique d'OpenStreetMap laisse la place
	city.pois.rizomm.group.visible = false;
	city.pois.rizomm.H = H + RH;
	city.pois.rizomm.mats = [mSlats, mBase, mRoof];
	register(root, "rizomm");
}

buildHA(); buildFalise(); buildWenov(); buildCitadelle(); buildKiosque(); buildRameau(); buildBU(); buildRizomm();
const monuments = buildMonuments(scene, MAP);
const landmarks = buildLandmarks(scene, MAP, { inBuilding:city.inBuilding, inHand:city.inHand, roadGap:city.roadGap, home:[0, 14] });
let horizon = null, farWood = null;          // le lointain arrive après le campus (js/vauban_far.js), voir loadFar
WB.build(scene, glassLit, glassDark, frameMat);
scene.updateMatrixWorld(true);

/* repères des lieux (épingles, cibles, caméras) */
{
	const hp = HAG.localToWorld(V(0, 27, -12)), ht = HAG.localToWorld(V(0, 6, -4));
	Object.assign(PLACES.ha, { pin:hp.toArray(), target:ht.toArray(), cam:[ht.x + 16, 30, ht.z + 46] });
	const Fm = MAP.falise;
	Object.assign(PLACES.falise, { pin:[Fm.x, 19, Fm.z], target:[Fm.x, 4, Fm.z + 6], cam:[Fm.x + 20, 40, Fm.z + 56] });
	const cp = LIFE.chapelle.anchor.localToWorld(V(0, 13, 0));
	Object.assign(LIFE.chapelle, { pin:cp.toArray(), target:[cp.x, 4, cp.z], cam:[cp.x + 12, 24, cp.z + 34] });
	for(const id of ["rizomm","bu","resto","all","maison","sport","residence","rameau","jardin"]){
		const p = MAP.pois[id]; if(!p || !LIFE[id]) continue;
		const top = city.pois[id] ? city.pois[id].H : 1;
		Object.assign(LIFE[id], { pin:[p.x, top + 4, p.z], target:[p.x, 2, p.z], cam:[p.x + 14, top + 24, p.z + 36] });
		if(city.pois[id]) register(city.pois[id].group, id);
	}
	// station de terrain de la « Mission Jardin » : une petite tente de biologiste dans le jardin botanique
	if(MAP.pois.jardin && GAME_AT.jardin){
		const j = MAP.pois.jardin, sx = j.x + 5, sz = j.z + 4, st = new THREE.Group();
		st.position.set(sx, 0, sz);
		const wood = std("#8a5a3c"), green = std("#2f6b45");
		for(const [dx, dz] of [[-1.3,-1],[1.3,-1],[-1.3,1],[1.3,1]]) cyl(st, .06, .06, 2.2, wood, dx, 0, dz, 6);
		const roof = mesh(new THREE.ConeGeometry(2.1, 1.1, 4).rotateY(Math.PI/4).translate(0, .55, 0), green, st, 0, 2.2, 0); roof.scale.set(1.05, 1, .8);
		box(st, 2.4, .08, 1.2, std("#f4f1e6"), 0, .9, 0);
		for(const dx of [-1, 1]) box(st, .08, .9, 1, wood, dx, 0, 0);
		mesh(new THREE.TorusGeometry(.22, .05, 6, 16), std("#d9a441"), st, .5, 1.25, 0).rotation.x = -.6;
		box(st, .6, .25, .4, std("#dfeee0"), -.5, .98, 0);
		const sci = makeStudent(st); sci.g.position.set(.2, 0, 1.4); sci.g.scale.setScalar(.9); extraCrowd.push(sci.g);
		scene.add(st);
	}
	const [cx, cz] = MAP.citadelle;
	Object.assign(LIFE.citadelle, { pin:[cx, 18, cz], target:[cx, 2, cz], cam:[cx + 40, 70, cz + 95] });
}

/* =====================================================================
   Végétation
   ===================================================================== */
// un arbre du jardin ne pousse jamais dans un bâtiment voisin (emprises OpenStreetMap)
const inOsmBuilding = (x, z) => MAP.buildings.some(r => { const f = r[4], p = []; for(let k=0;k<f.length;k+=2) p.push([f[k], f[k+1]]); return pointInPoly(x, z, p); });
// aucun feuillage ne traverse un mur : un arbre trop près d'une façade est réduit, collé à elle il est retiré ;
// la cour d'honneur et le jardin de Michel Falise ont leurs propres plantations
const trees = [...city.trees, ...city.parkTrees, ...gardenTrees.filter(t => !inOsmBuilding(t.x, t.z))].filter(t => {
	if(city.inHand(t.x, t.z)) return false;
	if(clearings.some(([x, z, r]) => Math.hypot(t.x - x, t.z - z) < r)) return false;
	const r = 2.3*t.s; let d = 0;
	while(d < r && !city.inBuilding(t.x, t.z, d + .25)) d += .25;
	if(d >= r) return true;
	if(d < .75) return false;
	t.s = Math.min(t.s, (d + .35)/2.3); return t.s >= .5;
});
const decid = trees.filter(t => t.k === "d"), conif = trees.filter(t => t.k === "c");
trees.forEach(t => { t.c = rng(); });
/* Houppiers en grappes (crownGeo, js/render.js) ; le lointain et la qualité basse gardent une seule boule.
   Tronc avec deux maîtresses branches. */
const simpleCrown = (() => { const g = new THREE.IcosahedronGeometry(1, 0); const N = g.attributes.normal, A = g.attributes.position; for(let i=0;i<A.count;i++){ const l = Math.hypot(A.getX(i), A.getY(i), A.getZ(i)); N.setXYZ(i, A.getX(i)/l, A.getY(i)/l, A.getZ(i)/l); } g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(A.count*3).fill(.9), 3)); return g; })();
const fullCrown = crownGeo(4), midCrown = crownGeo(2);          // qualité haute, moyenne (la basse : simpleCrown)
const trunkGeo = (() => {
	const main = new THREE.CylinderGeometry(.2, .34, 2.6, 6, 1, true).translate(0, 1.3, 0);
	const b1 = new THREE.CylinderGeometry(.07, .13, 1.5, 5, 1, true).translate(0, .75, 0).rotateZ(-.62).translate(0, 1.75, 0);
	const b2 = new THREE.CylinderGeometry(.06, .12, 1.35, 5, 1, true).translate(0, .67, 0).rotateZ(.58).rotateY(2.3).translate(0, 1.95, 0);
	return mergeGeometries([main, b1, b2]);
})();
const simpleTrunk = new THREE.CylinderGeometry(.22, .34, 2.4, 6, 1, true).translate(0, 1.2, 0);
const trunkIM = new THREE.InstancedMesh(trunkGeo, std("#5f4636"), trees.length);
const canopyIM = new THREE.InstancedMesh(fullCrown, std("#ffffff", { vertexColors:true, flatShading:false }), decid.length*2);
const conifIM = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 7).translate(0,.5,0), std("#ffffff"), Math.max(1, conif.length*2));
[trunkIM, canopyIM, conifIM].forEach(m => { m.castShadow = true; m.receiveShadow = true; scene.add(m); });
{
	const d = new THREE.Object3D();
	trees.forEach((t,i) => { d.position.set(t.x,0,t.z); d.rotation.set(0, R(0,6.3), 0); d.scale.setScalar(t.s); d.updateMatrix(); trunkIM.setMatrixAt(i, d.matrix); });
	// trois silhouettes : platane (large et plat), tilleul (ovale, haut), charme ou érable (compact)
	const SP = [[3.5, [2.5,1.65,2.5], 4.6, [1.7,1.2,1.7], 1.1], [3.9, [1.85,2.35,1.85], 5.5, [1.25,1.45,1.25], .6], [3.1, [1.6,1.45,1.6], 4.1, [1.15,1.05,1.15], .8]];
	decid.forEach((t,i) => {
		const s = t.s, h = (Math.sin(t.x*12.9898 + t.z*78.233)*43758.5453) % 1, sp = SP[Math.abs(h) < .4 ? 0 : Math.abs(h) < .75 ? 1 : 2];
		t.sp = sp;
		d.position.set(t.x, sp[0]*s, t.z); d.rotation.set(R(-.12,.12), R(0,6.3), R(-.12,.12)); d.scale.set(sp[1][0]*s, sp[1][1]*s, sp[1][2]*s); d.updateMatrix(); canopyIM.setMatrixAt(i*2, d.matrix);
		d.position.set(t.x + R(-1,1)*sp[4]*s, sp[2]*s, t.z + R(-1,1)*sp[4]*s); d.rotation.set(0, R(0,6.3), 0); d.scale.set(sp[3][0]*s, sp[3][1]*s, sp[3][2]*s); d.updateMatrix(); canopyIM.setMatrixAt(i*2+1, d.matrix);
	});
	conif.forEach((t,i) => {
		const s = t.s;
		d.rotation.set(0, R(0,3), 0);
		d.position.set(t.x, 1.4*s, t.z); d.scale.set(2.2*s, 4*s, 2.2*s); d.updateMatrix(); conifIM.setMatrixAt(i*2, d.matrix);
		d.position.set(t.x, 3.6*s, t.z); d.scale.set(1.5*s, 3.3*s, 1.5*s); d.updateMatrix(); conifIM.setMatrixAt(i*2+1, d.matrix);
	});
	conifIM.count = conif.length*2;
}
// la forêt de la Citadelle et de ses abords : comme le lointain (sans tronc ni ombre), mais visible en qualité basse
citWood = woodGroups(forestTrees.filter(t => !clearings.some(([x, z, r]) => Math.hypot(t.x - x, t.z - z) < r) && !inOsmBuilding(t.x, t.z)), mulberry(31), { low:true, keepLow:true });
/* Le lointain : les vrais bâtiments en miniature et les bois (Bois de Boulogne…) plantés d'après la photo aérienne.
   Chargé une fois le campus affiché ; ses arbres, sans tronc, ne projettent pas d'ombre. */
function nearCanal(x, z, r){
	for(const c of MAP.canals) for(let i=0;i+3<c.length;i+=2){
		const ax = c[i], az = c[i+1], dx = c[i+2] - ax, dz = c[i+3] - az, l2 = dx*dx + dz*dz || 1;
		const k = Math.max(0, Math.min(1, ((x - ax)*dx + (z - az)*dz)/l2));
		if(Math.hypot(x - ax - k*dx, z - az - k*dz) < r) return true;
	}
	return false;
}
/* Bois dessinés en masse (lointain, forêt de la Citadelle) : sans tronc ni ombre portée, découpés en carreaux,
   deux volumes par arbre (le second omis en qualité moyenne). low : hauteur du houppier abaissée (de près, pas de vide sous
   les arbres) ; keepLow : le premier volume reste en qualité basse. */
function woodGroups(list, fr, { low = false, keepLow = false } = {}){
	const d = new THREE.Object3D(), y0 = low ? 2.6 : 3.2, y1 = low ? 4 : 4.6;
	for(const t of list){
		const s = t.s; if(t.c === undefined) t.c = fr();
		if(t.k === "d"){
			d.position.set(t.x, y0*s, t.z); d.rotation.set(fr()*.3, fr()*3, fr()*.3); d.scale.set(2.2*s, 1.9*s, 2.2*s); d.updateMatrix(); t.m0 = d.matrix.clone();
			d.position.set(t.x + (fr() - .5)*2*s, y1*s, t.z + (fr() - .5)*2*s); d.scale.set(1.45*s, 1.35*s, 1.45*s); d.updateMatrix(); t.m1 = d.matrix.clone();
		} else {
			d.rotation.set(0, fr()*3, 0);
			d.position.set(t.x, .6*s, t.z); d.scale.set(2.2*s, 4.6*s, 2.2*s); d.updateMatrix(); t.m0 = d.matrix.clone();
			d.position.set(t.x, 3*s, t.z); d.scale.set(1.5*s, 3.3*s, 1.5*s); d.updateMatrix(); t.m1 = d.matrix.clone();
		}
	}
	const groups = [];
	for(const tile of farTiles(list, t => [t.x, t.z])) for(const [k, src] of [["d", canopyIM], ["c", conifIM]]){
		const trees = tile.filter(t => t.k === k), n = trees.length; if(!n) continue;
		const m = new THREE.InstancedMesh(k === "d" ? simpleCrown : src.geometry, src.material, n*2);
		trees.forEach((t, i) => { m.setMatrixAt(i, t.m0); m.setMatrixAt(n + i, t.m1); });
		fitInstances(m, [keepLow ? n : 0, n, n*2]);
		m.receiveShadow = true; m.castShadow = false;
		scene.add(m);
		groups.push({ m, trees, conifer:k === "c" });
	}
	return { groups, meshes:groups.map(g => g.m) };
}
function buildFarWood(f){
	const [cx, cz] = MAP.citadelle, fr = mulberry(11), list = [];
	for(let i=0;i<f.length;i+=2){
		const x = f[i]/10, z = f[i+1]/10;
		if(inCitadel(x, z) || (LIFE.euratech && Math.hypot(x - LIFE.euratech.x, z - LIFE.euratech.z) < 60)) continue;
		if(nearCanal(x, z, 6.5)) continue;          // pas d'arbre dans la Deûle ni sur son quai
		list.push({ x, z, k: fr() < .22 ? "c" : "d", s:.95 + fr()*.4, c:fr() });
	}
	return woodGroups(list, fr);
}

function paintFar(S){
	const c = new THREE.Color();
	if(horizon) for(const t of horizon.tiles){
		if(!t.base.length) continue;
		t.base.forEach((b, i) => { c.set(S.snowy ? "#dfe6ee" : b); t.roof.setColorAt(i, c); });
		t.roof.instanceColor.needsUpdate = true;
	}
	for(const { m, trees, conifer } of [...(farWood ? farWood.groups : []), ...(citWood ? citWood.groups : [])]){
		const n = trees.length;
		trees.forEach((t, i) => {
			if(conifer){ c.set(S.conifer); m.setColorAt(i, c); c.set(S.snowy ? "#e8eef6" : S.conifer).offsetHSL(0,0,.03); m.setColorAt(n + i, c); }
			else { c.set(S.trees[Math.floor(t.c*S.trees.length)]); m.setColorAt(i, c); c.set(S.trees[Math.floor(((t.c*7.3)%1)*S.trees.length)]); m.setColorAt(n + i, c); }
		});
		m.instanceColor.needsUpdate = true;
	}
}
let farLoading = false;
function loadFar(){
	if(farLoading) return; farLoading = true;
	import("./vauban_far.js?v=ed4f4a85f4").then(({ FAR }) => {
		horizon = buildHorizon(FAR.far);
		farWood = buildFarWood(FAR.ftrees);
		paintFar(season);
		setFarLevel(QUALITY[quality].horizon);
		gradeAll(scene);
		shadowDirty = true;
	}).catch(() => { farLoading = false; });
}
// boules de buis aux angles des pelouses de la cour d'honneur, et un massif d'arbustes près des drapeaux
const bushes = [];
for(const [lx, lz, s] of [[-11.9,-.5,.5],[-4,-.5,.5],[-11.9,7.7,.5],[4,-2.3,.5],[11.9,-2.3,.5],[11.9,7.7,.5],[10.6,2.2,.75],[9.4,3.2,.6],[10.9,3.6,.55]]){
	const p = HAG.localToWorld(V(lx, 0, lz)); bushes.push({ x:p.x, z:p.z, s, c:rng() });
}
const bushIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), std("#ffffff"), bushes.length);
{
	const d = new THREE.Object3D();
	bushes.forEach((b,i) => { d.position.set(b.x, b.s*.55, b.z); d.rotation.set(R(0,1),R(0,3),0); d.scale.set(b.s*1.2, b.s, b.s*1.2); d.updateMatrix(); bushIM.setMatrixAt(i, d.matrix); });
	bushIM.castShadow = true; bushIM.receiveShadow = true; scene.add(bushIM);
}

/* =====================================================================
   Réverbères (un seul nuage de halos)
   ===================================================================== */
const lampSpots = city.lampSpots;
const poleIM = new THREE.InstancedMesh(cached("pole", () => new THREE.CylinderGeometry(.08,.12,3.8,6).translate(0,1.9,0)), std("#2c2a30"), lampSpots.length);
const lampMat = std("#fff3d6", { emissive:"#ffd28a", emissiveIntensity:0, flatShading:false });
const headIM = new THREE.InstancedMesh(new THREE.SphereGeometry(.28, 8, 5), lampMat, lampSpots.length);
const glowTex = (() => {
	const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d");
	const g = x.createRadialGradient(32,32,0,32,32,32); g.addColorStop(0,"rgba(255,215,150,1)"); g.addColorStop(.35,"rgba(255,190,110,.35)"); g.addColorStop(1,"rgba(255,180,90,0)");
	x.fillStyle = g; x.fillRect(0,0,64,64); return new THREE.CanvasTexture(c);
})();
const glowPos = new Float32Array(lampSpots.length*3);
{
	const d = new THREE.Object3D();
	lampSpots.forEach(([x,z],i) => {
		d.position.set(x,0,z); d.updateMatrix(); poleIM.setMatrixAt(i, d.matrix);
		d.position.set(x,3.95,z); d.updateMatrix(); headIM.setMatrixAt(i, d.matrix);
		glowPos.set([x, 3.95, z], i*3);
	});
	poleIM.castShadow = true; scene.add(poleIM, headIM);
}
const glowGeo = new THREE.BufferGeometry(); glowGeo.setAttribute("position", new THREE.BufferAttribute(glowPos, 3));
const glowPts = new THREE.Points(glowGeo, new THREE.PointsMaterial({ map:glowTex, size:4.2, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, sizeAttenuation:true }));
glowPts.visible = false; scene.add(glowPts);
/* la nuit, une flaque de lumière chaude au sol sous chaque réverbère ; étirée et plus vive sur la chaussée mouillée (reflet) */
const poolTex = (() => {
	const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d");
	const g = x.createRadialGradient(64,64,0,64,64,64); g.addColorStop(0,"rgba(255,206,140,.95)"); g.addColorStop(.45,"rgba(255,186,110,.4)"); g.addColorStop(1,"rgba(255,170,90,0)");
	x.fillStyle = g; x.fillRect(0,0,128,128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const poolMat = new THREE.MeshBasicMaterial({ map:poolTex, transparent:true, opacity:0, depthWrite:false, blending:THREE.AdditiveBlending, toneMapped:false, polygonOffset:true, polygonOffsetFactor:-6, polygonOffsetUnits:-12 });
const poolIM = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI/2), poolMat, Math.max(1, lampSpots.length));
let poolWet = false;
function placePools(){
	const d = new THREE.Object3D();
	lampSpots.forEach(([x, z], i) => { d.position.set(x, .12, z); const k = poolWet ? 7.4 : 6.2; d.scale.set(k, 1, k); d.updateMatrix(); poolIM.setMatrixAt(i, d.matrix); });
	poolIM.count = lampSpots.length; poolIM.instanceMatrix.needsUpdate = true;
}
placePools(); poolIM.renderOrder = 4; poolIM.visible = false; scene.add(poolIM);

/* =====================================================================
   Étudiants sur les trottoirs (réseau des rues réelles)
   ===================================================================== */
const WN = []; for(let i=0;i<MAP.walk.n.length;i+=2) WN.push([MAP.walk.n[i], MAP.walk.n[i+1]]);
const WE = []; for(let i=0;i<MAP.walk.e.length;i+=3) WE.push([MAP.walk.e[i], MAP.walk.e[i+1], MAP.walk.e[i+2]]);
// allées de la cour d'honneur, reliées au boulevard
const court = [[0,-3.5],[0,2],[-9,-5],[9,4],[0,9.5]].map(([x,z]) => { const p = HAG.localToWorld(V(x,0,z)); return [p.x, p.z]; });
const c0 = WN.length; WN.push(...court);
for(const [a,b] of [[0,1],[1,2],[1,3],[1,4]]) WE.push([c0+a, c0+b, 2.4]);
{
	let best = 0, bd = 1e9; const g = court[4];
	for(let i=0;i<c0;i++){ const d = Math.hypot(WN[i][0]-g[0], WN[i][1]-g[1]); if(d < bd){ bd = d; best = i; } }
	WE.push([c0+4, best, 1]);
}
const ADJ = WN.map(() => []);
WE.forEach(([a,b,w], k) => { ADJ[a].push([b,w]); ADJ[b].push([a,w]); });
const students = [];
const startNodes = WN.map((_,i) => i).filter(i => ADJ[i].length && Math.hypot(WN[i][0], WN[i][1] + 10) < 75);
for(let i=0; i<34; i++){
	const s = makeStudent(scene);
	const from = i < 8 ? c0 + (i % 4) : pick(startNodes), nb = pick(ADJ[from]);
	Object.assign(s, { from, to:nb[0], w:nb[1], t:rng(), speed:R(1.5,2.2), wait:0, side:rng() < .5 ? -1 : 1, ph:R(0,6), hx:0, hz:-10, range:85 });
	students.push(s);
}
// passants du quartier : autour des deux stations de métro, et sur le chemin entre le campus et chaque station
{
	const around = (x, z, r) => WN.map((_,i) => i).filter(i => ADJ[i].length && Math.hypot(WN[i][0] - x, WN[i][1] - z) < r);
	for(const st of MAP.stations || []){
		for(const [hx, hz, n, range] of [[st.x, st.z, 9, 60], [(st.x + 0)/2, (st.z - 10)/2, 7, 80]]){
			const near = around(hx, hz, 45); if(!near.length) continue;
			for(let i=0; i<n; i++){
				const s = makePerson(scene), from = pick(near), nb = pick(ADJ[from]);
				Object.assign(s, { from, to:nb[0], w:nb[1], t:rng(), speed:R(1.3,2), wait:0, side:rng() < .5 ? -1 : 1, ph:R(0,6), hx, hz, range });
				students.push(s);
			}
		}
	}
}
for(const [lx,lz] of [[-6,-1],[-4.5,7.5],[6,7.5]]){
	for(let k=0;k<2;k++){
		const s = makeStudent(scene), a = k ? Math.PI : 0, p = HAG.localToWorld(V(lx + Math.sin(a)*.75, 0, lz + Math.cos(a)*.75));
		s.g.position.copy(p); s.g.rotation.y = a + Math.PI - MAP.ha.ang;
		Object.assign(s, { chat:true, ph:R(0,6) });
		students.push(s);
	}
}
for(const s of gardenChat) students.push(Object.assign(s, { chat:true, ph:R(0,6) }));
function updateStudents(dt, t){
	for(const s of students){
		if(s.off) continue;
		if(s.chat){ s.body.rotation.z = Math.sin(t*1.3 + s.ph)*.04; s.hat.position.y = 1.62 + Math.max(0, Math.sin(t*2.2 + s.ph))*.04; continue; }
		if(s.wait > 0){ s.wait -= dt; s.body.position.y = .65; continue; }
		const [x1,z1] = WN[s.from], [x2,z2] = WN[s.to];
		const len = Math.hypot(x2-x1, z2-z1) || 1;
		s.t += s.speed*dt/len;
		if(s.t >= 1){
			const nb = ADJ[s.to].filter(([n]) => n !== s.from);
			const next = nb.length && rng() < .9 ? pick(nb) : pick(ADJ[s.to]);
			s.from = s.to; s.to = next[0]; s.w = next[1]; s.t = 0;
			const far = n => Math.hypot(WN[n][0] - s.hx, WN[n][1] - s.hz);
			if(far(s.from) > s.range && rng() < .7){ const back = ADJ[s.from].find(([n]) => far(n) < far(s.from)); if(back){ s.to = back[0]; s.w = back[1]; } }
			if(rng() < .25) s.wait = R(1, 5);
			continue;
		}
		const dx = (x2-x1)/len, dz = (z2-z1)/len, off = s.side*(s.w/2 + .75);
		const x = x1 + (x2-x1)*s.t - dz*off, z = z1 + (z2-z1)*s.t + dx*off;
		s.g.position.set(x, 0, z);
		let diff = Math.atan2(dx, dz) - s.g.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
		s.g.rotation.y += diff*Math.min(1, dt*6);
		const step = t*s.speed*4.2 + s.ph;
		s.body.position.y = .65 + Math.abs(Math.sin(step))*.07;
		s.body.rotation.z = Math.sin(step)*.05;
		s.tassel.rotation.x = Math.sin(step)*.3;
	}
}

/* =====================================================================
   Petites vies : canards, nuages, oiseaux, pigeons, particules, fumée
   ===================================================================== */
const ducks = [];
// la Deûle : les plus longs tronçons (Port de Lille, bras de la Citadelle), parcourus par les péniches et les canards
const canalLen = c => { let L = 0; for(let i=0;i+3<c.length;i+=2) L += Math.hypot(c[i+2]-c[i], c[i+3]-c[i+1]); return L; };
const deule = MAP.canals.filter(c => canalLen(c) > 60).sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
{
	for(let i=0;i<8;i++){
		const c = deule[i % Math.min(3, deule.length)] || [0,0,1,1];
		const g = new THREE.Group();
		const b = new THREE.Mesh(new THREE.SphereGeometry(.45, 10, 8), std(i ? "#8a6a4a" : "#f4f1ea", { flatShading:false })); b.scale.set(1,.65,1.4);
		const h = new THREE.Mesh(new THREE.SphereGeometry(.26, 10, 8), std(i ? "#2f6b4a" : "#f4f1ea", { flatShading:false })); h.position.set(0,.38,.5);
		const k = new THREE.Mesh(BOXC, std("#e8963a")); k.scale.set(.14,.07,.22); k.position.set(0,.34,.78);
		g.add(b,h,k); scene.add(g);
		ducks.push({ g, ph:R(0,6), line:c, k0:R(0,1) });
	}
}
/* Péniches et bateau de promenade : ils suivent le canal à petite vitesse, aller et retour. */
const boats = [];
function along(c, s){
	// point et direction à la distance s le long de la polyligne c
	for(let i=0;i+3<c.length;i+=2){
		const l = Math.hypot(c[i+2]-c[i], c[i+3]-c[i+1]);
		if(s <= l || i + 4 >= c.length){ const f = l ? Math.min(1, s/l) : 0; return [c[i] + (c[i+2]-c[i])*f, c[i+1] + (c[i+3]-c[i+1])*f, Math.atan2(c[i+2]-c[i], c[i+3]-c[i+1])]; }
		s -= l;
	}
	return [c[0], c[1], 0];
}
{
	const hullM = std("#2b2f36"), deckM = std("#7c3a2c"), cabM = std("#eef0ec"), winM = std("#3a4a5f", { roughness:.3 }), tarpM = std("#2f5d4a");
	const make = (L, W, kind) => {
		const g = new THREE.Group();
		box(g, W, .7, L, hullM, 0, -.2, 0);
		box(g, W*.98, .12, L*.98, deckM, 0, .5, 0);
		if(kind === "peniche"){
			box(g, W*.8, .55, L*.62, tarpM, 0, .55, L*.08);               // cale bâchée
			box(g, W*.8, 1.3, L*.16, cabM, 0, .55, -L*.4);                // timonerie à l'arrière
			box(g, W*.82, .35, L*.1, winM, 0, 1.45, -L*.36);
		} else {
			box(g, W*.7, .9, L*.45, cabM, 0, .55, -L*.05);
			box(g, W*.72, .3, L*.4, winM, 0, 1.05, -L*.05);
		}
		g.traverse(o => { if(o.isMesh) o.castShadow = true; });
		g.userData.dynamic = true;          // pas de fusion avec le décor fixe (bakeStatic)
		scene.add(g); return g;
	};
	const plan = [[0, "peniche", 9, 1.6, .5], [0, "peniche", 8, 1.5, .4], [1, "promenade", 3.6, 1.1, .8]];
	for(const [ci, kind, L, W, v] of plan){
		const c = deule[ci]; if(!c) continue;
		const len = canalLen(c);
		boats.push({ g:make(L, W, kind), c, len, v, s:R(.1, .9)*len, dir:rng() < .5 ? 1 : -1, L });
	}
}
function updateBoats(dt, t){
	for(const b of boats){
		b.s += b.v*b.dir*dt;
		if(b.s > b.len - b.L/2){ b.s = b.len - b.L/2; b.dir = -1; }
		if(b.s < b.L/2){ b.s = b.L/2; b.dir = 1; }
		const [x, z, a] = along(b.c, b.s);
		b.g.position.set(x, .12 + Math.sin(t*1.1 + b.L)*.03, z);
		b.g.rotation.set(Math.sin(t*.9 + b.L)*.01, a + (b.dir < 0 ? Math.PI : 0), 0);
	}
}
// nuages doux (sphères lissées) et éclairés par le ciel en dessous : plus de gros galets sombres au-dessus du quartier
const cloudMat = new THREE.MeshStandardMaterial({ color:"#ffffff", emissive:"#ffffff", emissiveIntensity:.42, roughness:1, metalness:0, envMapIntensity:.6 });
const clouds = [];
for(let i=0;i<12;i++){
	const g = new THREE.Group(), n = 3 + Math.floor(rng()*3);
	for(let k=0;k<n;k++){ const m = new THREE.Mesh(cached("cl", () => new THREE.IcosahedronGeometry(1,3)), cloudMat); m.position.set(k*3.2 - n*1.6, R(-.6,.8), R(-1.5,1.5)); m.scale.setScalar(R(2.4,4)); g.add(m); }
	g.position.set(R(-300,300), R(140,175), R(-300,120)); g.scale.set(1.6, .55, 1.3);
	scene.add(g); clouds.push({ g, v:R(1,2.4) });
}
const birdMat = std("#3a3230");
function makeBird(){
	const b = new THREE.Group();
	const body = new THREE.Mesh(BOXC, birdMat); body.scale.set(.26,.2,.75);
	const wl = new THREE.Group(), wr = new THREE.Group();
	const wlm = new THREE.Mesh(BOXC, birdMat); wlm.scale.set(1,.04,.42); wlm.position.x = -.5; wl.add(wlm);
	const wrm = new THREE.Mesh(BOXC, birdMat); wrm.scale.set(1,.04,.42); wrm.position.x = .5; wr.add(wrm);
	b.add(body, wl, wr);
	return { b, wl, wr };
}
const flocks = [];
let nextFlock = 6;
function spawnFlock(){
	const g = new THREE.Group();
	const ang = R(0, Math.PI*2), dir = V(Math.cos(ang), 0, Math.sin(ang)), c = controls.target;
	g.position.set(c.x - dir.x*170, R(26,36), c.z - dir.z*170);
	g.rotation.y = Math.atan2(dir.x, dir.z);
	const birds = [], n = 3 + Math.floor(rng()*4);
	for(let i=0;i<n;i++){
		const { b, wl, wr } = makeBird();
		b.position.set((i%2 ? 1 : -1)*Math.ceil(i/2)*1.8, R(-.6,.6), -Math.ceil(i/2)*1.6);
		g.add(b); birds.push({ wl, wr, ph:R(0,6) });
	}
	scene.add(g);
	flocks.push({ g, dir, birds, life:0 });
}
function updateFlocks(dt, t){
	nextFlock -= dt;
	if(nextFlock <= 0 && !night && !reduceMotion){ spawnFlock(); nextFlock = R(14, 28); }
	for(let i=flocks.length-1; i>=0; i--){
		const f = flocks[i];
		f.life += dt;
		f.g.position.addScaledVector(f.dir, 9*dt);
		for(const b of f.birds){ const a = Math.sin(t*9 + b.ph)*.6; b.wl.rotation.z = a; b.wr.rotation.z = -a; }
		if(f.life > 40){ scene.remove(f.g); flocks.splice(i,1); }
	}
}
const pigeonBody = std("#8d909a", { flatShading:false }), pigeonHead = std("#6a6f7c", { flatShading:false });
const pigeons = [];
for(let i=0;i<9;i++){
	const g = new THREE.Group();
	const body = new THREE.Mesh(cached("pgb", () => new THREE.SphereGeometry(.24, 10, 8)), pigeonBody); body.scale.set(1,.85,1.45); body.castShadow = true;
	const head = new THREE.Mesh(cached("pgh", () => new THREE.SphereGeometry(.13, 8, 6)), pigeonHead); head.position.set(0,.2,.3);
	const wl = new THREE.Group(), wr = new THREE.Group();
	for(const [w,s] of [[wl,-1],[wr,1]]){ const m = new THREE.Mesh(BOXC, pigeonBody); m.scale.set(.6,.04,.3); m.position.x = s*.3; w.add(m); w.visible = false; }
	g.add(body, head, wl, wr);
	const home = V(-17 + i*4.2 + R(-.8,.8), 17.25, -15);
	g.position.copy(home); g.rotation.y = R(-1,1) + (rng() < .5 ? 0 : Math.PI);
	g.scale.setScalar(1.3);
	HAG.add(g);
	pigeons.push({ g, head, wl, wr, home, mode:"sit", t:R(0,5), vel:V(0,0,0), from:V(0,0,0) });
}
function scarePigeons(){
	for(const p of pigeons){
		if(p.mode !== "sit") continue;
		p.mode = "fly"; p.t = R(-.3, 0);
		const a = R(-1.2, 1.2) + (rng() < .5 ? 0 : Math.PI);
		p.vel.set(Math.sin(a)*R(5,8), R(4,6.5), Math.cos(a)*R(5,8));
		p.g.rotation.y = Math.atan2(p.vel.x, p.vel.z);
	}
}
function updatePigeons(dt, t){
	for(const p of pigeons){
		p.t += dt;
		const flapping = p.mode === "fly" || p.mode === "land";
		p.wl.visible = p.wr.visible = flapping;
		if(flapping){ const a = Math.sin(t*22 + p.home.x)*.9; p.wl.rotation.z = a; p.wr.rotation.z = -a; }
		if(p.mode === "sit"){
			if(p.t > 3){ p.t = R(-3, 0); p.g.rotation.y += R(-.8,.8); }
			p.head.position.y = .2 - Math.max(0, Math.sin(t*3 + p.home.x*2))*.05;
		} else if(p.mode === "fly"){
			if(p.t < 0) continue;
			p.g.position.addScaledVector(p.vel, dt); p.vel.y += dt*.4;
			if(p.t > 6){ p.mode = "away"; p.g.visible = false; p.t = R(-22, -12); }
		} else if(p.mode === "away"){
			if(p.t >= 0){ p.mode = "land"; p.t = 0; p.g.visible = true; p.from.copy(p.home).add(V(R(-25,25), R(14,22), R(18,30))); }
		} else if(p.mode === "land"){
			const k = Math.min(1, p.t/4), e = 1 - Math.pow(1-k, 3);
			p.g.position.lerpVectors(p.from, p.home, e);
			p.g.rotation.y = Math.atan2(p.home.x - p.from.x, p.home.z - p.from.z);
			if(k >= 1){ p.mode = "sit"; p.t = 0; }
		}
	}
}
const PMAX = 420;
const partIM = new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1), new THREE.MeshBasicMaterial({ side:THREE.DoubleSide }), PMAX);
partIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
partIM.frustumCulled = false;
scene.add(partIM);
const parts = Array.from({ length:PMAX }, () => ({ x:0, y:-10, z:0, rx:R(0,6), ry:R(0,6), vr:R(.5,2), ph:R(0,6), sp:R(.7,1.3) }));
// feuilles et pétales : seulement autour de la caméra (vus de loin, ils faisaient des points dans tout le ciel) ;
// la neige garde tout le champ, sinon une vue d'ensemble enneigée paraîtrait sans neige
const NEAR_R = 26;
function respawn(p, top){
	if(season.parts.near){ const c = camera.position, a = R(0, 6.283), r = Math.sqrt(rng())*NEAR_R; p.x = c.x + Math.cos(a)*r; p.z = c.z + Math.sin(a)*r; const y0 = Math.max(0, c.y - 14); p.y = top ? y0 + R(12, 18) : y0 + R(0, 18); return; }
	const c = controls.target; p.x = c.x + R(-80,80); p.z = c.z + R(-60,60); p.y = top ? R(28,40) : R(0,40);
}
const dummy = new THREE.Object3D();
function updateParts(dt, t){
	const P = season.parts;
	for(let i=0;i<partIM.count;i++){
		const p = parts[i];
		p.y -= P.speed*p.sp*dt;
		p.x += Math.sin(t*.9 + p.ph)*P.sway*dt;
		p.z += Math.cos(t*.7 + p.ph)*P.sway*.5*dt;
		p.ry += p.vr*.5*dt;
		if(p.y < .05 || P.near && (p.y < camera.position.y - 16 || Math.abs(p.x - camera.position.x) > NEAR_R*1.3 || Math.abs(p.z - camera.position.z) > NEAR_R*1.3)) respawn(p, true);
		// feuilles et pétales : seulement quand la caméra est basse (vue de haut, elles passaient devant l'objectif en grands aplats),
		// et jamais à moins de 4 unités de l'objectif
		const hide = P.near && (camera.position.y > 28 || Math.hypot(p.x - camera.position.x, p.y - camera.position.y, p.z - camera.position.z) < 4);
		dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(-1.1 + Math.sin(t*1.3 + p.ph)*.35, p.ry, Math.cos(t*1.1 + p.ph)*.3); dummy.scale.set(hide ? 0 : P.w, hide ? 0 : P.h, 1); dummy.updateMatrix();
		partIM.setMatrixAt(i, dummy.matrix);
	}
	partIM.instanceMatrix.needsUpdate = true;
}
const smoke = [];
const smokeSpots = [[-16,15.7,-18.4],[10.5,15.7,-18.4],[16,15.7,-18.4]];
for(let i=0;i<36;i++){
	const m = new THREE.Mesh(cached("sm", () => new THREE.IcosahedronGeometry(.6,0)), new THREE.MeshStandardMaterial({ color:"#d9d4e6", roughness:1, metalness:0, transparent:true, opacity:0, depthWrite:false }));
	m.visible = false; m.userData.dynamic = true; HAG.add(m); smoke.push({ m, life:1 + i/36*6, src:i%3 });
}
function updateSmoke(dt){
	const on = night || !!season.snowy;
	for(const s of smoke){
		s.life += dt;
		if(s.life > 6){ s.life = 0; const [x,y,z] = smokeSpots[s.src]; s.m.position.set(x + R(-.2,.2), y, z + R(-.2,.2)); }
		const k = s.life/6;
		s.m.visible = on;
		s.m.position.y += dt*1.1; s.m.position.x += dt*.5;
		s.m.scale.setScalar(.6 + k*2.2);
		s.m.material.opacity = Math.sin(Math.PI*k)*.35;
	}
}

/* =====================================================================
   Allègement du rendu : le décor immobile est fusionné par matériau, les petits personnages sont instanciés
   ===================================================================== */
// une ombre ronde au pied de chaque passant (ils ne projettent plus d'ombre dans la carte d'ombres)
for(const g of [...students.map(s => s.g), ...extraCrowd]){ const b = blobShadow(); b.scale.setScalar(1.05); b.position.y = .08; g.add(b); }
const crowd = proxyInstances(scene, [...students.map(s => s.g), ...extraCrowd, ...pigeons.map(p => p.g), ...ducks.map(d => d.g), ...clouds.map(c => c.g)]);
bakeStatic(scene);
pickables.length = 0;
scene.traverse(o => { if(o.isMesh && o.userData.place && o.layers.mask === 1) pickables.push(o); });
{
	// ombre de contact au pied des murs, vent dans les arbres, vaguelettes, fenêtres qui s'allument une à une
	const seen = new Set();
	scene.traverse(o => { const m = o.material; if(!o.isMesh || !m || Array.isArray(m) || seen.has(m)) return; seen.add(m); if(m.isMeshStandardMaterial && !m.transparent) contactShade(m); });
	windSway(canopyIM.material, .06); windSway(conifIM.material, .035); windSway(bushIM.material, .03);
	waterRipples(waterMat);
	windowsGate(glassLit, city.nightU);
	// occlusion au sol : le pied des murs, les rues étroites, les cours et le dessous des arbres s'assombrissent
	if(MAP.sol){ const [x0, z0, w, h] = MAP.sol; try{ bakeGroundAO(renderer, scene, x0, z0, w, h, small ? 768 : 1024); }catch(e){ console.warn("occlusion au sol", e); } }
	for(const m of [groundMat, lawnMat, city.ground.road, city.ground.ped, city.ground.walk]) if(m) groundAO(m, m === lawnMat || m === groundMat ? .42 : .5);
	gradeAll(scene);
}

/* =====================================================================
   Ciel : dégradé, brume, soleil (ou lune), rendu dans un cube qui sert aussi de reflet (environnement)
   ===================================================================== */
const skyCanvas = document.createElement("canvas"); skyCanvas.width = 2; skyCanvas.height = 256;
const skyTex = new THREE.CanvasTexture(skyCanvas); skyTex.colorSpace = THREE.SRGBColorSpace;      // fond des intérieurs
function paintSky(top, bot){
	const x = skyCanvas.getContext("2d"), g = x.createLinearGradient(0,0,0,256);
	g.addColorStop(0, top); g.addColorStop(.75, bot); g.addColorStop(1, bot);
	x.fillStyle = g; x.fillRect(0,0,2,256); skyTex.needsUpdate = true;
}
const sky = createSky(renderer);
scene.background = sky.background;
const ENV_I = .4, HEMI_K = .72;     // part de la lumière qui vient des reflets du ciel ; la lumière hémisphérique baisse d'autant
scene.environmentIntensity = ENV_I;

/* =====================================================================
   Ambiance : saison × moment de la journée
   La lumière passe en douceur d'une ambiance à l'autre ; au crépuscule (heure réelle), les fenêtres s'allument une à une.
   ===================================================================== */
let seasonKey = store.get("season", "automne"); if(!SEASONS[seasonKey]) seasonKey = "automne";
let timeMode = store.get("time", "auto"); if(!["auto","jour","doree","nuit"].includes(timeMode)) timeMode = "auto";
let dayTime = null;      // l'ambiance imposée par une journée type en cours (le réglage du visiteur reste intact)
let season = SEASONS[seasonKey], night = false;
/* Heure réelle : la vraie position du soleil au-dessus de Lille (js/render.js, sunAt). La nuit tombe quand le soleil passe
   4° sous l'horizon ; l'heure dorée, c'est le soleil à moins de 7° au-dessus. Pour les essais et les captures,
   ?heure=15 (aujourd'hui à 15 h) ou ?heure=2026-06-21T09:00 fige l'horloge. */
const HEURE = new URLSearchParams(location.search).get("heure");
let clockFixed = HEURE ? new Date(/^\d{1,2}(\.\d+)?$/.test(HEURE) ? new Date().setHours(Math.floor(+HEURE), Math.round((+HEURE % 1)*60), 0, 0) : HEURE) : null;
if(clockFixed && isNaN(clockFixed)) clockFixed = null;
const nowSun = () => sunAt(clockFixed || new Date());
const realNight = () => nowSun().el < -4;
const realGolden = () => { const e = nowSun().el; return e >= -4 && e < 7; };
const SUN_MIN = 9;          // les ombres portées ne descendent pas sous 9° de soleil : plus bas, elles traversent tout le quartier et « grouillent »
let golden = false;
/* Météo : réelle (Open-Meteo, coordonnées du campus, sans donnée personnelle) ou choisie dans le menu */
const WEATHERS = [["auto","🛰️ Réelle"],["soleil","☀️ Soleil"],["nuageux","⛅ Nuageux"],["pluie","🌧️ Pluie"],["brouillard","🌫️ Brouillard"]];
let weatherMode = store.get("weather", "auto"); if(!WEATHERS.some(([k]) => k === weatherMode)) weatherMode = "auto";
let realWeather = "soleil", weather = "soleil", realWind = 0;          // vent réel en km/h
/* Écran d'accueil : la première image est toujours belle. Tant que le visiteur n'est pas entré, « heure réelle » et « météo réelle »
   montrent un temps clair, doré si la nuit est tombée ; un réglage choisi à la main est respecté. enter() rend le vrai temps.
   Pas en borne, ni avec un lien direct vers un jeu ou une heure figée. */
let vitrine = !/[?&](borne|jeu=|heure=)/.test(location.search);
const weatherNow = () => weatherMode !== "auto" ? weatherMode : vitrine ? "soleil" : realWeather;
function fetchWeather(){
	fetch("https://api.open-meteo.com/v1/forecast?latitude=50.6327&longitude=3.0464&current=weather_code,cloud_cover,wind_speed_10m")
		.then(r => r.json()).then(d => {
			const c = d.current.weather_code, cc = d.current.cloud_cover;          // codes météo de l'OMM
			realWind = +d.current.wind_speed_10m || 0; soundWeather();
			const w = (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95 ? "pluie" : (c === 45 || c === 48) ? "brouillard"
				: (c >= 71 && c <= 77) || c === 85 || c === 86 || c === 3 || cc > 60 ? "nuageux" : "soleil";
			if(w !== realWeather){ realWeather = w; if(weatherMode === "auto" && light && !vitrine) applyAmbiance(false, 4); }
		}).catch(() => {});
}
fetchWeather(); setInterval(fetchWeather, 30*60000);
// le son suit la météo affichée : pluie, et vent réel (brise dès 10 km/h, fort vers 45 km/h ; pluie choisie = vent modéré)
function soundWeather(){
	const W = weatherNow(), wind = weatherMode === "auto" ? Math.max(0, Math.min(1, (realWind - 10)/35)) : W === "pluie" ? .35 : 0;
	Audio.setAmbience({ rain: W === "pluie" ? 1 : 0, wind });
}
// la météo change la lumière visée : ciel gris et soleil voilé sous la pluie, laiteux dans le brouillard
function weatherize(o){
	const W = weatherNow();
	if(W === "pluie" || W === "brouillard"){
		const grey = new THREE.Color(night ? "#2b2f3b" : W === "pluie" ? "#97a0ab" : "#dadde0");
		for(const c of ["skyTop","skyBot","fog","cloud"]) o[c].lerp(grey, W === "pluie" ? .78 : .72);
		o.hemiSky.lerp(grey, .5); o.sun.lerp(grey, .4);
		o.sunI *= night ? .6 : W === "pluie" ? .22 : .42; o.hemiI *= 1.12;
		o.physK *= W === "pluie" ? .2 : .15; o.turb = 10;          // sous un ciel couvert, le dégradé gris de l'ambiance domine
		o.gSat *= W === "pluie" ? .8 : .84; o.gCon *= W === "pluie" ? .97 : .92;
		if(W === "pluie") o.exposure *= .92;
		else { o.skyBot.copy(o.fog); o.skyTop.lerp(o.fog, .6); }          // dans le brouillard, le ciel se fond dans la brume
	} else if(W === "nuageux"){
		o.sunI *= .82; o.gSat *= .94; o.physK *= .6; o.turb = 5;
		for(const c of ["skyTop","skyBot"]) o[c].lerp(new THREE.Color(night ? "#262a38" : "#c2c8d0"), .38);
	}
	return o;
}
const LCOL = ["skyTop","skyBot","fog","hemiSky","hemiGround","sun","cloud","gLift","gGain"], LNUM = ["hemiI","sunI","exposure","nightK","gSat","gCon","physK","turb","ray","skyGain"];
// physK : part du ciel physique (Preetham) dans le ciel ; turb : trouble de l'air ; ray : bleu du ciel ; skyGain : sa luminosité
const GRADE_DEF = { gLift:"#000000", gGain:"#ffffff", gSat:1, gCon:1, physK:.8, turb:2.6, ray:1.25, skyGain:.86 };
// skySun : la vraie direction du soleil (pour le ciel) ; sunPos : celle des ombres (jamais sous SUN_MIN)
const lightOf = (L, k) => { const o = { sunPos:V(...L.sunPos), nightK:L.nightK ?? k }; o.skySun = o.sunPos.clone(); for(const c of LCOL) o[c] = new THREE.Color(L[c] ?? GRADE_DEF[c]); for(const n of LNUM) if(n !== "nightK") o[n] = L[n] ?? GRADE_DEF[n]; return o; };
const copyLight = l => { const o = { ...l, sunPos:l.sunPos.clone(), skySun:l.skySun.clone() }; for(const c of LCOL) o[c] = l[c].clone(); return o; };
let light = null, lightTween = null, sunShown = null;          // sunShown : la position du soleil affichée en heure réelle
function showLight(){
	const st = light, k = st.nightK;
	scene.fog.color.copy(st.fog);
	hemi.color.copy(st.hemiSky); hemi.groundColor.copy(st.hemiGround); hemi.intensity = st.hemiI*HEMI_K;
	sun.color.copy(st.sun); sun.intensity = st.sunI;
	renderer.toneMappingExposure = st.exposure*.94;
	GRADE.gSat.value = st.gSat; GRADE.gCon.value = st.gCon; GRADE.gLift.value.copy(st.gLift); GRADE.gGain.value.copy(st.gGain);
	cloudMat.color.copy(st.cloud); cloudMat.emissive.copy(st.cloud);
	sky.set(st); sky.renderBackground();
	const lamp = THREE.MathUtils.smoothstep(k, .12, .5);
	glassLit.emissiveIntensity = k > 0 ? 1.7 : 0;          // fenêtre par fenêtre : voir windowsGate
	lampMat.emissiveIntensity = 2.2*lamp;
	glowPts.visible = lamp > .01; glowPts.material.opacity = lamp;
	poolIM.visible = lamp > .01; poolMat.opacity = lamp*(poolWet ? .75 : .55);
	faliseGlass.emissiveIntensity = .9*k;
	if(rameauGlass) rameauGlass.forEach(m => m.emissiveIntensity = .8*k);
	if(buGlass) buGlass.forEach(m => m.emissiveIntensity = .7*k);
	if(rizommGlass) rizommGlass.forEach(m => m.emissiveIntensity = .6*k);
	atriumRoof.emissiveIntensity = .55*k;
	atriumGlow.emissiveIntensity = .4 + 1.6*k;
	wenovGlass.emissiveIntensity = .28*k;
	city.setNight(k); landmarks.setNight(k); monuments.setNight(k); traffic.setNight(k);
	// paillettes sur l'eau : la lune la nuit (argentée), le soleil le jour, orangé à l'heure dorée
	GLINT.dir.value.copy(st.sunPos).normalize();
	FACADE.uSunW.value.copy(st.sunPos).normalize();
	GLINT.color.value.copy(st.sun).multiplyScalar(k > .5 ? 2.6 : golden ? 2.2 : .9);
	blobMaterial().opacity = .34 - .18*k;
	if(post) post.setNight(k);
}
function mixLight(o, a, b, e){
	for(const c of LCOL) o[c].lerpColors(a[c], b[c], e);
	for(const n of LNUM) o[n] = a[n] + (b[n] - a[n])*e;
	o.sunPos.lerpVectors(a.sunPos, b.sunPos, e); o.skySun.lerpVectors(a.skySun, b.skySun, e);
	return o;
}
function stepLight(dt){
	if(!lightTween) return;
	const T = lightTween; T.k = Math.min(1, T.k + dt/T.dur);
	const e = ease(T.k);
	mixLight(light, T.a, T.b, e);
	showLight(); shadowDirty = true;
	if(T.k >= 1) lightTween = null;
}
function applyAmbiance(instant, dur = 1.8){
	season = SEASONS[seasonKey];
	const tm = dayTime || (vitrine && timeMode === "auto" && realNight() ? "doree" : timeMode);      // une journée type impose l'heure de son étape
	night = tm === "nuit" || (tm === "auto" && realNight());
	golden = !night && (tm === "doree" || (tm === "auto" && realGolden()));
	const S = season, L = night ? NIGHT : golden ? GOLDEN : S.day;
	paintSky(L.skyTop, L.skyBot);
	document.body.style.background = L.fog;
	groundMat.color.set(S.grass);
	if(citadelTurf) citadelTurf.color.set(S.lawn);
	solU.uPaved.value.set(S.snowy ? "#dde3ec" : "#b3aa9b");
	slateMats.forEach(m => m.color.set(S.slate));
	zincMats.forEach(m => m.color.set(S.snowy ? "#dfe6ee" : "#9aa5b1"));
	cedarMat.color.set(S.conifer); pineMats.forEach(m => m.color.set(S.conifer));
	courtFlowers.visible = !S.snowy; courtLawn.color.set(S.lawn);          // massifs de la cour : pas de fleurs sous la neige
	for(const m of snowRoofs){
		if(!m.userData.base) m.userData.base = { c:m.color.clone(), map:m.map };
		m.color.copy(S.snowy ? new THREE.Color("#e4eaf1") : m.userData.base.c); m.map = S.snowy ? null : m.userData.base.map; m.needsUpdate = true;
	}
	city.setSeason(S);
	if(ortho.started) updateOrtho();          // neige : la photo d'été s'efface presque
	const c = new THREE.Color();
	decid.forEach((t,i) => {
		c.set(S.trees[Math.floor(t.c*S.trees.length)]); canopyIM.setColorAt(i*2, c);
		c.offsetHSL(0, 0, .035); canopyIM.setColorAt(i*2+1, c);          // une seule teinte par arbre (le haut un peu plus clair)
	});
	conif.forEach((t,i) => { c.set(S.conifer); conifIM.setColorAt(i*2, c); c.set(S.snowy ? "#e8eef6" : S.conifer).offsetHSL(0,0,.03); conifIM.setColorAt(i*2+1, c); });
	if(canopyIM.instanceColor) canopyIM.instanceColor.needsUpdate = true;
	if(conifIM.instanceColor) conifIM.instanceColor.needsUpdate = true;
	bushes.forEach((b,i) => { c.set(S.bush[Math.floor(b.c*S.bush.length)]); bushIM.setColorAt(i, c); });
	bushIM.instanceColor.needsUpdate = true;
	paintFar(S);
	// lumière : tout de suite au chargement, en fondu ensuite
	weather = weatherNow();
	let target = weatherize(lightOf(L, night ? 1 : 0));
	// heure réelle, soleil bas : l'heure dorée se dose selon sa hauteur (pleine à l'horizon, nulle à 7°), matin comme soir
	if(golden && tm === "auto"){ const k = THREE.MathUtils.clamp((7 - nowSun().el)/9, 0, 1); target = mixLight(weatherize(lightOf(S.day, 0)), weatherize(lightOf(S.day, 0)), target, k); }
	// heure réelle : le soleil est à sa vraie place (azimut et hauteur), le ciel suit ; les ombres gardent au moins SUN_MIN
	if(!night && tm === "auto"){
		const s = nowSun();
		sunVector(s.el, s.az, 105, target.skySun);
		sunVector(Math.max(s.el, SUN_MIN), s.az, 105, target.sunPos);
		sunShown = s;
	} else sunShown = null;
	CLOUDS.value = night ? 0 : weather === "soleil" ? .3 : weather === "nuageux" ? .6 : 0;
	rain.set(weather === "pluie" ? (night ? .7 : 1) : 0);
	setWet(weather === "pluie");
	fogFollow(true);
	sky.set(target); scene.environment = sky.renderEnvironment();
	if(!light || instant || reduceMotion){ light = copyLight(target); lightTween = null; showLight(); }
	else { lightTween = { a:copyLight(light), b:target, k:0, dur }; sky.set(light); }
	shadowDirty = true;
	partIM.count = reduceMotion ? 0 : Math.round(S.parts.n*QUALITY[quality].parts);
	for(let i=0;i<PMAX;i++){ c.set(S.parts.colors[i % S.parts.colors.length]); partIM.setColorAt(i, c); respawn(parts[i], false); }
	partIM.instanceColor.needsUpdate = true;
	for(const k in interiors) if(interiors[k]) interiors[k].setAmbiance ? interiors[k].setAmbiance(S, L, night, { light:target, weather, hemiK:HEMI_K }) : interiors[k].setNight(night);
	skyEnv();
	Audio.setAmbience({ night, snowy:!!S.snowy, outside: mode === "ext" });
	soundWeather();
	$("btnTheme").innerHTML = `${S.icon}${night ? "🌙" : golden ? "🌇" : "☀️"} <span class="lbl">${S.label}</span>`;
	renderAmbiancePop();
}
function renderAmbiancePop(){
	$("segSeason").innerHTML = SEASON_ORDER.map(k => `<button data-season="${k}" aria-pressed="${k === seasonKey}">${SEASONS[k].icon} ${SEASONS[k].label}</button>`).join("");
	$("segWeather").innerHTML = WEATHERS.map(([k,l]) => `<button data-weather="${k}" aria-pressed="${k === weatherMode}">${l}</button>`).join("");
	$("segTime").innerHTML = [["auto","🕰️ Heure réelle"],["jour","☀️ Jour"],["doree","🌇 Heure dorée"],["nuit","🌙 Nuit"]].map(([k,l]) => `<button data-time="${k}" aria-pressed="${k === timeMode}">${l}</button>`).join("");
	$("segQuality").innerHTML = [["auto",`⚙️ Auto${qualityMode === "auto" ? ` (${QUALITY[quality].label})` : ""}`],["haute","Haute"],["moyenne","Moyenne"],["basse","Basse"]].map(([k,l]) => `<button data-quality="${k}" aria-pressed="${k === qualityMode}">${l}</button>`).join("");
}
$("ambiance").addEventListener("click", e => {
	const s = e.target.closest("[data-season]"), t = e.target.closest("[data-time]"), w = e.target.closest("[data-weather]");
	if(s){ seasonKey = s.dataset.season; store.set("season", seasonKey); }
	if(t){ timeMode = t.dataset.time; store.set("time", timeMode); dayTime = null; }      // le visiteur reprend la main sur l'heure
	if(w){ weatherMode = w.dataset.weather; store.set("weather", weatherMode); }
	if(s || t || w){ Audio.play("pop"); applyAmbiance(); }
	const q = e.target.closest("[data-quality]");
	if(q){ Audio.play("pop"); qualityMode = q.dataset.quality; store.set("quality", qualityMode); setQuality(qualityMode === "auto" ? guessQuality() : qualityMode); }
	if(e.target.closest("[data-replay]")){ $("ambiance").hidden = true; closePanel(); if(mode !== "ext") exitInterior(true); else playIntro(); }
});
setInterval(() => {
	if(dayTime || vitrine || timeMode !== "auto") return;
	if(realNight() !== night || (!night && realGolden() !== golden)) applyAmbiance(false, 8);          // crépuscule lent
	else if(sunShown){ const s = nowSun(); if(Math.abs(s.az - sunShown.az) + Math.abs(s.el - sunShown.el) > 2) applyAmbiance(false, 20); }      // le soleil tourne : les ombres le suivent
}, 60000);

/* =====================================================================
   Intérieurs : atrium (Falise) et chapelle (Hôtel Académique)
   ===================================================================== */
const interiors = { atrium:null, chapelle:null, eura:null, wenovin:null, bibli:null };
/* Les intérieurs et le mini-jeu ne sont chargés qu'au besoin (et préchargés quand le navigateur est libre). */
const MAKERS = { atrium:() => import("./atrium.js?v=ed4f4a85f4").then(m => m.createAtrium), chapelle:() => import("./chapelle.js?v=ed4f4a85f4").then(m => m.createChapelle), eura:() => import("./eura.js?v=ed4f4a85f4").then(m => m.createEura), wenovin:() => import("./wenovin.js?v=ed4f4a85f4").then(m => m.createWenovIn), bibli:() => import("./bu.js?v=ed4f4a85f4").then(m => m.createBU) };
const GAME_LOADERS = {
	comptoir:() => import("./games/comptoir.js?v=ed4f4a85f4").then(m => m.openComptoir),
	jardin:() => import("./games/jardin.js?v=ed4f4a85f4").then(m => m.openJardin),
	audit:() => import("./games/audit.js?v=ed4f4a85f4").then(m => m.openAudit),
	robot:() => import("./games/robot.js?v=ed4f4a85f4").then(m => m.openRobot),
	gaming:() => import("./games/gaming.js?v=ed4f4a85f4").then(m => m.openGaming),
	biodata:() => import("./games/biodata.js?v=ed4f4a85f4").then(m => m.openBiodata),
	crise:() => import("./games/crise.js?v=ed4f4a85f4").then(m => m.openCrise),
	patrimoine:() => import("./games/patrimoine.js?v=ed4f4a85f4").then(m => m.openPatrimoine),
	affaires:() => import("./games/affaires.js?v=ed4f4a85f4").then(m => m.openAffaires),
	boutique:() => import("./games/boutique.js?v=ed4f4a85f4").then(m => m.openBoutique),
	ruee:() => import("./games/ruee.js?v=ed4f4a85f4").then(m => m.openRuee),
	tp:() => import("./games/tp.js?v=ed4f4a85f4").then(m => m.openTP),
	clinique:() => import("./games/clinique.js?v=ed4f4a85f4").then(m => m.openClinique),
	jourj:() => import("./games/jourj.js?v=ed4f4a85f4").then(m => m.openJourJ),
	moniac:() => import("./games/moniac.js?v=ed4f4a85f4").then(m => m.openMoniac),
	cargo:() => import("./games/cargo.js?v=ed4f4a85f4").then(m => m.openCargo),
	marquelle:() => import("./games/marquelle.js?v=ed4f4a85f4").then(m => m.openMarquelle),
	guichet:() => import("./games/guichet.js?v=ed4f4a85f4").then(m => m.openGuichet),
	telephone:() => import("./games/dossier.js?v=ed4f4a85f4").then(m => m.openDossier),
	rancon:() => import("./games/rancon.js?v=ed4f4a85f4").then(m => m.openRancon),
	signature:() => import("./games/signature.js?v=ed4f4a85f4").then(m => m.openSignature),
	comite:() => import("./games/comite.js?v=ed4f4a85f4").then(m => m.openComite)
};
const loadGame = () => Object.values(GAME_LOADERS).forEach(l => l());
function prefetchLater(){
	const go = () => {
		MAKERS.atrium(); MAKERS.chapelle(); loadGame();
		// les intérieurs les plus visités et la rame sont construits, et leurs shaders préparés, pendant que le navigateur est libre
		setTimeout(() => {
			loadInterior("atrium").then(() => loadInterior("chapelle")).then(() => {
				rame = rame || createRame();
				return renderer.compileAsync(rame.scene, rame.camera);
			}).catch(() => {});
		}, 2500);
	};
	("requestIdleCallback" in window) ? requestIdleCallback(go, { timeout:8000 }) : setTimeout(go, 4000);
}
const RETURN = { atrium:"falise", chapelle:"chapelle", eura:"cormontaigne", wenovin:"wenov", bibli:"bu" };
let mode = "ext";
function fade(mid){
	const f = $("fade"); f.classList.add("on");
	setTimeout(() => { mid(); setTimeout(() => f.classList.remove("on"), 80); }, 420);
}
// Euratechnologies est sous le même ciel : mêmes reflets (vitres du Diamant, de la French Tech, la Deûle)
function skyEnv(){ const E = interiors.eura; if(E){ E.scene.environment = scene.environment; E.scene.environmentIntensity = ENV_I; } }
function loadInterior(id){
	return interiors[id] ? Promise.resolve() : MAKERS[id]().then(make => {
		// Euratechnologies est un quartier en plein air : le même ciel que Vauban (brume d'horizon de la couleur du brouillard), pas le dégradé plaqué sur l'écran des intérieurs
		interiors[id] = make({ background:id === "eura" ? sky.background : skyTex }); qualityInterior(interiors[id]); gradeAll(interiors[id].scene);
		if(interiors[id].setAmbiance) interiors[id].setAmbiance(season, night ? NIGHT : season.day, night, light ? { light:copyLight(light), weather, hemiK:HEMI_K } : undefined); else interiors[id].setNight(night);
		skyEnv();
		// shaders préparés à l'avance (en parallèle si le navigateur le permet) : pas d'à-coup à l'entrée
		return renderer.compileAsync(interiors[id].scene, camera).catch(() => {});
	});
}
// installe une scène (intérieur ou quartier) derrière un écran opaque : caméra au point de départ, épingles, sons
function placeIn(id){
	const I = interiors[id];
	mode = id; fly = null;
	applyLimits(I.limits);
	camera.position.copy(I.home.pos); controls.target.copy(I.home.target);
	buildPins();
	Audio.setAmbience({ outside: id === "eura" });
}
function placeExt(back){
	mode = "ext"; fly = null;
	applyLimits(EXT_LIMITS);
	Audio.setAmbience({ outside:true });
	const p = PLACES[back] || LIFE[back];
	camera.position.set(...p.cam); controls.target.set(...p.target);
	buildPins();
}
const WELCOME = {
	atrium:"Bienvenue dans l'atrium de Michel Falise ✨ Passe au Comptoir pour jouer !",
	chapelle:"Bienvenue dans la chapelle universitaire ✨",
	bibli:"Bienvenue à la BU Vauban 📚 338 places pour travailler au calme",
	eura:"Bienvenue à Euratechnologies 💡 le quartier de l'École du Numérique",
	wenovin:"Bienvenue dans Wenov 💡 salles de l'École du Numérique, Campus Cyber et coworking"
};
function enterInterior(id, then, quiet){ if(street) endStreet();
	if(id === "eura" && mode !== "wenovin"){ goEura(); return; }      // le quartier se rejoint en métro
	closePanel(); setHover(null); Audio.play("pop");
	const f = $("fade"); f.classList.add("on");
	Promise.all([loadInterior(id), new Promise(r => setTimeout(r, 420))]).then(() => {
		setTimeout(() => f.classList.remove("on"), 80);
		placeIn(id);
		if(INSIDE.some(([k]) => k === id) && !inside.has(id)){ inside.add(id); store.set("inside", [...inside]); discovered(); }
		const I = interiors[id];
		const tgt = I.home.target.clone(), pos = I.home.pos.clone().sub(tgt).multiplyScalar(innerWidth < innerHeight ? 1.5 : .82).add(tgt);
		if(innerWidth < innerHeight && id === "atrium"){ tgt.x -= 4; pos.x -= 4; }
		if(!quiet) flyTo(pos, tgt, 2.2);
		if(!quiet) setTimeout(() => toast(WELCOME[id], 4200), 600);
		if(then) setTimeout(then, quiet ? 120 : 900);
	}).catch(() => { f.classList.remove("on"); toast("Impossible d'ouvrir ce lieu : vérifie ta connexion et réessaie.", 3500); });
}
function exitInterior(replay, then, dest){
	const back = RETURN[mode];
	closePanel(); Audio.play("pop");
	if(mode === "wenovin"){ enterInterior("eura", () => { focusEura("wenov", false); if(then) then(); }, true); return; }
	if(mode === "eura"){ rideBack(dest || store.get("lastStation", "cormontaigne"), then); return; }
	fade(() => {
		placeExt(back);
		if(replay) playIntro();
		if(then) setTimeout(then, 80);
	});
}

/* =====================================================================
   Métro ligne 2 : Vauban (Cormontaigne) ⇄ Wenov (Canteleu – Euratechnologies)
   La rame roule pendant que la scène suivante se charge derrière ; on peut passer.
   ===================================================================== */
const LINE2 = ["Cormontaigne", "Port de Lille", "Bois Blancs", "Canteleu – Euratechnologies"];
// annonces en station, avec la synthèse vocale du navigateur (seulement si le son est activé)
function announce(text){
	if(!Audio.on || !("speechSynthesis" in window)) return;
	try {
		const u = new SpeechSynthesisUtterance(text);
		u.lang = "fr-FR"; u.rate = .98; u.pitch = 1.05; u.volume = .9;
		const v = speechSynthesis.getVoices().find(v => /^fr(-|_)FR/i.test(v.lang)) || speechSynthesis.getVoices().find(v => /^fr/i.test(v.lang));
		if(v) u.voice = v;
		speechSynthesis.cancel(); speechSynthesis.speak(u);
	} catch(e){}
}
let rame = null;      // l'intérieur de la rame, créé au premier trajet
const STATION_NAME = { cormontaigne:"Cormontaigne", portdelille:"Port de Lille" };
// stations parcourues entre une station de Vauban et Canteleu – Euratechnologies (dans le sens du trajet)
const lineFrom = (vs, toEura) => { const l = LINE2.slice(LINE2.indexOf(STATION_NAME[vs] || "Cormontaigne")); return toEura ? l : l.reverse(); };
let riding = false;
function rideMetro(toEura, swap, then, vs = "cormontaigne", arrive3D = true){
	if(riding) return; riding = true;
	closePanel(); setHover(null); if(tour) stopTour();
	const st = lineFrom(vs, toEura), M = $("metro");
	$("mtDir").textContent = toEura ? "Direction Saint-Philibert" : "Direction C.H. Dron";
	$("mtStations").innerHTML = st.map((n, i) => `<li class="${i === 0 ? "on here" : ""}">${n}</li>`).join("");
	$("mtNext").textContent = st[1];
	M.classList.add("on"); Audio.play("metro"); buzz(20);
	// quand l'arrivée se joue en 3D, le trajet s'arrête juste avant le terminus
	const last = arrive3D && !reduceMotion ? st.length - 2 : st.length - 1;
	const inside = !reduceMotion;
	const dur = reduceMotion ? 1400 : inside ? 2200*(last + .4) : 3800, step = dur/(last + .4), lis = [...$("mtStations").children], timers = [];
	// à bord : l'intérieur de la rame en 3D, la rame marque l'arrêt à chaque station
	M.classList.toggle("in3d", inside);
	document.body.classList.add("riding");
	if(inside){
		rame = rame || createRame();
		rame.start({ names:st, step, onStation:i => { if(i > 0 && i < st.length - 1) announce(`${st[i]}. Prochain arrêt : ${st[i + 1]}`); } });
		setTimeout(() => announce(`Prochain arrêt : ${st[1]}`), 700);
	}
	for(let i=1; i<=last; i++) timers.push(setTimeout(() => {
		lis.forEach((li, k) => { li.classList.toggle("on", k <= i); li.classList.toggle("here", k === i); });
		$("mtNext").textContent = i < st.length - 1 ? st[i + 1] : st[i];
		if(i === st.length - 1) M.querySelector(".mt-next small").textContent = "Terminus pour toi";
	}, i*step - 250));
	let skip; const skipped = new Promise(r => skip = r);
	$("mtSkip").onclick = () => { Audio.play("pop"); skip(); };
	const work = Promise.resolve().then(swap);
	Promise.all([work, Promise.race([new Promise(r => setTimeout(r, dur)), skipped])]).then(() => {
		timers.forEach(clearTimeout);
		M.classList.remove("on"); riding = false; document.body.classList.remove("riding");
		if(rame) rame.stop();
		setTimeout(() => { M.querySelector(".mt-next small").textContent = "Prochain arrêt"; }, 500);
		if(then) setTimeout(then, 150);
	}).catch(() => { M.classList.remove("on"); riding = false; document.body.classList.remove("riding"); if(rame) rame.stop(); toast("Impossible de rejoindre Wenov : vérifie ta connexion et réessaie.", 3500); });
}

/* =====================================================================
   Intro : on arrive par la Citadelle et le Bois de Boulogne
   ===================================================================== */
let intro = null;
function playIntro(){
	const h = homeView(), [cx, cz] = MAP.citadelle;
	intro = {
		k:0, dur:10,
		pos:new THREE.CatmullRomCurve3([V(cx + 120, 95, cz - 90), V(cx + 30, 70, cz + 60), V(cx - 60, 62, cz + 140), h.pos.clone().lerp(V(60, 80, 140), .35), h.pos]),
		tgt:new THREE.CatmullRomCurve3([V(cx, 0, cz), V(cx - 20, 0, cz + 30), V(20, 0, -40), V(5, 0, -12), h.target])
	};
	controls.enabled = false;
	$("pins").classList.remove("on"); $("dock").classList.remove("on");
	$("introCap").classList.add("on");
	$("skip").hidden = false;
}
function endIntro(){
	if(!intro) return;
	const h = homeView();
	intro = null;
	camera.position.copy(h.pos); controls.target.copy(h.target);
	controls.enabled = true;
	$("introCap").classList.remove("on"); $("skip").hidden = true; $("pins").classList.add("on");
	store.set("introSeen", true);
	afterArrival();
}
$("skip").addEventListener("click", endIntro);

/* =====================================================================
   Interface
   ===================================================================== */
let profile = store.get("profile", null); if(!PROFILES[profile]) profile = null;
let favs = new Set(store.get("favs", []));
let stamps = new Set(store.get("stamps", []));
// tampons du quartier Euratechnologies (récompensent l'exploration autour de Wenov)
const EURA_STAMPS = ["wenov", "cyber", "blan", "pionnieres"];
let euraStamps = new Set(store.get("euraStamps", []));
let medals = store.get("medals", {});        // { comptoir:"Bien", … } : la meilleure mention de chaque mini-jeu
let medalsSub = store.get("medalsSub", {});  // { jardin:{ biotech:"Bien" } } : les parcours réussis d'un jeu à parcours
const MENTION_RANK = ["De justesse", "Assez bien", "Bien", "Très bien"];
let found = new Set(store.get("found", []));
let inside = new Set(store.get("inside", []));     // intérieurs déjà visités (atrium, chapelle, BU, Wenov)
const INSIDE = [["atrium", "✨", "L'atrium de Michel Falise"], ["chapelle", "⛪", "La chapelle universitaire"], ["bibli", "📚", "La bibliothèque universitaire"], ["wenovin", "💡", "L'intérieur de Wenov"]];
let entered = false, current = null;
let musicWanted = store.get("music", true);

// téléphone, fiche ouverte : le message se pose juste au-dessus de la fiche, jamais sur l'épingle du lieu (en haut)
function placeToastPhone(){
	const t = $("toast"), low = isPhone() && $("panel").classList.contains("on");
	t.classList.toggle("low", low);
	const put = () => { t.style.bottom = t.classList.contains("low") ? Math.max(0, innerHeight - $("panel").getBoundingClientRect().top) + 12 + "px" : ""; };
	put(); if(low){ clearTimeout(placeToastPhone.h); placeToastPhone.h = setTimeout(put, 420); }          // la fiche finit de s'ouvrir
}
function toast(msg, ms=3200){
	const t = $("toast"); t.textContent = msg; t.classList.add("on");
	t.classList.toggle("side", innerWidth > 720 && $("panel").classList.contains("on"));     // centré dans la partie libre, pas sur la fiche
	placeToastPhone();
	clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove("on"), ms);
}
const buzz = ms => { try { if(touch && !reduceMotion && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(ms); } catch(e){} };
function refreshHud(){
	$("carnetN").textContent = favs.size; $("carnetN").hidden = !favs.size;          // pas de « 0 » énigmatique avant le premier ♡
	discovered(true);
	$("btnProfile").innerHTML = profile ? `${PROFILES[profile].icon} <span class="lbl">${PROFILES[profile].label}</span>` : "👤";
	$("btnMusic").textContent = Audio.on ? "🎵" : "🔇";
	$("btnMusic").setAttribute("aria-pressed", String(Audio.on));
	$("moreProfile").innerHTML = profile ? `${PROFILES[profile].icon} ${PROFILES[profile].label} · changer` : "👤 Mon profil";
	$("moreMusic").textContent = Audio.on ? "🎵 Musique : oui" : "🔇 Musique : non";
	buildCarousel();
}
// un profil touché = on entre (plus de bouton « Entrer » à part)
document.querySelectorAll(".profile").forEach(b => {
	b.setAttribute("aria-pressed", String(b.dataset.p === profile));
	b.addEventListener("click", () => {
		profile = b.dataset.p; store.set("profile", profile);
		document.querySelectorAll(".profile").forEach(o => o.setAttribute("aria-pressed", String(o === b)));
		enter();
	});
});
$("musicPref").checked = musicWanted;
/* Écran d'accueil : le prochain rendez-vous sur le campus (RENDEZ_VOUS, data.js) */
function rdvLine(){
	const today = new Date(); today.setHours(0, 0, 0, 0);
	const r = RENDEZ_VOUS.map(x => ({ ...x, d:new Date(x.date + "T12:00:00") })).filter(x => x.d >= today).sort((a, b) => a.d - b.d)[0];
	if(!r) return null;
	const isToday = r.d.toDateString() === new Date().toDateString();
	const day = r.d.toLocaleDateString("fr-FR", { weekday:"long", day:"numeric", month:"long", ...(r.d.getFullYear() !== today.getFullYear() ? { year:"numeric" } : {}) });
	return `${r.label[0].toUpperCase() + r.label.slice(1)} ${isToday ? "<b>aujourd'hui</b>" : `le <b>${day}</b>`} · <a href="${r.url}" target="_blank" rel="noopener">${isToday ? "Infos" : "En savoir plus"} ↗</a>`;
}
if(ACCUEIL.change){
	const p = $("whero").querySelector("p"), more = p.querySelector(".more");
	$("whero").querySelector("h1").textContent = ACCUEIL.titre;
	p.textContent = ACCUEIL.texte; if(more) p.append(more);
}
{ const l = rdvLine(); $("wnote").innerHTML = l || ""; $("wnote").hidden = !l; }
function showWelcome(on){ $("welcome").classList.toggle("gone", !on); document.body.classList.toggle("welcoming", on); }
function enter(){
	musicWanted = $("musicPref").checked; store.set("music", musicWanted);
	if(musicWanted) Audio.enable(); else Audio.disable();
	if(!entered) countOnce(`entree/${profile || "sans-profil"}`, "Entrée sur le campus");
	showWelcome(false);
	refreshHud();
	if(entered){ if(current) openPanel(current); return; }
	entered = true;
	if(vitrine){ vitrine = false; applyAmbiance(false, 3); }          // l'heure et la météo réelles reviennent en fondu
	controls.autoRotate = false;
	$("hud").classList.add("on"); $("pins").classList.add("on");
	buildPins();
	if(!store.get("introSeen", false) && !reduceMotion) playIntro();
	else { flyHome(2.4); setTimeout(afterArrival, 2300); }
}
const startHint = () => isPhone() ? "Fais défiler les cartes du bas pour visiter 👇" : "Commence par l'Hôtel Académique : touche-le pour entrer 🏛️";
function afterArrival(){
	$("dock").classList.add("on");
	if(BORNE) return;
	if(!store.get("onboarded", false)) setTimeout(() => startCoach(), 600);
	else setTimeout(() => !gamePaused && toast(stamps.has("ha") ? "Content de te revoir sur le campus 👋" : startHint(), 4500), 500);
}
$("btnProfile").addEventListener("click", () => { closePanel(); showWelcome(true); document.querySelector(".profile[aria-pressed=true]")?.focus({ preventScroll:true }); });
addEventListener("keydown", e => { if(e.key === "Escape" && entered && document.body.classList.contains("welcoming")) showWelcome(false); });          // changer de profil : Échap referme sans rien changer
$("btnTheme").addEventListener("click", e => { e.stopPropagation(); $("ambiance").hidden = !$("ambiance").hidden; });
$("btnMetro").addEventListener("click", () => {
	Audio.play("pop"); store.set("metroSeen", true); $("btnMetro").classList.remove("pulse");
	if(tour) stopTour();
	if(current === "nav:metro") closePanel(); else openPanel("nav:metro");
});
if(!store.get("metroSeen", false)) $("btnMetro").classList.add("pulse");      // il clignote doucement tant qu'on ne l'a pas essayé
$("btnMore").addEventListener("click", e => { e.stopPropagation(); Audio.play("pop"); $("ambiance").hidden = !$("ambiance").hidden; });
$("moreProfile").addEventListener("click", () => { $("ambiance").hidden = true; $("btnProfile").click(); });
$("moreMusic").addEventListener("click", () => $("btnMusic").click());
document.addEventListener("click", e => { if(!$("ambiance").hidden && !e.target.closest("#ambiance") && !e.target.closest("#btnTheme") && !e.target.closest("#btnMore")) $("ambiance").hidden = true; });
$("btnMusic").addEventListener("click", () => {
	if(Audio.on){ Audio.disable(); musicWanted = false; } else { Audio.enable(); musicWanted = true; }
	store.set("music", musicWanted); $("musicPref").checked = musicWanted; refreshHud();
});
$("btnHome").addEventListener("click", () => { closePanel(); if(street) endStreet(); if(mode !== "ext") exitInterior(); else flyHome(1.4); });
/* Vue piéton : la caméra descend à hauteur d'yeux, sur le trottoir le plus proche de l'endroit regardé ; on tourne la tête
   (glisser), on avance (clic droit glissé ou deux doigts), on s'approche (molette). Le bouton 🚶 ou ⌂ ramène la vue d'ensemble. */
let street = null;
const STREET_EYE = 1.45;
function startStreet(){
	if(mode !== "ext" || walk || cine || riding || intro) return;
	closePanel(); setHover(null); if(tour) stopTour();
	let x = controls.target.x, z = controls.target.z;
	// un point libre : ni dans un bâtiment, ni sur la chaussée
	const ok = (a, b) => !city.inBuilding(a, b, .4) && city.roadGap(a, b).g > .2 && !inCitadel(a, b);
	if(!ok(x, z)){ let found = null; for(let r = .5; r < 25 && !found; r += .5) for(let k = 0; k < 16; k++){ const a = k/16*Math.PI*2, px = x + Math.cos(a)*r, pz = z + Math.sin(a)*r; if(ok(px, pz)){ found = [px, pz]; break; } } if(found) [x, z] = found; }
	const dir = V(controls.target.x - camera.position.x, 0, controls.target.z - camera.position.z).normalize();
	// on regarde dans l'axe de la rue la plus proche (le sens le plus proche de la vue d'avant), pas dans une façade
	const rg = city.roadGap(x, z);
	if(rg.best){ const [, ax, az, bx, bz] = rg.best, l = Math.hypot(bx - ax, bz - az) || 1; let ux = (bx - ax)/l, uz = (bz - az)/l; if(ux*dir.x + uz*dir.z < 0){ ux = -ux; uz = -uz; } dir.set(ux, 0, uz); }
	// pas de tronc juste devant les yeux : on avance le long de la rue jusqu'à une place dégagée
	const clear = (px, pz) => trees.every(t => Math.hypot(t.x - px, t.z - pz) > 1.1 && Math.hypot(t.x - (px + dir.x*2), t.z - (pz + dir.z*2)) > .9);
	for(let n = 0; n < 8 && !clear(x, z); n++){ x += dir.x*1.5; z += dir.z*1.5; }
	street = { limits, near:camera.near, fov:camera.fov, rotate:controls.autoRotate };
	applyLimits({ minDistance:.15, maxDistance:2.5, minPolarAngle:.75, maxPolarAngle:2.05, box:limits.box });
	controls.autoRotate = false;
	camera.near = .15; camera.fov = innerWidth < innerHeight ? 64 : 55; camera.updateProjectionMatrix();
	fly = { k:0, dur:1.6, p0:camera.position.clone(), t0:controls.target.clone(), p1:V(x - dir.x*.6, STREET_EYE, z - dir.z*.6), t1:V(x + dir.x*1.4, STREET_EYE - .05, z + dir.z*1.4) };
	$("btnStreet").setAttribute("aria-pressed", "true"); document.body.classList.add("street");
	toast("🚶 Vue piéton · glisse pour regarder autour, clic droit (ou deux doigts) pour avancer · 🚶 pour remonter", 4200);
	Audio.play("pop");
}
function endStreet(){
	if(!street) return;
	const S0 = street; street = null;
	applyLimits(S0.limits); controls.autoRotate = S0.rotate;
	camera.near = S0.near; camera.fov = S0.fov; camera.updateProjectionMatrix();
	$("btnStreet").setAttribute("aria-pressed", "false"); document.body.classList.remove("street");
}
$("btnStreet").addEventListener("click", () => { if(street){ endStreet(); flyHome(1.4); } else startStreet(); });

$("close").addEventListener("click", closePanel);
addEventListener("keydown", e => { if(e.key === "Escape" && !$("lead").hidden){ closeLead(); return; } if(e.key === "Escape"){ closePanel(); $("ambiance").hidden = true; if(intro) endIntro(); if(coach) endCoach(); if(tour) stopTour(); } });

/* ---------- Épingles : formations (grandes) et lieux de vie (petites) ---------- */
let pins = [];
function buildPins(){
	$("pins").innerHTML = "";
	let list;
	if(mode !== "ext") list = interiors[mode].pins.map(p => ({ ...p, act:() => interiorAction(p.id), place: interiors[mode].zone ? p.id : undefined }));
	else list = [
		...Object.entries(PLACES).filter(([id]) => id !== "wenov").map(([id,p]) => ({ id, icon:p.icon, name:p.name, pos:p.pin, act:() => selectPlace(id), place:id, game:!!GAME_AT[id] })),
		...Object.entries(LIFE).filter(([,p]) => p.pin).map(([id,p]) => ({ id, icon:p.icon, name:p.name, pos:p.pin, act:() => selectPlace(id), place:id, life:true, game:!!GAME_AT[id] }))
	];
	pins = list.map(p => {
		const b = document.createElement("button");
		b.className = "pin" + (p.life ? " life" : "") + (p.game ? " hasgame" : "");
		b.setAttribute("aria-label", p.name);
		const done = p.place && (mode === "eura" ? euraStamps.has(p.place) : stamps.has(p.place) || found.has(p.place));
		b.innerHTML = `<span><em>${p.icon}</em><i>${p.name}</i><s>${done ? "✓" : ""}</s></span>`;
		b.addEventListener("click", p.act);
		if(p.place){ b.addEventListener("mouseenter", () => setHover(p.place)); b.addEventListener("mouseleave", () => setHover(null)); }
		$("pins").appendChild(b);
		return { ...p, el:b, v:V(...p.pos) };
	});
}
// taille de la fenêtre lue une fois par redimensionnement : la relire à chaque image (innerWidth, innerHeight) forçait une mise en page
let viewW = innerWidth, viewH = innerHeight; addEventListener("resize", () => { viewW = innerWidth; viewH = innerHeight; });
const v3 = new THREE.Vector3(), v3b = new THREE.Vector3();
function updatePins(){
	const W = viewW, Hh = viewH, shown = [];
	// sur téléphone, la fiche ouverte ne laisse qu'une bande de ciel : seule l'épingle du lieu affiché y reste
	const solo = W <= 720 && panelShift && current, TOP = W <= 720 ? 112 : 96;     // sous la barre du haut
	for(const p of pins){
		v3.copy(p.v).project(camera);
		let x = (v3.x*.5 + .5)*W, y = (-v3.y*.5 + .5)*Hh, edge = false, hide = false;
		const behind = v3.z > 1;
		if(solo && p.place !== current) hide = true;
		else if(p.life){
			const dist = camera.position.distanceTo(p.v);
			p.far = p.far ? dist > 215 : dist > 240;          // hystérésis : pas de clignotement au seuil
			hide = behind || p.far;
		} else if(mode === "ext" && !behind && y < TOP && p.place && (() => { const t = (PLACES[p.place] || LIFE[p.place]).target; if(!t) return false; v3b.set(...t).project(camera); const tx = (v3b.x*.5+.5)*W, ty = (-v3b.y*.5+.5)*Hh; return v3b.z < 1 && tx > 0 && tx < W && ty > 0 && ty < Hh; })()){
			y = TOP;      // le bâtiment est à l'écran : l'épingle reste en haut, sans flèche
		} else if(mode === "ext" && W <= 720 && (behind || x < 16 || x > W - 16 || y < TOP || y > Hh - (carouselOn ? 170 : 80))){
			hide = true;
		} else if(mode === "ext" && W > 720 && (behind || x < 40 || x > W - 40 || y < TOP || y > Hh - 30)){
			// lieu hors champ : l'épingle reste collée au bord, avec une flèche
			if(behind){ x = W - x; y = Hh - y; }
			const cx = W/2, cy = Hh/2, dx = x - cx, dy = y - cy;
			const k = Math.min((W/2 - 70)/Math.abs(dx || 1e-6), (Hh/2 - 70)/Math.abs(dy || 1e-6));
			x = cx + dx*Math.min(k, 1e6); y = cy + dy*Math.min(k, 1e6) + 30;
			edge = true;
		} else if(behind) hide = true;
		p.nx = x; p.ny = y; p.nedge = edge; p.nhide = hide;
		if(!hide) shown.push(p);
	}
	// lisibilité : les épingles des bâtiments ne se recouvrent jamais (elles s'empilent),
	// et une petite épingle « vie de campus » s'efface si elle cache le nom d'un bâtiment
	// (l'épingle active déplie son nom : on la remesure)
	const box = p => { if(!p.w || p.place === hovered){ p.w = p.el.offsetWidth || 120; p.h = p.el.offsetHeight || 36; } return [p.nx - p.w/2 - 4, p.ny - p.h - 10, p.nx + p.w/2 + 4, p.ny + 4]; };
	const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
	const big = shown.filter(p => !p.life).sort((a, b) => a.nedge - b.nedge), placed = [];
	for(const p of big){
		box(p); p.nx = Math.min(Math.max(p.nx, p.w/2 + 8), W - p.w/2 - 8);      // jamais coupée par le bord de l'écran
		for(let n=0; n<4; n++){
			const o = placed.find(q => hit(box(p), q)); if(!o) break;
			p.ny = o[3] + p.h + 12;                              // juste en dessous de l'épingle déjà placée…
			if(p.ny > Hh - 70) p.ny = o[1] - 6;                  // …ou au-dessus si on sort de l'écran
		}
		placed.push(box(p));
	}
	for(const p of shown) if(p.life && placed.some(r => hit(box(p), r))) p.nhide = true;
	for(const p of pins){
		if(p.nhide !== p.hid){ p.el.classList.toggle("hidden", p.nhide); p.hid = p.nhide; }
		if(p.nhide) continue;
		if(p.nedge !== p.edge){ p.el.classList.toggle("edge", p.nedge); p.edge = p.nedge; p.w = 0; }
		const rx = Math.round(p.nx), ry = Math.round(p.ny);
		if(rx !== p.rx || ry !== p.ry){ p.rx = rx; p.ry = ry; p.el.style.transform = `translate3d(${rx}px,${ry}px,0) translate(-50%,-100%)`; }
	}
}
/* ---------- Quartier Euratechnologies : on y entre depuis Wenov, on y circule de lieu en lieu ---------- */
function focusEura(id, open = true){
	const p = interiors.eura && interiors.eura.places[id];
	if(!p){ if(open && (LIFE[id] || PLACES[id])) openPanel(id); return; }
	flyTo(V(...p.cam), V(...p.target), 1.4);
	if(open){ openPanel(id); Audio.play("pop"); euraStamp(id); }
}
function euraStamp(id){
	if(!EURA_STAMPS.includes(id) || euraStamps.has(id)) return;
	euraStamps.add(id); store.set("euraStamps", [...euraStamps]); discovered();
	for(const pin of pins) if(pin.place === id) pin.el.querySelector("s").textContent = "✓";
	const n = euraStamps.size, p = PLACES[id] || LIFE[id];
	setTimeout(() => {
		Audio.play("stamp"); buzz([20, 60, 30]);
		toast(n === EURA_STAMPS.length ? "🏅 Quartier Euratechnologies complété : tous les tampons sont dans ton carnet !" : `Tampon Euratechnologies : ${p.name} (${n}/${EURA_STAMPS.length})`, 3200);
		if(n === EURA_STAMPS.length){ Audio.play("win"); setTimeout(() => { if(tour) pauseTour(true); openBadge(); }, 2600); }
	}, 900);
}
/* ---------- Badge « Explorateur Euratechnologies » : une image carrée à partager (stories, réseaux) ---------- */
let badgeBlob = null;
function drawBadge(){
	const S = 1080, c = document.createElement("canvas"); c.width = c.height = S; const x = c.getContext("2d");
	const g = x.createLinearGradient(0, 0, S, S); g.addColorStop(0, "#1e305e"); g.addColorStop(1, "#0b4f6c"); x.fillStyle = g; x.fillRect(0, 0, S, S);
	x.fillStyle = "rgba(33,182,206,.08)"; for(let i=0;i<14;i++){ x.beginPath(); x.arc(S/2, 470, 120 + i*42, 0, 7); x.lineWidth = 2; x.strokeStyle = "rgba(33,182,206,.12)"; x.stroke(); }
	// médaille
	x.beginPath(); x.arc(S/2, 440, 250, 0, 7); x.fillStyle = "#21b6ce"; x.fill();
	x.beginPath(); x.arc(S/2, 440, 226, 0, 7); x.fillStyle = "#fff8ec"; x.fill();
	x.textAlign = "center"; x.fillStyle = "#0b7a8e"; x.font = "700 34px Inter, Arial"; x.fillText("BADGE", S/2, 300);
	x.fillStyle = "#1e305e"; x.font = "300 64px Tiempos Headline, Newsreader, Times New Roman,serif"; x.fillText("Explorateur", S/2, 380);
	x.font = "300 46px Tiempos Headline, Newsreader, Times New Roman,serif"; x.fillText("Euratechnologies", S/2, 440);
	const icons = EURA_STAMPS.map(id => (PLACES[id] || LIFE[id]).icon);
	x.font = "64px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";
	icons.forEach((ic, i) => x.fillText(ic, S/2 - 165 + i*110, 545));
	// ruban
	x.fillStyle = "#f2c63c"; x.beginPath(); x.moveTo(S/2 - 300, 690); x.lineTo(S/2 + 300, 690); x.lineTo(S/2 + 270, 760); x.lineTo(S/2 + 300, 830); x.lineTo(S/2 - 300, 830); x.lineTo(S/2 - 270, 760); x.closePath(); x.fill();
	x.fillStyle = "#1e305e"; x.font = "700 34px Inter, Arial"; x.fillText("4 / 4 tampons · quartier Wenov", S/2, 772);
	x.fillStyle = "#fff8ec"; x.font = "700 30px Inter, Arial"; x.fillText("Wenov · Campus Cyber · Blan-Lafont · squares des pionnières", S/2, 900);
	x.fillStyle = "rgba(255,248,236,.75)"; x.font = "700 26px Inter, Arial";
	x.fillText(`Campus FGES en 3D · École du Numérique · ${new Date().toLocaleDateString("fr-FR", { month:"long", year:"numeric" })}`, S/2, 960);
	return new Promise(res => { const logo = new Image(); logo.onload = () => { x.fillStyle = "#fff8ec"; const w = 300, h = w*logo.height/logo.width; x.beginPath(); x.roundRect(S/2 - w/2 - 18, 40, w + 36, h + 28, 18); x.fill(); x.drawImage(logo, S/2 - w/2, 54, w, h); res(c); }; logo.onerror = () => res(c); logo.src = "img/logo-fges.png"; });
}
function openBadge(){
	$("badge").hidden = false; Audio.play("pop");
	drawBadge().then(c => { $("badgeImg").src = c.toDataURL("image/png"); c.toBlob(b => badgeBlob = b, "image/png"); });
}
$("badge").addEventListener("click", async e => {
	const b = e.target.closest("[data-badge]");
	if(e.target === $("badge") || (b && b.dataset.badge === "close")){ $("badge").hidden = true; return; }
	if(!b || !badgeBlob) return;
	const file = new File([badgeBlob], "badge-explorateur-euratechnologies.png", { type:"image/png" });
	const url = location.origin + location.pathname;
	if(b.dataset.badge === "share" && navigator.canShare && navigator.canShare({ files:[file] })){
		try { await navigator.share({ files:[file], title:"Explorateur Euratechnologies", text:`J'ai exploré le quartier de l'École du Numérique en 3D avec la FGES 🏅 ${url}` }); } catch(x){}
		return;
	}
	if(b.dataset.badge === "share" && navigator.share){ try { await navigator.share({ title:"Explorateur Euratechnologies", text:"J'ai exploré le quartier de l'École du Numérique en 3D avec la FGES 🏅", url }); } catch(x){} return; }
	const a = document.createElement("a"); a.href = URL.createObjectURL(badgeBlob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
});
// vs : la station de Vauban d'où l'on part (Cormontaigne ou Port de Lille)
function goEura(id, vs){
	if(mode === "eura"){ if(id) focusEura(id); return; }
	if(mode === "wenovin"){ enterInterior("eura", () => id && focusEura(id), true); return; }
	vs = vs || store.get("lastStation", "cormontaigne");
	store.set("lastStation", vs);
	rideMetro(true, () => loadInterior("eura").then(() => placeIn("eura")), () => {
		// première venue : visite guidée du quartier ; ensuite, droit au lieu demandé
		const first = !store.get("euraToured", false);
		const p = interiors.eura.places[id || "wenov"];
		playCine(interiors.eura.arrival, "arrive", V(...p.cam), V(...p.target), () => {
			if(dayAfterRide){ const k = dayAfterRide; dayAfterRide = null; startTour(false, k); }
			else if(first){ store.set("euraToured", true); startTour(); }
			else if(id) focusEura(id);
			else toast(WELCOME.eura, 4200);
		});
	}, vs);
}
// retour vers Vauban : la rame quitte Canteleu en 3D, trajet, puis elle entre en station à Cormontaigne ou Port de Lille
function rideBack(vs, then){
	if(!vStations[vs]) vs = "cormontaigne";
	store.set("lastStation", vs);
	const p = LIFE[vs];
	playCine(interiors.eura.arrival, "depart", camera.position.clone(), controls.target.clone(), () => {
		rideMetro(false, () => placeExt(vs), () => {
			playCine(vStations[vs], "arrive", V(...p.cam), V(...p.target), () => { if(then) then(); else toast(`Retour au campus Vauban par ${p.name.replace("Métro ", "la station ")} 👋`, 3200); });
		}, vs);
	});
}
/* ---------- À pied jusqu'au métro : promenade en vue piéton le long des panneaux « M » ---------- */
let walk = null;
const WALK_EYE = 1.5;          // ≈ 2,7 m : un peu au-dessus des passants, sous les plaques de rue
function walkTo(id){
	const R = landmarks.routes && landmarks.routes[id], st = (MAP.stations || []).find(s => s.id === id);
	if(!R || R.length < 2 || !st || mode !== "ext" || cine || riding) return;
	closePanel(); setHover(null); stopTour && stopTour();
	const pts = [];
	for(const [x, z] of R){ const q = pts[pts.length - 1]; if(!q || Math.hypot(q.x - x, q.z - z) > 1.5) pts.push(V(x, WALK_EYE, z)); }
	pts.push(V(st.x, WALK_EYE, st.z));
	// sur le trottoir de droite, pas au milieu de la chaussée : chaque point s'écarte jusqu'à 0,6 au-delà du bord de la rue
	for(let i = 1; i < pts.length - 1; i++){
		const a = pts[i-1], c = pts[i+1], dx = c.x - a.x, dz = c.z - a.z, l = Math.hypot(dx, dz) || 1, rx = -dz/l, rz = dx/l;
		const g = city.roadGap(pts[i].x, pts[i].z).g, sh = THREE.MathUtils.clamp(.6 - g, 0, 4);
		if(sh > 0 && !city.inBuilding(pts[i].x + rx*sh, pts[i].z + rz*sh, .3)){ pts[i].x += rx*sh; pts[i].z += rz*sh; }
	}
	const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal"), len = curve.getLength();
	// tracé au sol : tirets bleus FGES, au-dessus des rues et des trottoirs
	const B = [], N = Math.floor(len/1.2), hw = .32;
	for(let i = 0; i < N; i += 2){
		const a = curve.getPointAt(i/N), b = curve.getPointAt(Math.min(1, (i + 1.3)/N)), dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, nx = -dz/l*hw, nz = dx/l*hw;
		B.push(a.x + nx, .2, a.z + nz, a.x - nx, .2, a.z - nz, b.x - nx, .2, b.z - nz, a.x + nx, .2, a.z + nz, b.x - nx, .2, b.z - nz, b.x + nx, .2, b.z + nz);
	}
	const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(B, 3));
	const line = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color:"#21b6ce", side:THREE.DoubleSide, polygonOffset:true, polygonOffsetFactor:-6, polygonOffsetUnits:-12 }));
	line.renderOrder = 2; scene.add(line);
	walk = { id, curve, len, line, k:0, dur:THREE.MathUtils.clamp(len/22, 10, 22), look:curve.getPointAt(.02).clone(), near:camera.near, fov:camera.fov };
	fly = null; controls.enabled = false;
	camera.near = .3; camera.fov = innerWidth < innerHeight ? 62 : 50; camera.updateProjectionMatrix();
	document.body.classList.add("riding", "walking"); $("cineSkip").hidden = false;
	toast(`🚶 À pied vers le métro ${st.name} · environ ${Math.round(len/MAP.S/10)*10} m en suivant les panneaux « M »`, 4200);
	Audio.play("pop");
}
function updateWalk(dt){
	const W = walk;
	W.k = Math.min(1, W.k + dt/W.dur);
	const u = W.k < .08 ? (W.k/.08)**2*.04 : W.k > .92 ? 1 - ((1 - W.k)/.08)**2*.04 : .04 + (W.k - .08)/.84*.92;      // départ et arrivée en douceur
	const p = W.curve.getPointAt(u), ahead = W.curve.getPointAt(Math.min(1, u + 14/W.len));
	ahead.y = WALK_EYE - .15;
	W.look.lerp(ahead, Math.min(1, dt*3));
	camera.position.copy(p); camera.position.y += Math.sin(W.k*W.dur*7.5)*.03;        // le pas
	controls.target.copy(W.look); camera.lookAt(W.look);
	if(W.k >= 1) endWalk(false);
}
function endWalk(skipped){
	if(!walk) return;
	const W = walk; walk = null;
	scene.remove(W.line); W.line.geometry.dispose(); W.line.material.dispose();
	camera.near = W.near; camera.fov = W.fov; camera.updateProjectionMatrix();
	document.body.classList.remove("riding", "walking"); $("cineSkip").hidden = true; controls.enabled = true;
	if(!skipped) Audio.play("good");
	selectPlace(W.id);          // la fiche de la station s'ouvre : il ne reste qu'à prendre la ligne 2
}
/* Cinématiques de métro en 3D (arrivée ou départ de la rame dans une station souterraine) */
let cine = null;
function playCine(A, kind, a, b, done){
	if(!A || reduceMotion){ if(kind === "arrive"){ camera.position.copy(a); controls.target.copy(b); } done(); return; }
	controls.enabled = false; $("pins").classList.remove("on"); $("dock").classList.remove("on");
	A.start(kind, a, b);
	cine = { A, kind, done, end:[a.clone(), b.clone()], fov:camera.fov };
	$("cineSkip").hidden = false;
	cine.chime = setTimeout(() => Audio.play("good"), kind === "arrive" ? 4500 : 3400);     // portes qui s'ouvrent / se ferment
	cine.voice = setTimeout(() => announce(kind === "arrive" ? (A.name || "") : "Attention à la fermeture des portes."), kind === "arrive" ? 3800 : 2700);
}
function endArrival(skipped){
	if(!cine) return;
	const cine0 = cine, { A, kind, done, end } = cine; clearTimeout(cine.chime); clearTimeout(cine.voice); cine = null;
	A.stop(); controls.enabled = true; $("pins").classList.add("on"); $("cineSkip").hidden = true; $("fade").classList.remove("on");
	$("dock").classList.add("on");
	if(camera.fov !== cine0.fov){ camera.fov = cine0.fov; camera.updateProjectionMatrix(); }
	if(skipped && kind === "arrive"){ camera.position.copy(end[0]); controls.target.copy(end[1]); }
	done();
}
$("cineSkip").addEventListener("click", () => { Audio.play("pop"); if(walk) endWalk(true); else endArrival(true); });
function interiorAction(id){
	if(mode === "eura"){ focusEura(id); return; }
	if(mode === "wenovin"){
		if(id === "sortir") exitInterior();
		else if(id === "robot") openGame("spi");
		else if(id === "biolab") openGame("dmb");
		else if(id === "rancon") openGame("cyber");
		else if(id === "gaming") openGame("info");
		else if(id === "boutique") openGame("ebmd", "boutique");      // Courée : l'autre version du jeu du master
		else if(id === "telephone") openGame("ebmd");
		else { const I = interiors.wenovin, p = I.spots[id]; if(p) flyTo(V(...p.cam), V(...p.target), 1.2); openPanel(id === "salle" ? "wenov" : id); Audio.play("pop"); }
		return;
	}
	if(mode === "bibli"){
		const T = { accueil:"🛎️ L'accueil : prêt, retour et réservation des salles. Ouvert du lundi au vendredi de 8 h 30 à 20 h, le samedi de 8 h 30 à 17 h.",
			lecture:"💡 La salle de lecture : 338 places au calme, des prises à chaque table et le wifi.",
			rayons:"📚 Environ 300 000 ouvrages et 3 300 revues imprimées, en plus des ressources en ligne.",
			groupes:"👥 Les salles de travail en groupe se réservent à l'accueil ou en ligne, avec un écran pour présenter.",
			mezzanine:"🪜 À l'étage, la mezzanine : d'autres rayonnages et des tables face à la salle." };
		if(id === "sortir") exitInterior(); else { toast(T[id], 4200); Audio.play("pop"); }
		return;
	}
	if(id === "comptoir") openGame("gestion");
	else if(id === "salles") openPanel("falise");
	else if(id === "sortir") exitInterior();
	else if(id === "cloches"){ Audio.play("chime"); if(!Audio.on) toast("🔔 Dong ! (active le son 🎵 pour entendre les cloches)", 2600); }
	else if(id === "vitraux"){ interiors.chapelle.lightUp(); Audio.play("stamp"); toast("Les vitraux ont été restaurés en 2020 avec toute la chapelle ✨", 3600); }
}

/* ---------- Survol et clic dans la scène ---------- */
let hovered = null;
const placeMats = id => (PLACES[id] && PLACES[id].mats) ? Object.values(PLACES[id].mats) : (city.pois[id] ? city.pois[id].mats : (id === "chapelle" ? Object.values(PLACES.ha.mats) : []));
let tinted = new Set(), matchSet = new Set();
function tint(id, on){
	for(const m of placeMats(id)) if(m){
		if(m.map) on ? m.color.setRGB(1.25,1.18,1.08) : m.color.setRGB(1,1,1);
		else if(m.emissive && m.emissiveMap == null) on ? m.emissive.setRGB(.09,.055,.02) : m.emissive.setRGB(0,0,0);
	}
}
function refreshTints(){
	const want = new Set(matchSet); if(hovered) want.add(hovered);
	for(const id of tinted) if(!want.has(id)) tint(id, false);
	for(const id of want) if(!tinted.has(id)) tint(id, true);
	tinted = want;
}
function setHover(id){
	if(hovered === id) return;
	hovered = id;
	for(const p of pins){ p.el.classList.toggle("hover", p.place === id && !!id); p.w = 0; }
	refreshTints();
	renderer.domElement.style.cursor = id ? "pointer" : "";
}
/* Résultats de recherche : les bâtiments concernés s'allument, avec le nombre de formations. */
function setMatches(counts){
	matchSet = new Set(counts ? Object.keys(counts) : []);
	for(const p of pins){
		if(p.life || !p.place) continue;
		const n = counts && counts[p.place];
		p.el.classList.toggle("match", !!n);
		p.el.classList.toggle("dim", !!counts && !n);
		let b = p.el.querySelector(".cnt");
		if(n){ if(!b){ b = document.createElement("b"); b.className = "cnt"; p.el.querySelector("span").appendChild(b); } b.textContent = n; }
		else if(b) b.remove();
	}
	refreshTints();
}
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
function hitAt(cx, cy){
	ptr.set(cx/innerWidth*2-1, -(cy/innerHeight)*2+1);
	ray.setFromCamera(ptr, camera);
	return ray.intersectObjects(mode !== "ext" ? (interiors[mode].pickables || []) : pickables, false)[0] || null;      // le quartier et Wenov n'ont pas de bâtiment cliquable
}
let down = null, lastChime = -99;
renderer.domElement.addEventListener("pointerdown", e => { down = { x:e.clientX, y:e.clientY }; if(tour && !tour.paused) pauseTour(true); });
renderer.domElement.addEventListener("pointerup", e => {
	if(!down || !entered || intro) return;
	const moved = Math.hypot(e.clientX-down.x, e.clientY-down.y); down = null;
	if(moved >= 7) return;
	const hit = hitAt(e.clientX, e.clientY);
	if(!hit) return;
	if(mode !== "ext"){ if(hit.object.userData.spot) interiorAction(hit.object.userData.spot); return; }
	if(hit.object.userData.chime) ringBells();
	selectPlace(hit.object.userData.place);
});
renderer.domElement.addEventListener("pointermove", e => {
	if(!entered || e.pointerType !== "mouse" || e.buttons || intro) return;
	const hit = hitAt(e.clientX, e.clientY);
	if(mode !== "ext"){ renderer.domElement.style.cursor = hit ? "pointer" : ""; return; }
	setHover(hit ? hit.object.userData.place : null);
});
function ringBells(){
	const now = clock.elapsedTime;
	if(now - lastChime < 8) return;
	lastChime = now;
	Audio.play("chime");
	setTimeout(scarePigeons, 250);
	if(!Audio.on) toast("🔔 Dong ! (active le son 🎵 pour entendre le carillon)", 2600);
}

/* ---------- Panneau ---------- */
/* L'étiquette de l'école ; data-ecole, posé sur une carte ou sur le panneau, y règle les couleurs --ec (voir index.html). */
const ECOLES = { FGES:"FGES", ISEA:"ISEA", EDN:"École du Numérique" };
const ecoleTag = f => `<span class="school s-${f.school}">${ECOLES[f.school]}</span>`;
function formationCard(f){
	const meta = [f.seats ? `${f.seats} places` : null, f.rhythm].filter(Boolean).join(" · ");
	const game = GAMES[f.id];
	return `<article class="fcard ${game ? "has-game" : ""}" data-ecole="${f.school}">
		<div class="top">${ecoleTag(f)}<button class="fav" data-fav="${f.id}" aria-pressed="${favs.has(f.id)}" aria-label="Ajouter au carnet">${favs.has(f.id) ? "♥" : "♡"}</button></div>
		<h4 data-detail="${f.id}" role="button" tabindex="0" style="cursor:pointer">${f.name}</h4><p class="meta">${meta}</p><p class="pitch">${f.pitch}</p>
		<button class="btn alt" data-detail="${f.id}" style="margin-top:10px;padding:10px">📖 Programme, débouchés, admission</button>
		${game ? `<button class="play" data-game="${f.id}">${GAME_INFO[game].icon} Jouer : ${GAME_INFO[game].title}</button>` : ""}
		<div class="row">${game ? `<span class="soon ok">${GAME_INFO[game].icon} ${GAME_INFO[game].title}</span>` : `<span class="soon">🎮 Mini-jeu bientôt</span>`}<a class="link" href="${f.url}" target="_blank" rel="noopener">Voir la fiche →</a></div>
	</article>`;
}
const listFor = place => F.filter(f => f.place === place && PROFILES[profile].levels.includes(f.level));
function groupBySchool(list){
	const order = ["FGES","ISEA","EDN"], names = { FGES:"FGES", ISEA:"ISEA · École d'expertise et d'audit", EDN:"École du Numérique" };
	return order.filter(s => list.some(f => f.school === s))
		.map(s => `<h3>${names[s]}</h3>` + list.filter(f => f.school === s).map(formationCard).join("")).join("");
}
function otherPlaceHint(place){
	const others = ["falise","wenov","ha"].filter(p => p !== place && listFor(p).length);
	return others.length ? `Pour ton profil, va plutôt voir : <b>${others.map(p => PLACES[p].name).join("</b> ou <b>")}</b>.` : "";
}
function haBody(){
	const tip = `<div class="tipline">🔔 Psst… touche la tour de l'horloge.</div>`;
	if(profile === "lycee") return `<h3>Ton parcours</h3><ol class="steps">
		<li><b>Explore</b> le bâtiment Michel Falise (juste derrière) et Wenov : c'est là qu'ont lieu les licences.</li>
		<li><b>Joue</b> et garde les formations qui te plaisent dans ton carnet avec le ♡.</li>
		<li><b>Candidate</b> sur Parcoursup en formulant tes vœux.</li></ol>
		<a class="btn main" href="https://www.parcoursup.gouv.fr/" target="_blank" rel="noopener">Ouvrir Parcoursup</a>
		<button class="btn alt" data-carnet>📒 Voir mon carnet</button>${tip}`;
	if(profile === "bac3") return `<h3>Ton parcours</h3><ol class="steps">
		<li><b>Explore</b> Michel Falise (masters FGES et ISEA) et Wenov (masters du numérique et de la finance).</li>
		<li><b>Garde</b> tes masters préférés dans ton carnet avec le ♡.</li>
		<li><b>Candidate</b> en M1 sur Mon Master. En M2 ou hors Espace économique européen : plateforme Agora.</li></ol>
		<a class="btn main" href="https://www.monmaster.gouv.fr/" target="_blank" rel="noopener">Ouvrir Mon Master</a>
		<button class="btn alt" data-carnet>📒 Voir mon carnet</button>${tip}`;
	return `<h3>Formation continue</h3>${listFor("ha").map(formationCard).join("")}
		<div class="empty">Les autres DU sont au bâtiment Michel Falise (ISEA) et à Wenov (cyber, IA).</div>${tip}`;
}
/* Découverte du campus : la part des lieux, des intérieurs et des mini-jeux déjà vus, en un seul pourcentage.
   Chaque famille propose sa prochaine étape, pour donner envie d'aller voir ce qui reste. */
function discovery(){
	// les épingles n'existent qu'une fois le quartier construit ; on suggère d'abord les lieux à mini-jeu, les stations de métro en dernier
	const life = Object.keys(LIFE).filter(id => LIFE[id].pin && LIFE[id].zone !== "eura").sort((a, b) => !!GAME_AT[b] - !!GAME_AT[a] || !!LIFE[a].metro - !!LIFE[b].metro);
	const lieux = [...Object.keys(PLACES).filter(id => id !== "wenov"), ...life];
	const eura = EURA_STAMPS;
	const gk = Object.keys(GAME_INFO);
	const parts = [
		{ icon:"🏛️", label:"Lieux de Vauban", got:lieux.filter(id => stamps.has(id) || found.has(id)).length, total:lieux.length,
			next:(id => id && { name:(PLACES[id] || LIFE[id]).name, attr:`data-place="${id}"` })(lieux.find(id => !stamps.has(id) && !found.has(id))) },
		{ icon:"✨", label:"Intérieurs", got:INSIDE.filter(([k]) => inside.has(k)).length, total:INSIDE.length,
			next:(i => i && { name:i[2], attr:i[0] === "wenovin" ? `data-place="wenov"` : `data-go="${i[0]}"` })(INSIDE.find(([k]) => !inside.has(k))) },
		{ icon:"💡", label:"Euratechnologies", got:eura.filter(id => euraStamps.has(id)).length, total:eura.length,
			next:(id => id && { name:(PLACES[id] || LIFE[id]).name, attr:`data-place="${id}"` })(eura.find(id => !euraStamps.has(id))) },
		{ icon:"🎮", label:"Mini-jeux réussis", got:gk.filter(k => medals[k]).length, total:gk.length,
			next:(k => k && { name:GAME_INFO[k].title, attr:playAttr(k) })(gk.find(k => !medals[k])) }
	];
	const got = parts.reduce((s, p) => s + p.got, 0), total = parts.reduce((s, p) => s + p.total, 0);
	return { parts, pct:Math.round(100 * got / total) };
}
function discoveryHTML(){
	const { parts, pct } = discovery();
	const next = parts.find(p => p.next);
	return `<div class="disco"><div class="disco-top"><b>Campus découvert</b><span>${pct} %</span></div>
		<div class="disco-bar" role="progressbar" aria-label="Campus découvert" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
		<ul>${parts.map(p => `<li class="${p.got === p.total ? "got" : ""}"><span aria-hidden="true">${p.icon}</span>${p.label}<b>${p.got}/${p.total}</b></li>`).join("")}</ul>
		${next ? `<button class="disco-next" ${next.next.attr}><small>Prochaine découverte</small>${next.icon} ${next.next.name} <span aria-hidden="true">→</span></button>` : `<div class="disco-done">🎉 Tu as tout découvert. Bravo !</div>`}</div>`;
}
// à chaque découverte : la jauge du bouton Carnet suit, et un message salue chaque quart franchi (une seule fois)
function discovered(quiet){
	const { pct } = discovery();
	const b = document.querySelector('.dock [data-dock="carnet"]');
	if(b){ b.style.setProperty("--p", pct + "%"); b.title = `Mon carnet · campus découvert à ${pct} %`; }
	const q = Math.floor(pct / 25) * 25, best = store.get("discoBest", 0);
	if(q > best){
		store.set("discoBest", q);
		if(q && !quiet) setTimeout(() => toast(q === 100 ? "🎉 Campus découvert à 100 % : tu connais la FGES par cœur !" : `🧭 Campus découvert à ${q} % · la suite dans ton carnet 📒`, 3400), 4200);     // après le message du tampon
	}
}
function carnetBody(){
	const list = F.filter(f => favs.has(f.id));
	const st = Object.keys(PLACES).map(id => `<div class="stamp ${stamps.has(id) ? "got" : ""}"><i>${PLACES[id].icon}</i>${PLACES[id].name.replace("Bâtiment ","")}</div>`).join("");
	const lifeIds = Object.keys(LIFE).filter(id => LIFE[id].pin);
	const lf = lifeIds.map(id => `<span class="lifechip ${found.has(id) ? "got" : ""}" title="${LIFE[id].name}">${LIFE[id].icon}</span>`).join("");
	const gk = Object.keys(GAME_INFO), won = gk.filter(k => medals[k]);
	const md = gk.map(k => `<button class="medal ${medals[k] ? "got" : ""}" data-ecole="${F.find(f => f.id === GAME_INFO[k].fid).school}" ${playAttr(k)} title="${GAME_INFO[k].title}"><i>${medals[k] ? "🏅" : GAME_INFO[k].icon}</i><b>${GAME_INFO[k].title}</b><small>${medals[k] ? "Mention " + medals[k] : "À jouer"}${GAME_INFO[k].parcours ? ` · ${Object.keys(medalsSub[k] || {}).length}/${GAME_INFO[k].parcours.length} parcours` : ""}</small></button>`).join("");
	return `${discoveryHTML()}
		<h3>Mes médailles (${won.length}/${gk.length})</h3><div class="medals">${md}</div>
		<h3>Tampons de visite</h3><div class="stamps">${st}</div>
		${euraStamps.size >= EURA_STAMPS.length ? `<button class="badgebtn" data-openbadge><i>🏅</i><span><b>Badge Explorateur Euratechnologies</b><small>Revoir et partager mon badge</small></span></button>` : ""}
		<h3>Tampons Euratechnologies (${EURA_STAMPS.filter(id => euraStamps.has(id)).length}/${EURA_STAMPS.length})</h3><div class="stamps">${EURA_STAMPS.map(id => { const p = PLACES[id] || LIFE[id]; return `<div class="stamp ${euraStamps.has(id) ? "got" : ""}"><i>${p.icon}</i>${p.name.replace("Campus ", "").replace("Les squares des pionnières", "Pionnières")}</div>`; }).join("")}</div>
		<h3>Lieux de vie découverts (${lifeIds.filter(id => found.has(id)).length}/${lifeIds.length})</h3><div class="lifes">${lf}</div>
		<h3>Mes formations (${list.length})</h3>
		${list.length ? list.map(formationCard).join("") : `<div class="empty">Ton carnet est vide. Entre dans un bâtiment et touche ♡ sur une formation.</div>`}
		${list.length ? `<button class="btn main" data-plaquette>📄 Recevoir les plaquettes de mon carnet</button>` : ""}`;
}
function linksHTML(p){
	if(!p || !p.links || !p.links.length) return "";
	return `<h3>En savoir plus</h3><div class="links">` + p.links.map(l => `<a class="btn link-out" href="${l.url}" target="_blank" rel="noopener">${l.label}<span aria-hidden="true">↗</span></a>`).join("") + `</div>`;
}
const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" })[c]);
const norm = t => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const HAY = Object.fromEntries(F.map(f => { const d = DETAILS[f.id] || {}; return [f.id, norm([f.name, f.pitch, f.school, f.rhythm, (d.p || []).map(x => x.join(" ")).join(" "), d.j || "", d.a || "", d.k || "", PLACES[f.place] ? PLACES[f.place].name : ""].join(" "))]; }));
const LVL = { L:["prep","L"], M:["LP","M"], DU:["DU"], tout:["prep","L","LP","M","DU"] };
let fq = "", flv = "toi", panelBack = null;
function searchFormations(){
	const levels = flv === "toi" ? PROFILES[profile].levels : LVL[flv];
	const toks = norm(fq).split(/\s+/).filter(Boolean);
	return F.filter(f => levels.includes(f.level) && toks.every(t => HAY[f.id].includes(t)));
}
function renderFList(){
	const res = searchFormations(), by = {};
	res.forEach(f => (by[f.place] = by[f.place] || []).push(f));
	$("flist").innerHTML = res.length ? ["falise","wenov","ha"].filter(p => by[p]).map(p =>
		`<div class="grp"><h3>${PLACES[p].icon} ${PLACES[p].name} · ${by[p].length}</h3><button data-fly="${p}">📍 Voir</button></div>` +
		by[p].map(f => `<button class="frow" data-detail="${f.id}"><span class="tx"><b>${f.name}</b><small>${ecoleTag(f)} ${f.rhythm}</small></span>${GAMES[f.id] ? '<span class="g" title="Mini-jeu">🎮</span>' : ""}${favs.has(f.id) ? '<span class="g">♥</span>' : ""}<span class="chev">›</span></button>`).join("")
	).join("") : `<div class="noresult">Aucune formation ne correspond${fq ? ` à « ${esc(fq)} »` : ""}. Essaie un autre mot ou le filtre « Tout ».</div>`;
	setMatches(fq || flv !== "toi" ? Object.fromEntries(Object.entries(by).map(([k,v]) => [k, v.length])) : null);
}
function candidater(f){
	if(f.level === "prep" || f.level === "L") return `<a class="btn alt wide" href="https://www.parcoursup.gouv.fr/" target="_blank" rel="noopener">Candidater sur Parcoursup ↗</a>`;
	if(f.level === "M") return `<a class="btn alt wide" href="https://www.monmaster.gouv.fr/" target="_blank" rel="noopener">Candidater en M1 sur Mon Master ↗</a>`;
	return `<a class="btn alt wide" href="${f.url}" target="_blank" rel="noopener">Comment candidater ↗</a>`;
}
function detailView(f){
	const d = DETAILS[f.id] || {}, P = PLACES[f.place];
	const backLbl = panelBack === "nav:formations" ? "Formations" : panelBack === "carnet" ? "Mon carnet" : panelBack && (PLACES[panelBack] || LIFE[panelBack]) ? (PLACES[panelBack] || LIFE[panelBack]).name : null;
	const head = `${backLbl ? `<button class="back" data-back>← ${backLbl}</button>` : ""}<div class="kick ec">${ecoleTag(f)} ${P ? P.name : ""}</div><h2>${f.name}</h2><p>${f.pitch}</p>
		<div class="facts">${[f.seats ? `${f.seats} places` : null, f.rhythm].filter(Boolean).map(x => `<span>${x}</span>`).join("")}</div>`;
	const gk = GAMES[f.id], g = gk && GAME_INFO[gk];
	const teaser = g ? `<button class="gteaser" data-game="${f.id}"><span class="gic">${g.icon}</span><span><b>${g.title}</b><small>Le mini-jeu de cette formation · ${g.dur}${medals[gk] ? ` · 🏅 ${medals[gk]}` : ""}</small></span><span class="gplay">${medals[gk] ? "Rejouer" : "Jouer"} ▶</span></button>` : "";
	const body = teaser + (d.p ? `<h3>Au programme</h3><ul class="prog">${d.p.map(([k,v]) => `<li><b>${k}</b><span>${v}</span></li>`).join("")}</ul>` : "") +
		(d.j ? `<div class="info"><b>Et après ?</b> ${d.j}</div>` : "") +
		(d.a ? `<div class="info"><b>Admission :</b> ${d.a}</div>` : "") +
		`<div class="acts">
			<button class="btn main wide" data-lead="${f.id}">📄 Recevoir la plaquette</button>
			<button class="btn alt" data-favd="${f.id}">${favs.has(f.id) ? "♥ Dans mon carnet" : "♡ Garder"}</button>
			<button class="btn alt" data-fly="${f.place}">📍 Voir le bâtiment</button>
			${candidater(f)}
			<a class="more wide" href="${f.url}" target="_blank" rel="noopener">Fiche officielle sur fges.fr ↗</a>
		</div>
		<div class="stickycta"><button class="btn alt fv" data-favd="${f.id}" data-short aria-label="Garder dans mon carnet">${favs.has(f.id) ? "♥" : "♡"}</button><button class="btn main" data-lead="${f.id}">📄 Recevoir la plaquette</button></div>`;
	return [head, body];
}
/* Attributs du bouton qui ouvre un jeu ; data-loader distingue les deux jeux d'une même formation (Camille et Courée). */
const playAttr = k => `data-game="${GAME_INFO[k].fid}"${GAMES[GAME_INFO[k].fid] === k ? "" : ` data-loader="${k}"`}`;
function gameHere(id){
	return (GAME_AT[id] || []).map(k => { const g = GAME_INFO[k];
		return `<button class="gteaser" data-ecole="${F.find(f => f.id === g.fid).school}" ${playAttr(k)}><span class="gic">${g.icon}</span><span><b>${g.title}</b><small>${F.find(f => f.id === g.fid).name} · ${g.dur}${medals[k] ? ` · 🏅 ${medals[k]}` : ""}</small></span><span class="gplay">${medals[k] ? "Rejouer" : "Jouer"} ▶</span></button>`; }).join("");
}
let justWon = null;      // après une victoire, la vue Jeux félicite et suggère la suite
function jeuxView(){
	const mine = PROFILES[profile].levels;
	const list = Object.entries(GAME_INFO).map(([k, g]) => ({ k, g, f:F.find(f => f.id === g.fid) }))
		.sort((a, b) => (a.k === justWon) - (b.k === justWon) || (!!medals[a.k]) - (!!medals[b.k]) || mine.includes(b.f.level) - mine.includes(a.f.level));
	const won = Object.keys(GAME_INFO).filter(k => medals[k]).length, total = Object.keys(GAME_INFO).length;
	const head = `<div class="kick">Mini-jeux · ${won}/${total} médaille${won > 1 ? "s" : ""}</div><h2>Joue une formation</h2>
		<p>Chaque jeu te fait vivre une formation, avec de vrais exercices de cours. Essaie-le en une minute.</p>`;
	const wf = justWon && GAME_INFO[justWon].fid;
	const banner = justWon ? `<div class="wonbar">🏅 Médaille <b>${GAME_INFO[justWon].title}</b> : mention ${medals[justWon]} !
		<div class="wonacts"><button class="btn main" data-lead="${wf}">📄 Recevoir la plaquette</button><button class="btn alt" data-favd="${wf}">${favs.has(wf) ? "♥ Dans mon carnet" : "♡ Garder"}</button></div>
		<small>Tu as aimé ? Essaie aussi :</small></div>` : "";
	// l'image ouvre le jeu comme le bouton « Jouer » ; si elle manque, l'icône du jeu apparaît derrière
	const card = ({ k, g, f }) => { const open = playAttr(k), sub = medalsSub[k] || {}, lvl = f.level === "M" ? "Master" : f.level === "DU" ? "Formation continue" : "Licence";
		return `<div class="gcard ${medals[k] ? "got" : ""}" data-ecole="${f.school}">
			<div class="gimg" ${open}><span class="gico">${g.icon}</span><img src="${g.img || `img/jeu-${k}.jpg`}" width="720" height="405" alt="" loading="lazy" decoding="async" onerror="this.remove()">${ecoleTag(f)}
				<span class="gdur">⏱️ ${g.dur.split(",")[0]}</span>${medals[k] ? `<span class="gmed">🏅 Mention ${medals[k]}</span>` : ""}</div>
			<div class="gtxt"><small>${f.name}${mine.includes(f.level) || f.name.startsWith(lvl) ? "" : ` · ${lvl}`}</small><b>${g.title}</b><p>${g.hook}</p>
				${g.parcours ? `<div class="gpar">${g.parcours.map(([id, ic, n]) => `<span class="${sub[id] ? "got" : ""}" title="${sub[id] ? "Mention " + sub[id] : "À découvrir"}">${ic} ${n}${sub[id] ? " ✓" : ""}</span>`).join("")}</div>` : ""}
				<div class="gfoot"><button class="gwhere" data-place="${g.where}" title="Voir sur le campus">📍 <span>${g.whereLabel}</span></button><button class="play" ${open} aria-label="${medals[k] ? "Rejouer" : "Jouer"} : ${esc(g.title)}">${medals[k] ? "Rejouer" : "Jouer"}</button></div>
			</div>
		</div>`; };
	const body = banner + list.map(card).join("") + `<div class="empty">D'autres jeux arrivent : un par formation, conçus avec leurs enseignants.</div>`;
	justWon = null;
	return [head, body];
}
/* Le métro : raccourci toujours visible (bouton M de la barre du haut) vers les stations de la ligne 2 */
function metroView(){
	const strip = `<div class="mstrip">${LINE2.map(n => `<span>${n.replace(" – ", "<br>")}</span>`).join("")}</div>`;
	if(mode === "eura" || mode === "wenovin"){
		const head = `<div class="kick">Ligne 2 · métro VAL</div><h2>Retour au campus Vauban</h2><p>La station Canteleu – Euratechnologies est à quelques minutes de Wenov. Choisis ta station d'arrivée :</p>`;
		const body = strip + [["portdelille", 2], ["cormontaigne", 3]].map(([id, n]) => `<div class="mline"><i>M</i><span><b>${LIFE[id].name.replace("Métro ", "")}</b><small>${n} stations · ${LIFE[id].kicker.replace("Ligne 2 · ", "")}</small>
			<div class="acts2"><button class="btn main" data-go="vauban:${id}">🚇 Y aller</button></div></span></div>`).join("") +
			(mode === "eura" ? `<button class="btn alt" data-place="metro">📍 Voir la station Canteleu – Euratechnologies</button>` : "");
		return [head, body];
	}
	const head = `<div class="kick">Ligne 2 · métro VAL</div><h2>Le métro vers Wenov</h2><p>Le campus de l'École du Numérique, au cœur d'Euratechnologies, n'est qu'à quelques stations. Choisis ta station de départ :</p>`;
	const body = strip + [["cormontaigne", 3], ["portdelille", 2]].map(([id, n]) => `<div class="mline"><i>M</i><span><b>${LIFE[id].name.replace("Métro ", "")}</b><small>${n} stations jusqu'à Wenov · ${LIFE[id].kicker.replace("Ligne 2 · ", "")}</small>
		<div class="acts2"><button class="btn main" data-go="eura:${id}">🚇 Partir vers Wenov</button><button class="btn alt" data-place="${id}">📍 Voir la station</button></div>
		${landmarks.routes && landmarks.routes[id] ? `<button class="btn alt walkbtn" data-go="walk:${id}">🚶 Y aller à pied (vue piéton)</button>` : ""}</span></div>`).join("");
	return [head, body];
}
function lieuxView(){
	const row = (id, p, sub, done) => `<button class="lieu" data-place="${id}"><span class="ic">${p.icon}</span><span><b>${p.name}</b><small>${sub}</small></span>${done ? '<span class="ok">✓</span>' : ""}</button>`;
	const head = `<div class="kick">Explorer</div><h2>Les lieux du campus</h2><p>Touche un lieu : la caméra t'y emmène.</p>`;
	const body = `<h3>Bâtiments des formations</h3>` + Object.entries(PLACES).map(([id,p]) => row(id, p, p.kicker, stamps.has(id))).join("") +
		`<h3>À visiter à l'intérieur</h3>
		<button class="lieu" data-go="atrium"><span class="ic">✨</span><span><b>L'atrium de Michel Falise</b><small>Le Comptoir et son mini-jeu</small></span></button>
		<button class="lieu" data-go="chapelle"><span class="ic">⛪</span><span><b>La chapelle universitaire</b><small>Voûtes, vitraux et cloches</small></span></button>
		<button class="lieu" data-go="bibli"><span class="ic">📚</span><span><b>La BU Vauban</b><small>Salle de lecture, rayonnages, salles de groupe</small></span></button>
		<h3>Quartier Euratechnologies · École du Numérique</h3>
		<button class="lieu" data-go="eura"><span class="ic">🏙️</span><span><b>Explorer le quartier en 3D</b><small>Wenov, le Blan-Lafont, la Deûle, le métro ligne 2</small></span></button>` +
		Object.entries(LIFE).filter(([,p]) => p.zone === "eura").map(([id,p]) => row(id, p, p.kicker, false)).join("") +
		`<h3>Vie de campus</h3>` + Object.entries(LIFE).filter(([,p]) => p.pin).map(([id,p]) => row(id, p, p.kicker, found.has(id))).join("");
	return [head, body];
}
// le bouton Visite propose la visite libre du campus et les journées types (la plus proche du profil en premier)
function visiteView(){
	const head = `<div class="kick">Visites guidées</div><h2>Laisse-toi guider</h2><p>La caméra t'emmène de lieu en lieu. Touche ⏸ à tout moment pour prendre la main.</p>`;
	const days = Object.entries(DAYS).sort(([, a], [, b]) => (b.profile === profile) - (a.profile === profile));
	const body = `<button class="lieu" data-day="tour"><span class="ic">🧭</span><span><b>${mode === "eura" ? "Le tour du quartier Euratechnologies" : "Le tour du campus Vauban"}</b><small>Les bâtiments et les lieux de vie, un par un</small></span></button>
		<h3>Vis ma vie d'étudiant</h3>` + days.map(([k, d]) => `<button class="lieu" data-day="${k}"><span class="ic">${d.icon}</span><span><b>Une journée avec ${d.who}, ${d.level}</b><small>${d.pitch}</small></span></button>`).join("") +
		`<div class="empty">${Object.values(DAYS).map(d => d.who).join(" et ")} sont des personnages imaginaires : leurs journées racontent le quotidien de la formation.</div>`;
	return [head, body];
}
function syncDock(){
	const on = { formations: current === "nav:formations", lieux: current === "nav:lieux", jeux: current === "nav:jeux", carnet: current === "carnet", visite: !!tour || current === "nav:visite" };
	document.querySelectorAll("[data-dock]").forEach(b => b.setAttribute("aria-pressed", String(!!on[b.dataset.dock])));
}
function openPanel(id){
	if(!(String(id).startsWith("f:"))) panelBack = null;
	current = id;
	let head, body;
	if(id === "nav:formations"){
		head = `<div class="kick">Trouver ta formation</div><h2>Formations</h2>
			<div class="search"><input id="fsearch" type="search" placeholder="Data, finance, biologie, alternance…" value="${esc(fq)}" autocomplete="off" aria-label="Rechercher une formation"></div>
			<div class="fchips" id="fchips">${[["toi","Pour toi"],["L","Licences"],["M","Masters"],["DU","Formation continue"],["tout","Tout"]].map(([k,l]) => `<button data-flv="${k}" aria-pressed="${flv === k}">${l}</button>`).join("")}</div>`;
		body = `<div id="flist"></div>`;
	} else if(id === "nav:lieux"){
		[head, body] = lieuxView();
	} else if(id === "nav:visite"){
		[head, body] = visiteView();
	} else if(id === "nav:jeux"){
		[head, body] = jeuxView();
	} else if(id === "nav:metro"){
		[head, body] = metroView();
	} else if(String(id).startsWith("f:")){
		const f = F.find(x => x.id === id.slice(2));
		[head, body] = detailView(f);
	} else if(id === "carnet"){
		head = `<div class="kick">Ton carnet</div><h2>Mon carnet de campus</h2><p>Tes tampons, les lieux découverts et les formations que tu as gardées.</p>`;
		body = carnetBody();
	} else if(LIFE[id]){
		const p = LIFE[id];
		head = `<div class="kick">${p.zone === "eura" ? "Euratechnologies" : "Vie de campus"} · ${p.kicker}</div><h2>${p.icon} ${p.name}</h2><p>${p.text}</p><div class="facts">${p.facts.map(f => `<span>${f}</span>`).join("")}</div>`;
		body = (id === "metro" && mode === "eura"
				? `<button class="btn atrium eura" data-go="vauban:portdelille">🚇 Vers Port de Lille · 2 stations</button><button class="btn atrium eura" data-go="vauban:cormontaigne">🚇 Vers Cormontaigne · 3 stations</button>`
				: p.action ? `<button class="btn atrium${p.metro ? " eura" : ""}" data-go="${p.action.go}">${p.action.label}</button>` : "") +
			(p.metro && mode === "ext" && landmarks.routes && landmarks.routes[id] ? `<button class="btn alt" data-go="walk:${id}">🚶 Y aller à pied depuis l'Hôtel Académique</button>` : "") + gameHere(id) +
			(p.zone === "eura" ? `<h3>Et les formations ?</h3><div class="empty">L'<b>École du Numérique</b> et plusieurs masters FGES ont leurs cours dans <b>Wenov</b>, au cœur du quartier.</div><button class="btn alt" data-place="wenov">💡 Les formations de Wenov</button>`
			: `<h3>Et les formations ?</h3><div class="empty">Elles t'attendent à l'<b>Hôtel Académique</b>, au <b>bâtiment Michel Falise</b> et à <b>Wenov</b>.</div><button class="btn alt" data-place="falise">🧱 Aller à Michel Falise</button>`);
	} else {
		const p = PLACES[id];
		head = `<div class="kick">${p.kicker}</div><h2>${p.name}</h2><p>${p.text}</p><div class="facts">${p.facts.map(f => `<span>${f}</span>`).join("")}</div>`;
		if(id === "ha") body = haBody();
		else {
			const list = listFor(id);
			body = list.length ? groupBySchool(list) : `<div class="empty">Pas de formation pour ton profil ici. ${otherPlaceHint(id)}</div>`;
			if(id === "falise" && mode === "ext") body = `<button class="btn atrium" data-go="atrium">✨ Entrer dans l'atrium</button>` + body;
			if(id === "wenov" && mode === "ext") body = `<button class="btn atrium eura" data-go="eura">🚇 Prendre le métro jusqu'à Wenov</button>` + body;
			if(id === "wenov" && mode === "eura") body = `<button class="btn atrium eura" data-go="wenovin">✨ Entrer dans Wenov</button>` + body;
			body = gameHere(id) + body;
		}
	}
	// une fiche formation prend les couleurs de son école
	if(String(id).startsWith("f:")) $("panel").dataset.ecole = F.find(x => x.id === id.slice(2)).school; else delete $("panel").dataset.ecole;
	if(!String(id).startsWith("nav:") && !String(id).startsWith("f:")) body += linksHTML(LIFE[id] || PLACES[id]);
	$("phead").innerHTML = head; $("pbody").innerHTML = body; $("pbody").scrollTop = 0;
	if(isPhone() && !$("panel").classList.contains("on")){ sheet.h = sheetSnaps()[1]; $("panel").style.height = sheet.h + "px"; }
	$("panel").classList.add("on");
	panelShift = true;
	$("toast").classList.toggle("side", innerWidth > 720);          // un message déjà affiché se range à côté de la fiche
	placeToastPhone();
	if(id === "nav:formations"){
		const inp = $("fsearch");
		inp.addEventListener("input", () => { fq = inp.value; renderFList(); });
		renderFList();
		if(matchMedia("(pointer:fine)").matches) setTimeout(() => inp.focus({ preventScroll:true }), 350);
	} else setMatches(null);
	syncDock();
}
function closePanel(){ $("panel").classList.remove("on"); current = null; panelShift = false; setMatches(null); syncDock(); }
$("panel").addEventListener("click", e => {
	if(e.target.closest("#close")) return;
	const lv = e.target.closest("[data-flv]"); if(lv){ flv = lv.dataset.flv; document.querySelectorAll("[data-flv]").forEach(b => b.setAttribute("aria-pressed", String(b === lv))); renderFList(); return; }
	if(e.target.closest("[data-back]")){ const b = panelBack; openPanel(b); return; }
	const det = e.target.closest("[data-detail]"); if(det){ if(!String(current).startsWith("f:")) panelBack = current; openPanel("f:" + det.dataset.detail); Audio.play("pop"); return; }
	const fd = e.target.closest("[data-favd]"); if(fd){
		toggleFav(fd.dataset.favd); const on = favs.has(fd.dataset.favd);
		$("pbody").querySelectorAll(`[data-favd="${fd.dataset.favd}"]`).forEach(b => b.textContent = b.hasAttribute("data-short") ? (on ? "♥" : "♡") : on ? "♥ Dans mon carnet" : "♡ Garder");
		if(on) buzz(15);
		return; }
	const fl = e.target.closest("[data-fly]"); if(fl){ if(fl.dataset.fly === "wenov") goEura("wenov"); else flyToPlace(fl.dataset.fly); return; }
	const fav = e.target.closest("[data-fav]");
	if(fav){ toggleFav(fav.dataset.fav); fav.setAttribute("aria-pressed", String(favs.has(fav.dataset.fav))); fav.textContent = favs.has(fav.dataset.fav) ? "♥" : "♡"; if(current === "carnet" && !favs.has(fav.dataset.fav)) openPanel("carnet"); return; }
	const g = e.target.closest("[data-game]"); if(g){ openGame(g.dataset.game, g.dataset.loader); return; }
	if(e.target.closest("[data-openbadge]")){ openBadge(); return; }
	const go = e.target.closest("[data-go]"); if(go){
		const [k, arg] = go.dataset.go.split(":");
		if(k === "vauban") mode === "wenovin" ? exitInterior(false, () => exitInterior(false, null, arg)) : exitInterior(false, null, arg);
		else if(k === "eura") goEura(null, arg); else if(k === "walk") walkTo(arg); else enterInterior(go.dataset.go);
		return; }
	const pl = e.target.closest("[data-place]"); if(pl){ selectPlace(pl.dataset.place); return; }
	const dy = e.target.closest("[data-day]"); if(dy){ closePanel(); startTour(false, dy.dataset.day === "tour" ? null : dy.dataset.day); return; }
	if(e.target.closest("[data-carnet]")) openPanel("carnet");
	if(e.target.closest("[data-plaquette]")) openLead([...favs]);
	const ld = e.target.closest("[data-lead]"); if(ld) openLead([ld.dataset.lead]);
});
function toggleFav(id){
	if(favs.has(id)) favs.delete(id);
	else {
		favs.add(id); Audio.play("pop");
		// la première fois, on dit à quoi sert le carnet ; ensuite, un simple accusé
		if(favs.size === 1 && !store.get("favExplained")){ store.set("favExplained", true); toast("Gardée dans ton carnet 📒 · ouvre-le en bas pour recevoir sa plaquette", 4200); }
		else toast(favs.size > 1 ? `Ajouté à ton carnet 📒 · ${favs.size} formations` : "Ajouté à ton carnet 📒", 1600);
		const b = document.querySelector('.dock [data-dock="carnet"]'); if(b){ b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); }
	}
	store.set("favs", [...favs]); refreshHud();
}
/* Mesure d'audience anonyme (GoatCounter, chargé en async dans index.html). Silencieux si le script est bloqué
   (bloqueur de pub) ou pas encore chargé. Aucun identifiant de visiteur : seulement des chemins d'événements.
   L'entonnoir : entree/<profil> → jeu-lance → jeu-debut → jeu-etape/<n> → jeu-gagne ou jeu-abandon/<dernière étape>
   jeu-palier/<jeu> : la scène d'ouverture (une minute) est finie ; jeu-suite/<jeu> : le joueur continue le dossier
   → formulaire-ouvert → formulaire-envoye, plus clic-jpo et clic-fiche depuis les jeux. Chaque chemin porte le jeu
   (ou « campus » hors jeu). */
function countEvent(path, title){
	try { window.goatcounter?.count?.({ path, title, event:true }); } catch(e){}
}
const countedOnce = new Set();      // une fois par visite (chargement de page)
function countOnce(path, title){ if(countedOnce.has(path)) return; countedOnce.add(path); countEvent(path, title); }
let gameNow = null, lastGame = null;      // jeu ouvert, et dernier jeu joué (transmis avec la demande de plaquette)
document.addEventListener("click", e => {
	const where = gameNow || "campus";
	if(e.target.closest("[data-jpo]")) countEvent(`clic-jpo/${where}`, "Clic vers la journée portes ouvertes");
	else if(gameNow && e.target.closest('a[href*="fges.fr"]')) countEvent(`clic-fiche/${where}`, "Clic vers la fiche formation");
}, true);

/* Sortie des jeux (U6). Une partie dure jusqu'à 15 minutes : elle ne doit pas se perdre sur un geste.
   - Le geste ou le bouton retour ferme le jeu, pas le site : une entrée d'historique est posée à l'ouverture.
   - Échap, la croix « Quitter le jeu » et le retour demandent confirmation si la partie a commencé et n'est pas finie.
   Tous les jeux se ferment sur Échap (écouteur sur document) : le campus s'appuie là-dessus, sans toucher aux jeux. */
const gameExit = { guard:false, touched:false, bypass:false, pushed:false, ignorePop:false };
const QUIT_MSG = "Quitter la partie ? Ta progression dans ce jeu sera perdue.";
const QUIT_SEL = '[aria-label="Quitter le jeu"], [aria-label="Close the game"]';
// confirmation seulement si la partie a commencé ET que le joueur a déjà touché le jeu (certains jeux lancent leur
// première étape dès l'ouverture : celui qui ferme aussitôt n'a rien à perdre)
function confirmQuit(){ return !(gameExit.guard && gameExit.touched) || confirm(QUIT_MSG); }
addEventListener("pointerdown", e => { if(gameNow && !e.target.closest(QUIT_SEL)) gameExit.touched = true; }, true);
addEventListener("keydown", e => {
	if(e.key !== "Escape" || !gameNow || gameExit.bypass) return;
	if(!confirmQuit()){ e.stopImmediatePropagation(); e.preventDefault(); }
}, true);
addEventListener("click", e => {
	if(!gameNow || !e.target.closest(QUIT_SEL)) return;
	if(!confirmQuit()){ e.stopImmediatePropagation(); e.preventDefault(); }
}, true);
addEventListener("popstate", () => {
	if(gameExit.ignorePop){ gameExit.ignorePop = false; return; }
	if(!gameNow || !gameExit.pushed) return;
	gameExit.pushed = false;
	if(!confirmQuit()){ history.pushState({ campusGame:gameNow }, ""); gameExit.pushed = true; return; }
	gameExit.bypass = true;
	document.dispatchEvent(new KeyboardEvent("keydown", { key:"Escape", bubbles:true }));
	gameExit.bypass = false;
});
function gameOpened(g){
	gameExit.guard = false; gameExit.touched = false;
	try { history.pushState({ campusGame:g }, ""); gameExit.pushed = true; } catch(e){}
}
function gameClosed(){
	gameExit.guard = false;
	if(gameExit.pushed){ gameExit.pushed = false; gameExit.ignorePop = true; history.back(); }      // retire l'entrée posée à l'ouverture
}
/* Polices de la charte (Tiempos Headline ou, à défaut, Newsreader pour les titres, Inter pour le texte) : chargées avant d'ouvrir un jeu,
   car les étiquettes 3D sont dessinées sur canevas et ne se redessinent pas toutes seules. 2,5 s au plus. */
let charteP = null;
function charteFonts(){
	if(!document.fonts) return Promise.resolve();
	return charteP = charteP || Promise.race([
		Promise.all(["300 20px 'Tiempos Headline'", "300 20px Newsreader", "300 20px Inter", "700 20px Inter", "italic 300 20px Inter"].map(f => document.fonts.load(f).catch(() => {}))),      // chacune à part : Tiempos absente ne doit pas empêcher d'attendre les autres
		new Promise(r => setTimeout(r, 2500))
	]);
}
function openGame(fid, loader){
	const f = F.find(x => x.id === fid);
	const kind = loader || GAMES[fid], load = GAME_LOADERS[kind];      // loader : un autre jeu de la même formation (Courée, la boutique), avec sa propre médaille
	if(!f || !load) return;
	$("ambiance").hidden = true;
	let won = false, mention = null, counted = false, stageN = 0;
	const stagesSeen = new Set();
	gamePaused = true;
	document.documentElement.dataset.ecole = f.school;      // couleurs de l'école pour le palier et la carte JPO
	const label = `${loader || kind} · ${fid}`, g = loader || kind;
	Promise.all([load(), charteFonts()]).then(([open]) => { countEvent(`jeu-lance/${g}`, label); gameNow = g; lastGame = kind; gameOpened(g); return open({
		openLead:() => openLead([fid], g),
		formation:f, audio:Audio,
		isFav:() => favs.has(fid), toggleFav:() => toggleFav(fid),
		onEvent:(ev, v, sub) => {
			if(fid === JEU) relecture?.event(ev, v);
			if(ev === "start" || ev === "stage") gameExit.guard = !won;      // la partie a commencé : sortir demande confirmation
			if(ev === "start") countOnce(`jeu-debut/${g}`, label);
			if(ev === "palier") countOnce(`jeu-palier/${g}`, `${label} · fin de la scène d'ouverture`);      // le teasing : scène d'une minute jouée
			if(ev === "suite") countOnce(`jeu-suite/${g}`, `${label} · continue après l'ouverture`);
			if(ev === "stage" && !stagesSeen.has(String(v))){
				stagesSeen.add(String(v)); stageN++;
				countOnce(`jeu-etape/${g}/${stageN}`, `${label} · ${v}`);
			}
			if(ev !== "win") return;
			won = true; mention = v; gameExit.guard = false;
			if(!counted){ counted = true; countEvent(`jeu-gagne/${loader || kind}`, label); }
			if(sub){ const m = { ...(medalsSub[kind] || {}) }; if(MENTION_RANK.indexOf(v) > MENTION_RANK.indexOf(m[sub])) m[sub] = v; medalsSub = { ...medalsSub, [kind]:m }; store.set("medalsSub", medalsSub); }
			if(MENTION_RANK.indexOf(v) > MENTION_RANK.indexOf(medals[kind])){ medals = { ...medals, [kind]:v }; store.set("medals", medals); }
		},
		onClose:() => {
			gamePaused = false; gameNow = null; gameClosed();
			if(!won) countEvent(`jeu-abandon/${g}/${stageN}`, `${label} · abandon après l'étape ${stageN}`);
			if(fid === JEU) relecture?.event("close");
			const suggest = () => { justWon = kind; openPanel("nav:jeux"); };
			if(won) discovered();
			if(won && kind === "comptoir"){
				const party = () => { interiors.atrium.celebrate(); Audio.play("win"); toast("🎓 Bravo, diplômé·e ! Tout l'atrium fête ta réussite !", 4500); setTimeout(suggest, 4200); };
				if(mode === "atrium") party(); else enterInterior("atrium", party);
			} else if(won){ Audio.play("win"); buzz([30, 70, 30, 70, 60]); suggest(); }      // le bandeau de la vue Jeux annonce la médaille
			else if(current) openPanel(current);
		}
	}); }).catch(() => { gamePaused = false; gameNow = null; toast("Impossible de lancer le mini-jeu : vérifie ta connexion.", 3500); });
}
function flyToPlace(id, dur){ if(street) endStreet();
	if(mode === "eura" && interiors.eura.places[id]){ focusEura(id, false); return true; }
	const p = PLACES[id] || LIFE[id];
	if(!p || !p.target) return false;
	if(mode !== "ext"){ exitInterior(false, () => flyToPlace(id, dur)); return true; }
	const tg = V(...p.target), a = innerWidth/innerHeight;
	const k = a < 1 ? THREE.MathUtils.clamp(1.6/a, 1.6, 3) : 1;
	flyTo(V(...p.cam).sub(tg).multiplyScalar(k).add(tg), tg, dur || (id === "wenov" || id === "citadelle" ? 3.2 : 1.5));
	return true;
}
function selectPlace(id){
	setHover(null);
	if((mode === "eura" && interiors.eura.places[id]) || (LIFE[id] && LIFE[id].zone === "eura") || id === "wenov"){ if(tour) stopTour(); if(id === "wenov") markVisited(id); goEura(id); return; }
	const p = PLACES[id] || LIFE[id];
	if(!p || !p.target) return;
	if(tour) stopTour();
	if(mode !== "ext"){ exitInterior(false, () => selectPlace(id)); return; }
	lastPlace = id;
	flyToPlace(id);
	openPanel(id);
	Audio.play("pop");
	markVisited(id);
}
function markVisited(id){
	const p = PLACES[id] || LIFE[id];
	const mark = () => { for(const pin of pins) if(pin.place === id) pin.el.querySelector("s").textContent = "✓"; };
	if(PLACES[id] && !stamps.has(id)){
		stamps.add(id); store.set("stamps", [...stamps]); mark(); discovered();
		setTimeout(() => { Audio.play("stamp"); buzz([20, 60, 30]); toast(stamps.size === 3 ? "Tour du campus terminé ! Ouvre ton carnet 📒" : `Tampon obtenu : ${p.name} (${stamps.size}/3)`, 3000); }, 900);
	} else if(LIFE[id] && !found.has(id)){
		found.add(id); store.set("found", [...found]); mark(); discovered();
		const total = Object.keys(LIFE).filter(k => LIFE[k].pin).length;
		setTimeout(() => toast(`Lieu de vie découvert : ${p.name} (${found.size}/${total})`, 2600), 900);
	}
}

/* =====================================================================
   Formulaire plaquettes → relais serveur → CRM
   (la clé du CRM n'est jamais dans le navigateur ; l'adresse du relais se règle
    avec window.CAMPUS_LEAD_API sur la page d'intégration)
   ===================================================================== */
const LEAD_API = window.CAMPUS_LEAD_API || LEAD_ENDPOINT || "api/lead";
// version de test en ligne (GitHub Pages, Netlify, Cloudflare…) ou ?demo : le formulaire ne transmet rien
const LEAD_DEMO = !window.CAMPUS_LEAD_API && !LEAD_ENDPOINT && (/[?&]demo/.test(location.search) || /\.(github\.io|netlify\.app|pages\.dev)$/.test(location.hostname));
let leadOpenedAt = 0, leadFrom = "campus";
function openLead(ids, from = "campus"){
	leadFrom = from;
	countEvent(`formulaire-ouvert/${from}`, "Formulaire de plaquette ouvert");
	const list = (ids && ids.length ? ids : [...favs]).map(id => F.find(f => f.id === id)).filter(Boolean);
	$("leadList").innerHTML = list.length
		? list.map(f => `<label><input type="checkbox" name="f" value="${f.id}" checked><span>${f.name}<br><small style="color:var(--muted)">${f.school}</small></span></label>`).join("")
		: `<p class="lead-p" style="margin:0">Aucune formation choisie : on t'enverra une présentation générale de la FGES.</p>`;
	const form = $("leadForm").querySelector("form");
	form.querySelector(".lead-err").hidden = true;
	$("leadForm").hidden = false; $("leadDone").hidden = true;
	$("lead").hidden = false;
	leadOpenedAt = Date.now();
	if(tour) pauseTour(true);
	setTimeout(() => form.email.focus({ preventScroll:true }), 60);
}
function closeLead(){ $("lead").hidden = true; }
$("lead").addEventListener("click", e => { if(e.target.closest("[data-lead-close]") || e.target === $("lead")) closeLead(); });
$("leadForm").querySelector("form").addEventListener("submit", async e => {
	e.preventDefault();
	const form = e.currentTarget, err = form.querySelector(".lead-err"), btn = form.querySelector("button[type=submit]");
	const fail = (msg, field) => { err.textContent = msg; err.hidden = false; if(field){ field.setAttribute("aria-invalid", "true"); field.focus(); } };
	err.hidden = true; form.email.removeAttribute("aria-invalid");
	const email = form.email.value.trim();
	if(!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email)) return fail("Indique une adresse e-mail valide.", form.email);
	if(!form.consentement.checked) return fail("Coche la case de consentement pour qu'on puisse te recontacter.", form.consentement);
	const chosen = [...form.querySelectorAll("input[name=f]:checked")].map(i => F.find(f => f.id === i.value)).filter(Boolean);
	const qs = new URLSearchParams(location.search);
	const body = {
		prenom:form.prenom.value, nom:form.nom.value, email, telephone:form.telephone.value, code_postal:form.code_postal.value,
		consentement:true, tracking:form.tracking.checked, website:form.website.value, elapsed:Date.now() - leadOpenedAt,
		formations:chosen.map(f => ({ id:f.id, name:f.name, school:f.school })),
		utm_source:qs.get("utm_source") || "", utm_medium:qs.get("utm_medium") || "", utm_campaign:qs.get("utm_campaign") || "",
		// quel jeu a amené la demande (D2) : dernier jeu joué et jeux terminés, par leur titre
		jeu:lastGame ? (GAME_INFO[lastGame]?.title || lastGame) : "",
		jeux_termines:Object.keys(medals).map(k => GAME_INFO[k]?.title || k)
	};
	btn.disabled = true; btn.textContent = "Envoi…";
	try {
		// le relais a-t-il répondu ? (null : injoignable ou bloqué en route, par exemple par un pare-feu anti-robots)
		let r = null, res = {};
		if(LEAD_DEMO){ r = { ok:true }; res = { ok:true, dryRun:true }; }
		else {
			try { r = await fetch(LEAD_API, { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify(body) }); } catch(x){ r = null; }
			if(r) res = await r.json().catch(() => null) || {};
		}
		const answered = r && res && (res.ok || res.error);          // une vraie réponse du relais (JSON), pas une page de vérification
		if(answered && (!r.ok || !res.ok)) throw new Error(res.error || "Envoi impossible pour le moment.");          // erreur de saisie : on la montre, le visiteur corrige
		const sent = !!answered;
		if(sent){ store.set("leadSent", true); countEvent(`formulaire-envoye/${leadFrom}`, "Demande de plaquette envoyée"); Audio.play("win"); }
		else countEvent(`formulaire-echec/${leadFrom}`, "Demande de plaquette non transmise (relais injoignable)");
		// plaquette PDF quand on l'a (choisie dans WordPress, sinon dans data.js), sinon le catalogue de toutes les plaquettes
		const PLAQ = Object.assign({}, PLAQUETTES, res.plaquettes || {});
		const direct = chosen.filter(f => PLAQ[f.id]);
		const here = direct.length ? `Voici ${direct.length > 1 ? "tes plaquettes" : "ta plaquette"}.` : "Toutes nos plaquettes sont à feuilleter ci-dessous.";
		$("leadDoneP").textContent = sent
			? `${here} L'équipe de la FGES pourra aussi te recontacter pour répondre à tes questions.` + (res.dryRun ? " (Mode essai : rien n'a été transmis au CRM.)" : "")
			// repli : la demande n'est pas partie, mais le visiteur ne repart pas les mains vides
			: `Ta demande n'a pas pu être transmise pour l'instant. ${here} Pour être recontacté·e, ${chosen.length ? `laisse tes coordonnées sur la page de ${chosen.length > 1 ? "chaque formation" : "la formation"} (lien ci-dessous)` : "écris-nous depuis fges.fr"} ou passe nous voir à la journée portes ouvertes.`;
		const missing = chosen.length === 0 || chosen.some(f => !PLAQ[f.id]);
		const rdv = (RENDEZ_VOUS || []).find(x => new Date(x.date + "T23:59") >= new Date());
		$("leadLinks").innerHTML =
			direct.map(f => `<a class="dl" href="${PLAQ[f.id]}" target="_blank" rel="noopener">📄 Plaquette · ${f.name}<span>↓</span></a>`).join("") +
			(missing ? `<a class="dl" href="${CATALOGUE_PLAQUETTES}" target="_blank" rel="noopener">📚 Feuilleter nos plaquettes<span>↗</span></a>` : "") +
			chosen.map(f => `<a href="${f.url}" target="_blank" rel="noopener">${f.name} sur fges.fr<span>↗</span></a>`).join("") +
			(!sent && rdv ? `<a href="${rdv.url}" target="_blank" rel="noopener">Journée portes ouvertes · ${new Date(rdv.date).toLocaleDateString("fr-FR", { day:"numeric", month:"long" })}<span>↗</span></a>` : "");
		$("leadForm").hidden = true; $("leadDone").hidden = false;
		form.reset();          // toujours : sur la borne d'un stand, le visiteur suivant ne doit pas voir les coordonnées du précédent
	} catch(x){
		fail(x.message || "Envoi impossible pour le moment. Réessaie dans un instant.");
	} finally { btn.disabled = false; btn.textContent = "Recevoir les plaquettes"; }
});

/* =====================================================================
   Barre de navigation
   ===================================================================== */
document.querySelectorAll("[data-dock]").forEach(b => b.addEventListener("click", () => {
	const k = b.dataset.dock;
	Audio.play("pop");
	if(coach) endCoach();
	if(k === "visite"){ if(tour) stopTour(); else if(current === "nav:visite") closePanel(); else openPanel("nav:visite"); return; }
	const view = k === "formations" ? "nav:formations" : k === "lieux" ? "nav:lieux" : k === "jeux" ? "nav:jeux" : "carnet";
	if(tour) stopTour();
	if(current === view){ closePanel(); return; }
	openPanel(view);
}));

/* =====================================================================
   Téléphone : carrousel des lieux et fiche à tirer
   - les cartes du bas défilent au pouce, la caméra vole vers le lieu de la carte centrale ;
   - la fiche se tire (réduite, moitié, plein écran) et se ferme d'un glissement vers le bas ;
   - la caméra garde le lieu visé au milieu de ce qui reste visible au-dessus.
   ===================================================================== */
const PHONE_MQ = matchMedia("(max-width: 720px)");          // même seuil que innerWidth <= 720, sans relire la mise en page à chaque image
const isPhone = () => PHONE_MQ.matches;
const car = $("carousel");
let carouselOn = false, carIdx = 0, carSettle = 0, lastPlace = null;
function carouselIds(){
	if(mode === "eura") return [...Object.keys(interiors.eura.places), "_vauban"];
	const life = Object.keys(LIFE).filter(k => LIFE[k].pin);
	return ["_hub", "ha", "falise", ...life.filter(k => GAME_AT[k]), "cormontaigne", "portdelille", ...life.filter(k => !GAME_AT[k] && !LIFE[k].metro)].filter(k => k.startsWith("_") || PLACES[k] || LIFE[k]);
}
let carMode = null;
function buildCarousel(){
	const nGames = Object.keys(GAME_INFO).length, nWon = Object.keys(GAME_INFO).filter(k => medals[k]).length;
	// fourchette de durée calculée sur les jeux (« 6 min », « 12-15 min »…), pour ne pas promettre moins que la réalité
	const durs = Object.values(GAME_INFO).flatMap(g => (String(g.dur || "").match(/\d+/g) || []).map(Number));
	const durRange = durs.length ? `${Math.min(...durs)} à ${Math.max(...durs)} min` : "";
	const left = car.scrollLeft;
	car.innerHTML = carouselIds().map(id => {
		if(id === "_eura") return `<button class="ccard hub eura" data-id="_eura"><span class="gic">🏙️</span><span><b>Quartier Euratechnologies</b><small>Wenov, le Blan-Lafont, la Deûle, le métro</small></span><span class="go-c">Explorer</span></button>`;
		if(id === "_vauban") return `<button class="ccard hub" data-id="_vauban"><span class="gic">🚇</span><span><b>Retour au campus Vauban</b><small>Ligne 2 · par ${STATION_NAME[store.get("lastStation", "cormontaigne")] || "Cormontaigne"}</small></span><span class="go-c">Y aller</span></button>`;
		if(id === "_hub") return `<button class="ccard hub" data-id="_hub"><span class="gic">🎮</span><span><b>Joue une formation</b><small>${nWon ? `${nWon}/${nGames} médaille${nWon > 1 ? "s" : ""} · ` : ""}${nGames} mini-jeux${durRange ? ` · ${durRange}` : ""}</small></span><span class="go-c">Jouer</span></button>`;
		const p = PLACES[id] || LIFE[id], games = (GAME_AT[id] || []).length, done = stamps.has(id) || found.has(id);
		const n = PLACES[id] && profile ? listFor(id).length : 0;
		const sub = LIFE[id] && LIFE[id].metro ? `Ligne 2 → Wenov · ${lineFrom(id, true).length - 1} stations` : PLACES[id] ? (n ? `${n} formation${n > 1 ? "s" : ""} pour toi` : p.kicker) : p.kicker;
		return `<button class="ccard" data-id="${id}"><span class="gic">${p.icon}</span><span><b>${p.name}${done ? ' <span class="ok">✓</span>' : ""}</b><small>${games ? `🎮 ${games} jeu${games > 1 ? "x" : ""} · ` : ""}${sub}</small></span><span class="go-c">Voir</span></button>`;
	}).join("");
	car.children[carIdx]?.classList.add("cur");
	car.scrollLeft = left;
}
function carouselShow(id){       // recale le carrousel sur un lieu, sans faire voler la caméra
	const i = carouselIds().indexOf(id), c = car.children[i];
	if(!c) return;
	carIdx = i;
	[...car.children].forEach((x, j) => x.classList.toggle("cur", j === i));
	car.scrollTo({ left:c.offsetLeft - (car.clientWidth - c.offsetWidth)/2, behavior:"instant" });
}
car.addEventListener("scroll", () => { clearTimeout(carSettle); carSettle = setTimeout(() => {
	const cards = [...car.children], mid = car.scrollLeft + car.clientWidth/2;
	let best = 0, bd = Infinity;
	cards.forEach((c, i) => { const d = Math.abs(c.offsetLeft + c.offsetWidth/2 - mid); if(d < bd){ bd = d; best = i; } });
	if(best === carIdx) return;
	carIdx = best; cards.forEach((c, i) => c.classList.toggle("cur", i === best));
	const id = cards[best].dataset.id;
	Audio.play("pop");
	lastPlace = id === "_hub" ? null : id;
	if(id === "_hub" || id === "_vauban"){ setHover(null); if(mode === "eura"){ const I = interiors.eura; flyTo(I.home.pos.clone(), I.home.target.clone(), 1.4); } else flyHome(1.4); }
	else if(id === "_eura"){ setHover(null); flyToPlace("wenov"); }
	else { flyToPlace(id); setHover(id); }
}, 120); }, { passive:true });
car.addEventListener("click", e => {
	const c = e.target.closest(".ccard"); if(!c) return;
	if(c.dataset.id === "_hub"){ Audio.play("pop"); openPanel("nav:jeux"); }
	else if(c.dataset.id === "_eura") goEura();
	else if(c.dataset.id === "_vauban") exitInterior();
	else if(LIFE[c.dataset.id] && LIFE[c.dataset.id].metro) goEura("wenov", c.dataset.id);
	else if(mode === "eura") focusEura(c.dataset.id);
	else selectPlace(c.dataset.id);
});
function syncCarousel(){          // appelé à chaque image : n'agit que si l'état change
	const zone = mode === "ext" || mode === "eura";
	if(zone && carMode !== mode){ carMode = mode; carIdx = 0; buildCarousel(); car.scrollLeft = 0; }
	const on = isPhone() && entered && zone && !intro && !cine && !tour && !coach && !gamePaused && $("dock").classList.contains("on") && !$("panel").classList.contains("on");
	document.body.classList.toggle("inside", mode !== "ext");
	if(on === carouselOn) return;
	carouselOn = on; car.classList.toggle("on", on);
	if(on && lastPlace) carouselShow(lastPlace);
	if(on && hovered == null && carIdx > 0) setHover(car.children[carIdx]?.dataset.id || null);
}

const sheet = { h:0 };
const panelEl = $("panel"), pbody = $("pbody");
function sheetSnaps(){
	const a = innerHeight - $("dock").offsetHeight - 10;
	return [Math.round(a*.4), Math.round(a*.64), a];
}
function setSheet(h, anim){ sheet.h = h; panelEl.classList.toggle("dragging", !anim); panelEl.style.height = h + "px"; }
function sheetRelease(v){          // v : vitesse en px/ms, positive vers le bas
	const [lo, mid, hi] = sheetSnaps(), h = sheet.h;
	if(h < lo*.7 || (v > .9 && h <= mid + 4)){ closePanel(); return; }
	let to = [lo, mid, hi].reduce((a, b) => Math.abs(b - h) < Math.abs(a - h) ? b : a);
	if(v > .45) to = h > mid ? mid : lo;
	else if(v < -.45) to = h < mid ? mid : hi;
	setSheet(to, true);
}
let drag = null;
const dragStart = (y, from) => { drag = { y0:y, h0:sheet.h || panelEl.offsetHeight, y:y, t:performance.now(), v:0, moved:false, from }; };
const dragMove = y => {
	const now = performance.now(), dt = Math.max(1, now - drag.t);
	drag.v = .7*drag.v + .3*((y - drag.y)/dt); drag.y = y; drag.t = now;
	if(Math.abs(y - drag.y0) > 4) drag.moved = true;
	setSheet(Math.max(60, Math.min(sheetSnaps()[2], drag.h0 + (drag.y0 - y))), false);
};
const dragEnd = () => {
	const d = drag; drag = null; if(!d) return;
	if(!d.moved){ if(d.from === "grab"){ const [, mid, hi] = sheetSnaps(); setSheet(sheet.h >= hi - 4 ? mid : hi, true); } else panelEl.classList.remove("dragging"); return; }
	sheetRelease(d.v);
};
// en-tête de la fiche (et sa poignée) : on la tire directement
panelEl.querySelector(".ph").addEventListener("pointerdown", e => {
	if(!isPhone() || e.button > 0 || e.target.closest("button:not(.grab),input,a,select,textarea,label")) return;
	dragStart(e.clientY, e.target.closest(".grab") ? "grab" : "head");
	try { e.currentTarget.setPointerCapture(e.pointerId); } catch(x){}
});
panelEl.querySelector(".ph").addEventListener("pointermove", e => { if(drag && drag.from !== "body") dragMove(e.clientY); });
panelEl.querySelector(".ph").addEventListener("pointerup", () => { if(drag && drag.from !== "body") dragEnd(); });
panelEl.querySelector(".ph").addEventListener("pointercancel", () => { if(drag && drag.from !== "body") dragEnd(); });
// contenu : tiré vers le bas quand il est déjà en haut, ou vers le haut tant que la fiche n'est pas en plein écran
let touchY = null;
pbody.addEventListener("touchstart", e => { touchY = isPhone() ? e.touches[0].clientY : null; }, { passive:true });
pbody.addEventListener("touchmove", e => {
	if(touchY == null) return;
	const y = e.touches[0].clientY;
	if(!drag){
		const dy = y - touchY;
		if(Math.abs(dy) < 6) return;
		const atTop = pbody.scrollTop <= 0, full = sheet.h >= sheetSnaps()[2] - 4;
		if((dy > 0 && atTop) || (dy < 0 && !full)) dragStart(touchY, "body"); else { touchY = null; return; }
	}
	e.preventDefault(); dragMove(y);
}, { passive:false });
pbody.addEventListener("touchend", () => { touchY = null; if(drag && drag.from === "body") dragEnd(); });
pbody.addEventListener("touchcancel", () => { touchY = null; if(drag && drag.from === "body") dragEnd(); });
addEventListener("resize", () => {
	if(!isPhone()){ panelEl.style.height = ""; sheet.h = 0; }
	else if(panelEl.classList.contains("on")) setSheet(Math.min(sheet.h || sheetSnaps()[1], sheetSnaps()[2]), false);
});
// décalage vertical de la vue (px) : le lieu visé reste au milieu de l'espace libre entre la barre du haut et la fiche
// hauteurs du dock et de la fiche gardées par un ResizeObserver : les relire (offsetHeight) à chaque image forçait une mise en page
const boxH = new Map();
const boxObs = new ResizeObserver(es => { for(const e of es) boxH.set(e.target, e.target.offsetHeight); });
const heightOf = el => { if(!boxH.has(el)){ boxH.set(el, el.offsetHeight); boxObs.observe(el); } return boxH.get(el); };
function phoneOffsetY(){
	const top = 64, dock = heightOf($("dock"));
	const bottom = panelEl.classList.contains("on") ? dock + (sheet.h || heightOf(panelEl)) : carouselOn ? dock + 96 : dock;
	return Math.min(viewH*.36, Math.max(0, (bottom - top)/2));
}

/* =====================================================================
   Visite guidée : la caméra enchaîne les lieux, une carte raconte chacun
   ===================================================================== */
const TOUR_IDS = ["ha","chapelle","falise","rizomm","jardin","bu","resto","all","maison","sport","residence","rameau","citadelle","cormontaigne"];
const STOP = 9;
let tour = null;
const firstSentence = t => { const m = t.match(/^.{20,240}?[.!?](?=\s|$)/); if(m) return m[0]; const c = t.slice(0, 200); return c.slice(0, c.lastIndexOf(" ")) + "…"; };
const EURA_TOUR = ["wenov", "cyber", "blan", "berges", "pionnieres", "factory", "frenchtech", "metro"];
let dayAfterRide = null;     // journée type à lancer à l'arrivée du métro à Euratechnologies
/* dk : une journée type (DAYS) ; sans dk, la visite libre du lieu où l'on se trouve. Une journée se joue dans sa zone
   (Vauban ou Euratechnologies) : on y va d'abord, en métro s'il le faut. */
function startTour(idle, dk){
	const day = dk && DAYS[dk];
	if(mode === "wenovin"){ exitInterior(false, () => startTour(idle, dk)); return; }
	if(mode !== "ext" && mode !== "eura"){ exitInterior(false, () => startTour(idle, dk)); return; }
	if(day && day.zone === "eura" && mode !== "eura"){ dayAfterRide = dk; goEura(); return; }
	if(day && day.zone !== "eura" && mode === "eura"){ exitInterior(false, () => startTour(idle, dk)); return; }
	closePanel(); setHover(null);
	const here = id => mode === "eura" ? interiors.eura.places[id] : (PLACES[id] || LIFE[id]) && (PLACES[id] || LIFE[id]).target;
	tour = { day, stops: day ? day.steps.filter(s => s.in ? INSIDE.some(([k]) => k === s.in) : here(s.at)) : mode === "eura" ? EURA_TOUR.filter(here) : TOUR_IDS.filter(here), i:-1, t:0, dur:STOP, paused:false, busy:false };
	$("tour").hidden = false;
	$("tour").classList.toggle("day", !!day);
	$("tourFace").innerHTML = day ? portrait(day.look) : "";
	goStop(0);
	syncDock();
	if(day) toast(`Une journée avec ${day.who} : laisse-toi porter, ou touche ⏸ pour prendre la main`, 3200);
	else if(!idle) toast("Visite guidée : laisse-toi porter, ou touche ⏸ pour prendre la main", 3200);
}
const stopAt = s => typeof s === "string" ? s : s.at || s.in;
/* Le lieu où doit se jouer une étape : un intérieur (s.in), ou le dehors de la zone de la journée.
   On y passe par les mêmes fondus que le visiteur (sortir de l'atrium, entrer dans Wenov…). */
function moveTo(want, then){
	if(mode === want) return then();
	const inside = m => m !== "ext" && m !== "eura";
	if(inside(mode)) exitInterior(false, () => moveTo(want, then));      // d'abord ressortir (de Wenov, on ressort dans le quartier)
	else enterInterior(want, then, true);
}
// heure de l'étape → ambiance : jour jusqu'à 17 h, heure dorée jusqu'à 19 h 30, nuit ensuite
const hourMood = h => { const [hh, mm] = h.split("h").map(x => parseInt(x) || 0), t = hh + mm/60; return t < 17 ? "jour" : t < 19.5 ? "doree" : "nuit"; };
function setDayTime(m){
	if(m === dayTime) return;
	dayTime = m; applyAmbiance(false, 3);
}
function goStop(i){
	const n = tour.stops.length, day = tour.day;
	if(day && i >= n){ endDay(); return; }       // une journée ne tourne pas en boucle : elle finit le soir
	tour.i = day ? Math.max(0, i) : (i + n) % n; tour.t = 0;
	const s = tour.stops[tour.i];
	if(day){
		setDayTime(hourMood(s.h));
		const want = s.in || (day.zone === "eura" ? "eura" : "ext");
		if(mode !== want){ tour.busy = true; moveTo(want, () => { if(!tour) return; tour.busy = false; showStop(s); }); return; }
	}
	showStop(s);
}
function showStop(s){
	const n = tour.stops.length, day = tour.day, id = stopAt(s);
	const In = s.in && INSIDE.find(([k]) => k === s.in), p = In ? { icon:In[1], name:In[2] } : PLACES[id] || LIFE[id] || interiors.eura.places[id];
	if(!In) flyToPlace(id, 2.6);
	$("tourK").textContent = day ? `${day.icon} ${day.who} · ${day.level}` : mode === "eura" ? "Quartier Euratechnologies" : PLACES[id] ? "Bâtiment des formations" : "Vie de campus";
	$("tourDots").textContent = day ? `${s.h} · ${tour.i + 1}/${n}` : `${tour.i + 1} / ${n}`;
	$("tourT").textContent = `${p.icon} ${p.name}`;
	$("tourP").textContent = day ? s.t : firstSentence(p.text);
	tour.dur = day ? Math.max(STOP, s.t.length / 15) : STOP;      // le temps de lire la phrase de l'étape
	if(In) return;      // l'intérieur se compte à l'entrée (enterInterior)
	if(mode === "eura") euraStamp(id); else markVisited(id, true);
}
/* Portrait illustré du personnage d'une journée, dessiné en SVG (pas d'image externe) :
   look = { bg, skin, hair, top, style:"long"|"short", glasses } */
function portrait(L){
	const hair = L.style === "long"
		? `<path d="M15 33c0-12 7-20 17-20s17 8 17 20v17h-6V33c-3-5-9-8-11-12-2 4-8 8-11 9v20h-6z" fill="${L.hair}"/>`
		: `<path d="M18 29c-1-9 5-16 14-16s15 6 14 16c-2-4-5-6-8-6-3 2-9 2-12 0-4 0-6 2-8 6z" fill="${L.hair}"/><circle cx="21" cy="21" r="5" fill="${L.hair}"/><circle cx="29" cy="16" r="5" fill="${L.hair}"/><circle cx="38" cy="16" r="5" fill="${L.hair}"/><circle cx="44" cy="22" r="4.5" fill="${L.hair}"/>`;
	const glasses = L.glasses ? `<g fill="none" stroke="#0c2340" stroke-width="1.6"><circle cx="26.5" cy="33" r="4.2"/><circle cx="37.5" cy="33" r="4.2"/><path d="M30.7 33h2.6"/></g>` : "";
	return `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="${L.bg}"/>
		<path d="M10 64c2-12 10-17 22-17s20 5 22 17z" fill="${L.top}"/><rect x="28" y="40" width="8" height="9" rx="3" fill="${L.skin}"/>
		${L.style === "long" ? hair : ""}<ellipse cx="32" cy="32" rx="12" ry="13" fill="${L.skin}"/>${L.style === "long" ? `<path d="M20 30c2-8 7-12 12-12s10 4 12 12c-5-2-9-5-12-9-3 4-7 7-12 9z" fill="${L.hair}"/>` : hair}
		<circle cx="26.5" cy="33" r="1.6" fill="#0c2340"/><circle cx="37.5" cy="33" r="1.6" fill="#0c2340"/>
		<circle cx="23.5" cy="38" r="2.3" fill="#f08a7a" opacity=".45"/><circle cx="40.5" cy="38" r="2.3" fill="#f08a7a" opacity=".45"/>
		<path d="M28.5 39.5q3.5 3 7 0" fill="none" stroke="#0c2340" stroke-width="1.6" stroke-linecap="round"/>${glasses}</svg>`;
}
// fin de journée : la fiche de la formation du personnage prend le relais
function endDay(){
	const d = tour.day;
	stopTour();
	openPanel("f:" + d.fid);
	setTimeout(() => toast(`Fin de la journée de ${d.who} 🌙 Voici sa formation.`, 3600), 1600);      // après le message du tampon de la dernière étape
}
function pauseTour(v){ if(!tour) return; tour.paused = v; $("tourPause").textContent = v ? "▶" : "⏸"; $("tourPause").setAttribute("aria-label", v ? "Reprendre" : "Pause"); if(v) controls.autoRotate = false; }
function stopTour(){
	if(!tour) return;
	tour = null; $("tour").hidden = true; controls.autoRotate = false; syncDock();
	if(dayTime){ dayTime = null; applyAmbiance(false, 3); }      // retour à l'ambiance choisie par le visiteur
}
$("tour").addEventListener("click", e => {
	const b = e.target.closest("[data-tour]"); if(!b || !tour || tour.busy) return;      // pas d'étape suivante pendant un fondu
	const a = b.dataset.tour;
	if(a === "next") goStop(tour.i + 1);
	else if(a === "prev") goStop(tour.i - 1);
	else if(a === "pause") pauseTour(!tour.paused);
	else if(a === "stop") stopTour();
	else if(a === "open"){ const id = stopAt(tour.stops[tour.i]); pauseTour(true); openPanel(id); }
});
function updateTour(dt){
	if(!tour || fly || intro || tour.busy) return;
	if(!tour.paused){
		tour.t += dt;
		controls.autoRotate = !reduceMotion; controls.autoRotateSpeed = .5;
		if(tour.t > tour.dur) goStop(tour.i + 1);
	}
	if(tour) $("tourBar").style.width = Math.min(100, tour.t/tour.dur*100).toFixed(1) + "%";
}

/* =====================================================================
   Accueil guidé (première visite)
   ===================================================================== */
const touch = matchMedia("(pointer:coarse)").matches;
const BORNE = /[?&]borne/.test(location.search);
const COACH = [
	{ ic:"👆", k:"1 / 3 · Se déplacer", t: touch ? "Glisse un doigt pour tourner" : "Glisse pour tourner autour du campus",
	  p: touch ? "Pince avec deux doigts pour zoomer. Fais défiler les cartes du bas : la caméra t'emmène à chaque lieu." : "Molette pour zoomer, clic droit pour te déplacer. Le bouton ⌂ te ramène à la vue d'ensemble." },
	{ ic:"🏛️", k:"2 / 3 · Explorer", t:"Touche un bâtiment ou une épingle", p:"La barre du bas t'emmène directement aux formations, aux lieux du campus ou dans une visite guidée.", dock:true },
	{ ic:"♡", k:"3 / 3 · Garder", t:"Garde les formations qui te plaisent", p:"Touche ♡ sur une formation : elle rejoint ton carnet 📒. À la fin, tu reçois toutes leurs plaquettes d'un coup." }
];
let coach = null;
function startCoach(){ coach = { i:0 }; showCoach(); }
function showCoach(){
	const c = COACH[coach.i];
	$("coachIc").textContent = c.ic; $("coachIc").dataset.step = coach.i; $("coachK").textContent = c.k; $("coachT").textContent = c.t; $("coachP").textContent = c.p;
	$("coachNext").textContent = coach.i === COACH.length - 1 ? "C'est parti !" : "Suivant";
	$("coach").hidden = false;
	$("dock").classList.toggle("pulse", !!c.dock);
}
function endCoach(){ coach = null; $("coach").hidden = true; $("dock").classList.remove("pulse"); store.set("onboarded", true); }
$("coach").addEventListener("click", e => {
	const b = e.target.closest("[data-coach]"); if(!b) return;
	Audio.play("pop");
	if(b.dataset.coach === "skip" || coach.i === COACH.length - 1){ endCoach(); if(b.dataset.coach !== "skip") toast(startHint(), 4000); return; }
	coach.i++; showCoach();
});

/* =====================================================================
   Caméra
   ===================================================================== */
let fly = null, panelShift = false, offX = 0, offY = 0;
function flyTo(pos, target, dur){
	const p0 = camera.position.clone(), t0 = controls.target.clone(), far = Math.max(p0.distanceTo(pos), t0.distanceTo(target));
	if(fly && fly.fov0) camera.fov = fly.fov0;
	// à l'extérieur, un long trajet passe en arc au-dessus des toits (jamais dans un intérieur : il y a un plafond)
	const outside = mode === "ext" && !cine;
	fly = { p0, t0, p1:pos, t1:target, k:0, dur: reduceMotion ? .01 : Math.max(dur, Math.min(3.4, .9 + far/150)),
		arc: outside ? Math.min(45, far*.2) : 0, fov0: outside && far > 40 ? camera.fov : 0 };
	controls.enabled = false;
}
function homeView(){
	const a = innerWidth/innerHeight, dist = a < 1 ? 230 : 165, t = V(0,0,-14);
	return { pos: t.clone().add(V(.18, .55, .82).normalize().multiplyScalar(dist)), target:t };
}
/* Accueil : la façade de l'Hôtel Académique, de plus près, au-dessus du titre (la vue est remontée selon la hauteur du texte). */
function welcomeView(){
	const a = innerWidth/innerHeight, t = V(0, 6, -14);
	return { pos: t.clone().add(V(.22, .4, .88).normalize().multiplyScalar(a < 1 ? 200 : 128)), target:t };
}
const welcomeOffset = () => Math.min(viewH*.3, $("whero").offsetHeight*.45);
/* La brume commence toujours un peu derrière le point regardé : le campus reste net,
   même quand la caméra recule (vue d'ensemble sur téléphone), et seul l'horizon s'estompe. */
function fogFollow(force){
	const d = camera.position.distanceTo(controls.target), Q = QUALITY[quality];
	let near = Math.max(170, d*1.05), far = Math.max(Q.far, near + 260);
	if(weather === "brouillard"){ near = Math.max(30, d*.5); far = near + 240; }          // brouillard du matin : le lointain disparaît
	else if(weather === "pluie"){ near = Math.max(90, d*.7); far = Math.max(near + 200, Q.far*.85); }
	// caméra haute : le plan proche recule (de 2 à 8 m), la profondeur gagne en précision et les façades lointaines
	// ne scintillent plus, même sur les appareils à 16 bits de profondeur ; rien ne dépasse les toits à cette hauteur
	if(!walk && !street){ const n = THREE.MathUtils.clamp(2 + (camera.position.y - 40)*.05, 2, 8); if(Math.abs(n - camera.near) > .25){ camera.near = n; camera.updateProjectionMatrix(); } }
	if(!force && Math.abs(far - scene.fog.far) < 8 && Math.abs(near - scene.fog.near) < 8) return;
	scene.fog.near = near; scene.fog.far = far;
	camera.far = far + 60; camera.updateProjectionMatrix();
}
function flyHome(d){ if(street) endStreet(); const h = homeView(); flyTo(h.pos, h.target, d); }
/* La source d'ombre suit la caméra par pas d'un texel : sans ça, les bords d'ombre « grouillent ». */
const _sx = new THREE.Vector3(), _sy = new THREE.Vector3(), _sz = new THREE.Vector3(), _up = new THREE.Vector3(0,1,0);
const _sunWas = new THREE.Vector3();
function placeSun(L){
	const t = controls.target;
	_sunWas.copy(sun.position);
	_sz.copy(L.sunPos);
	const dist = _sz.length(); _sz.normalize();
	_sx.crossVectors(_up, _sz).normalize(); _sy.crossVectors(_sz, _sx);
	const texel = (sun.shadow.camera.right - sun.shadow.camera.left)/sun.shadow.mapSize.x;
	const a = Math.round(t.dot(_sx)/texel)*texel, b = Math.round(t.dot(_sy)/texel)*texel, c = Math.round(t.dot(_sz)/4)*4;
	sun.target.position.set(0,0,0).addScaledVector(_sx, a).addScaledVector(_sy, b).addScaledVector(_sz, c);
	sun.position.copy(sun.target.position).addScaledVector(_sz, dist);
	sun.target.updateMatrixWorld();
	return sun.position.distanceToSquared(_sunWas) > 1e-6;
}
const ease = k => k < .5 ? 4*k*k*k : 1 - Math.pow(-2*k+2, 3)/2;

/* =====================================================================
   Boucle
   ===================================================================== */
const clock = new THREE.Clock();
let first = true, lastMinute = -1;
/* =====================================================================
   Qualité graphique : devinée au départ, ajustée si l'appareil peine
   ===================================================================== */
const QUALITY = {
	haute:   { label:"haute",   ratio: small ? 1.5 : 2, shadows:true,  map:small ? 1024 : 2048, parts:1,  horizon:2, crowd:1,   far:430, rank:2, post:true,  ao:!small },
	moyenne: { label:"moyenne", ratio:1.25,             shadows:true,  map:1024,                parts:.5, horizon:1, crowd:.7,  far:390, rank:1, post:false, ao:false },
	basse:   { label:"basse",   ratio:1,                shadows:false, map:512,                 parts:0,  horizon:0, crowd:.45, far:320, rank:0, post:false, ao:false }
};
/* Post-traitement (qualité haute) : chargé à la demande, la première fois qu'on passe en qualité haute */
let post = null, postOn = false, postLoading = null;
function wantPost(on){
	postOn = on;
	if(!on || post || postLoading) return;
	postLoading = createPost(renderer, scene, camera).then(p => {
		post = p; postLoading = null;
		post.setSize(innerWidth, innerHeight, renderer.getPixelRatio());
		post.setNight(light ? light.nightK : 0);
	}).catch(e => { console.warn("post-traitement indisponible", e); postLoading = null; postOn = false; });
}
let qualityMode = store.get("quality", "auto"); if(!["auto","haute","moyenne","basse"].includes(qualityMode)) qualityMode = "auto";
let quality = "haute";
function guessQuality(){
	// une baisse automatique est gardée 3 jours, pas pour toujours : un seul moment de lenteur (chargement,
	// téléphone chaud, onglet en arrière-plan) ne doit pas condamner l'appareil à la qualité basse
	const remembered = store.get("qualityAuto", null);
	if(remembered && QUALITY[remembered.q] && remembered.until > Date.now()) return remembered.q;
	let gpu = "";
	try { const gl = renderer.getContext(), ext = gl.getExtension("WEBGL_debug_renderer_info"); gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ""; } catch(e){}
	const weakGpu = /mali|adreno \(?tm\)? ?[1-5]\d\d|powervr|intel.*hd graphics [2-5]|swiftshader|llvmpipe|software/i.test(gpu);
	const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
	if(weakGpu && (small || cores <= 4)) return "basse";
	if(weakGpu || small || cores <= 4 || mem <= 4) return "moyenne";
	return "haute";
}
function shadowsOn(light, on, size){
	light.castShadow = on;
	if(light.shadow.mapSize.x !== size){ light.shadow.mapSize.set(size, size); if(light.shadow.map){ light.shadow.map.dispose(); light.shadow.map = null; } }
}
/* Hors qualité haute, seuls les bâtiments et les feuillages portent une ombre : passants, troncs, réverbères,
   cheminées et lucarnes (des milliers de petits objets) doublaient presque le coût de chaque mise à jour des ombres
   pour un effet invisible sur un écran de téléphone. */
const KEEP_SHADOW = /Icosahedron|Cone|Dodecahedron/;
function smallCasters(root){
	const full = QUALITY[quality].rank >= 2, _s = new THREE.Vector3();
	root.traverse(o => {
		if(!o.isMesh) return;
		const u = o.userData;
		if(u.cs0 === undefined){
			u.cs0 = o.castShadow;
			if(o.isInstancedMesh) u.small = !KEEP_SHADOW.test(o.geometry.type);
			else { const g = o.geometry; if(!g.boundingSphere) g.computeBoundingSphere(); o.updateWorldMatrix(true, false); _s.setFromMatrixScale(o.matrixWorld); u.small = g.boundingSphere.radius*Math.max(_s.x, _s.y, _s.z) < 1.4; }
		}
		if(u.cs0) o.castShadow = full || !u.small;
	});
}
function qualityInterior(I){
	const Q = QUALITY[quality];
	I.scene.traverse(o => { if(o.isDirectionalLight) shadowsOn(o, Q.shadows, Math.min(Q.map*2, 2048)); });
	smallCasters(I.scene);
}
function setQuality(level){
	quality = level;
	document.documentElement.dataset.qualite = level;      // les mini-jeux suivent le même niveau (qualiteJeu, js/games/rendu.js)
	const Q = QUALITY[level];
	renderer.setPixelRatio(Math.min(devicePixelRatio, Q.ratio)*perf.dyn);
	renderer.setSize(innerWidth, innerHeight);
	wantPost(Q.post);
	if(post) post.setSize(innerWidth, innerHeight, renderer.getPixelRatio());
	shadowsOn(sun, Q.shadows, Q.map);
	smallCasters(scene);
	if(ortho.started) updateOrtho();
	shadowDirty = true;
	setFarLevel(Q.horizon);
	canopyIM.geometry = [simpleCrown, midCrown, fullCrown][Q.rank]; traffic.setLevel(Q.rank === 2 ? 1 : Q.rank === 1 ? .6 : .3); trunkIM.geometry = Q.rank === 0 ? simpleTrunk : trunkGeo;
	const walkers = students.filter(s => !s.chat); walkers.forEach((s, i) => { s.off = (i + .5)/walkers.length > Q.crowd; s.g.visible = !s.off; });
	fogFollow(true);
	for(const k in interiors) if(interiors[k]) qualityInterior(interiors[k]);
	partIM.count = reduceMotion ? 0 : Math.round(season.parts.n*Q.parts);
	renderAmbiancePop();
}
/* En mode auto : la résolution s'ajuste en continu (60 → 100 %) pour garder l'image fluide ;
   si l'image reste sous ~30 i/s malgré tout, on descend d'un cran de qualité. */
const perf = { acc:0, n:0, slow:0, cool:6, dyn:1, test:null, good:0, ceil:1.01, locked:false };
function setDyn(v){
	perf.dyn = v;
	renderer.setPixelRatio(Math.min(devicePixelRatio, QUALITY[quality].ratio)*v);
	renderer.setSize(innerWidth, innerHeight);
	if(post) post.setSize(innerWidth, innerHeight, renderer.getPixelRatio());
}
function watchPerf(rawDt){
	if(qualityMode !== "auto" || document.hidden || !entered || intro || rawDt > .25) return;
	perf.cool -= rawDt; perf.acc += rawDt; perf.n++;
	if(perf.acc < 1.5) return;
	const fps = perf.n/perf.acc; perf.acc = 0; perf.n = 0;
	if(perf.cool > 0) return;
	// on vient de baisser la résolution : si ce n'est pas plus fluide, ce n'est pas elle qui limite (écran bridé à 30 i/s…) → on revient
	if(perf.test){
		const T = perf.test; perf.test = null; perf.cool = 1;
		if(fps < T.fps + 3){ setDyn(T.dyn); perf.locked = true; } else perf.ceil = T.dyn;
		return;
	}
	if(fps < 48 && !perf.locked && perf.dyn > .62){ perf.test = { fps, dyn:perf.dyn }; setDyn(Math.max(.6, perf.dyn - .12)); perf.good = 0; perf.cool = .5; return; }
	if(fps > 57){ if(perf.dyn < 1 && perf.dyn + .1 < perf.ceil && ++perf.good >= 3){ setDyn(Math.min(1, perf.dyn + .1)); perf.good = 0; perf.cool = 1; } }
	else perf.good = 0;
	perf.slow = fps < 30 ? perf.slow + 1 : 0;
	if(perf.slow >= 2 && QUALITY[quality].rank > 0){
		const next = quality === "haute" ? "moyenne" : "basse";
		setQuality(next); store.set("qualityAuto", { q:next, until:Date.now() + 3*864e5 });
		perf.slow = 0; perf.cool = 6;
		toast(`Qualité graphique ajustée (${QUALITY[next].label}) pour plus de fluidité`, 2600);
	}
}
/* ?perf : relevé affiché en haut de l'écran, pour les essais sur de vrais téléphones (toucher le relevé le copie) */
const perfHud = /[?&]perf/.test(location.search) ? (() => {
	let gpu = "?", depthBits = "?";
	try { const gl = renderer.getContext(); depthBits = gl.getParameter(gl.DEPTH_BITS); } catch(e){}
	try { const gl = renderer.getContext(), ext = gl.getExtension("WEBGL_debug_renderer_info"); gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "?"; } catch(e){}
	const el = document.createElement("pre");
	el.style.cssText = "position:fixed;top:4px;left:4px;z-index:9999;margin:0;padding:6px 8px;font:11px/1.35 ui-monospace,monospace;color:#fff;background:rgba(0,0,0,.62);border-radius:6px;white-space:pre-wrap;max-width:min(80vw,calc(100vw - 124px))";  // laisse libres les boutons « M » et « ⋯ »
	el.addEventListener("click", () => { navigator.clipboard?.writeText(el.textContent).then(() => toast("Relevé copié"), () => {}); });
	document.body.appendChild(el);
	renderer.info.autoReset = false;          // une image peut compter plusieurs passes (ombres, post-traitement)
	const S = { acc:0, n:0, worst:0, tris:0, calls:0 };
	return {
		begin(){ renderer.info.reset(); },
		end(rawDt){
			S.acc += rawDt; S.n++; S.worst = Math.max(S.worst, rawDt);
			S.tris = Math.max(S.tris, renderer.info.render.triangles); S.calls = Math.max(S.calls, renderer.info.render.calls);
			if(S.acc < .5) return;
			const pr = renderer.getPixelRatio();
			el.textContent = [
				`${(S.n/S.acc).toFixed(0)} i/s · pire image ${(S.worst*1000).toFixed(0)} ms`,
				`${(S.tris/1000).toFixed(0)} k triangles · ${S.calls} appels`,
				`qualité ${quality} (${qualityMode}) · résolution ×${pr.toFixed(2)} (${Math.round(innerWidth*pr)}×${Math.round(innerHeight*pr)})`,
				`lointain ${horizon ? "chargé" : "en attente"} · ${navigator.hardwareConcurrency || "?"} cœurs · ${navigator.deviceMemory || "?"} Go · profondeur ${depthBits} bits`,
				gpu
			].join("\n");
			S.acc = S.n = S.worst = S.tris = S.calls = 0;
		}
	};
})() : null;

let gamePaused = false;     // le campus ne se dessine pas pendant un mini-jeu (une seule scène 3D à la fois)
function frame(){
	if(gamePaused){ clock.getDelta(); requestAnimationFrame(frame); return; }
	const rawDt = clock.getDelta(), dt = Math.min(rawDt, .05), t = clock.elapsedTime;
	watchPerf(rawDt);
	if(perfHud) perfHud.begin();
	TIME.value = t;
	stepLight(Math.min(rawDt, .5)); stepOrtho(dt);          // lumière : en temps réel, le fondu dure autant sur un appareil lent

	if(cine){
		cine.A.tick(dt);
		const r = cine.A.cam();
		camera.position.copy(r.pos); controls.target.copy(r.target); camera.lookAt(controls.target);
		// sur le quai, un champ de vision plus large (surtout en portrait) ; on revient à la normale pendant le fondu
		const fov = r.under ? (innerWidth < innerHeight ? 74 : 54) : cine.fov;
		if(camera.fov !== fov){ camera.fov = fov; camera.updateProjectionMatrix(); }
		$("fade").classList.toggle("on", !!r.fade);          // fondu au pied de l'escalier
		if(r.done){ $("fade").classList.remove("on"); endArrival(); }
	} else if(walk){
		updateWalk(dt);
	} else if(intro){
		intro.k = Math.min(1, intro.k + dt/intro.dur);
		const e = ease(intro.k);
		camera.position.copy(intro.pos.getPoint(e)); controls.target.copy(intro.tgt.getPoint(e));
		camera.lookAt(controls.target);
		$("introCap").textContent = intro.k < .35 ? "Lille · la Citadelle" : intro.k < .62 ? "Le quartier Vauban" : "L'Université Catholique";
		if(intro.k >= 1) endIntro();
	} else {
		if(fly){
			fly.k = Math.min(1, fly.k + dt/fly.dur);
			const e = ease(fly.k);
			camera.position.lerpVectors(fly.p0, fly.p1, e);
			controls.target.lerpVectors(fly.t0, fly.t1, e);
			const bump = Math.sin(Math.PI*e);
			if(fly.arc) camera.position.y += bump*fly.arc;
			if(fly.fov0){ camera.fov = fly.fov0 + 3.5*bump; camera.updateProjectionMatrix(); }
			if(fly.k >= 1){ if(fly.fov0){ camera.fov = fly.fov0; camera.updateProjectionMatrix(); } fly = null; controls.enabled = entered; }
		}
		updateTour(dt);
		const b = limits.box;
		controls.target.x = THREE.MathUtils.clamp(controls.target.x, b[0], b[1]);
		controls.target.z = THREE.MathUtils.clamp(controls.target.z, b[2], b[3]);
		if(!entered && controls.autoRotate && Math.abs(controls.getAzimuthalAngle() - .245) > .5) controls.autoRotateSpeed = Math.sign(controls.getAzimuthalAngle() - .245)*.3;          // accueil : la vue va et vient devant la façade
		controls.update();
		if(street && !fly){ const dy = STREET_EYE - camera.position.y; camera.position.y = STREET_EYE; controls.target.y += dy; }          // à hauteur d'yeux, on ne vole pas
	}

	// fiche ouverte (ordinateur : à droite) ou fiche / carrousel (téléphone : en bas) : la vue se décale
	const phone = isPhone(), k5 = Math.min(1, dt*5);
	offX += ((!phone && panelShift ? 210 : 0) - offX)*k5;
	offY += ((!entered ? welcomeOffset() : phone ? phoneOffsetY() : 0) - offY)*(drag || first ? 1 : k5);
	if(Math.abs(offX) > .5 || Math.abs(offY) > .5) camera.setViewOffset(viewW, viewH, offX, offY, viewW, viewH);
	else if(camera.view && camera.view.enabled) camera.clearViewOffset();

	if(rame && rame.on){
		rame.update(dt, t);
		renderer.shadowMap.autoUpdate = true;
		draw(rame.scene, rame.camera);
	} else if(mode !== "ext"){
		interiors[mode].update(dt, t, camera);
		renderer.shadowMap.autoUpdate = true;
		draw(interiors[mode].scene, camera);
	} else {
		if(placeSun(light)) shadowDirty = true;
		updateStudents(dt, t);
		updateFlocks(dt, t);
		updatePigeons(dt, t);
		if(partIM.count) updateParts(dt, t);
		updateSmoke(dt);
		updateBoats(dt, t);
		rain.follow(camera.position);
		for(const d of ducks){
			const c = d.line, n = c.length/2 - 1; if(n < 1) continue;
			const k = ((Math.sin(t*.02 + d.ph)*.5 + .5)*.8 + .1)*n, i = Math.floor(k), f = k - i;
			const x = c[i*2] + (c[i*2+2]-c[i*2])*f, z = c[i*2+1] + (c[i*2+3]-c[i*2+1])*f;
			d.g.position.set(x + Math.sin(d.ph)*1.5, .14 + Math.sin(t*1.6 + d.ph)*.04, z);
			d.g.rotation.y = Math.atan2(c[i*2+2]-c[i*2], c[i*2+3]-c[i*2+1]) + (Math.cos(t*.02 + d.ph) < 0 ? Math.PI : 0);
		}
		for(const c of clouds){ c.g.position.x += c.v*dt; if(c.g.position.x > 320) c.g.position.x = -320; }
		for(const f of flags){
			const pos = f.mesh.geometry.attributes.position;
			for(let i=0;i<pos.count;i++){ const x = f.base[i*3]; pos.array[i*3+2] = Math.sin(x*2.2 - t*3 + f.ph)*.16*(x/2.2); }
			pos.needsUpdate = true;
		}
		const now = new Date(), mins = now.getMinutes() + now.getSeconds()/60, hrs = (now.getHours()%12) + mins/60;
		clockHands.minHand.rotation.z = -mins/60*Math.PI*2;
		clockHands.hourHand.rotation.z = -hrs/12*Math.PI*2;
		if(now.getMinutes() === 0 && lastMinute === 59 && entered){ Audio.play("chime"); setTimeout(scarePigeons, 250); }
		lastMinute = now.getMinutes();
		if(mode === "ext") fogFollow();
		if(mode === "ext") traffic.update(dt);
		if(mode === "ext" && landmarks.declutter && (++declutterN % 6 === 0)) landmarks.declutter(camera);          // étiquettes qui se recouvrent à l'écran : la plus lointaine monte
		crowd.update();
		// la rame et la station souterraine bougent pendant les cinématiques : ombres en continu ; sinon à la demande
		renderer.shadowMap.autoUpdate = !!cine;
		if(shadowDirty){ renderer.shadowMap.needsUpdate = true; shadowDirty = false; }
		draw(scene, camera, true);
	}
	if(entered){ syncCarousel(); updatePins(); }
	if(perfHud) perfHud.end(rawDt);
	if(first){ first = false; performance.mark("campus-ready"); window.campusProgress?.(100, "Bienvenue"); setTimeout(() => $("loader").classList.add("gone"), 150); prefetchLater(); setTimeout(loadFar, 400); setTimeout(updateOrtho, 700); setTimeout(() => { smallCasters(scene); shadowDirty = true; }, 3000); }
	requestAnimationFrame(frame);
}
addEventListener("resize", () => {
	camera.aspect = innerWidth/innerHeight; camera.updateProjectionMatrix();
	renderer.setSize(innerWidth, innerHeight);
	if(post) post.setSize(innerWidth, innerHeight, renderer.getPixelRatio());
	shadowDirty = true;
});
/* Rendu d'une image : directement, ou par le post-traitement en qualité haute (occlusion ambiante dehors seulement) */
function draw(sc, cam, outside){
	if(post && postOn) post.render(sc, cam, outside && QUALITY[quality].ao);
	else renderer.render(sc, cam);
}
/* =====================================================================
   Écran de veille : sans interaction, la visite guidée se lance seule.
   ?borne : mode stand (JPO, salons) — pas d'accueil, visite en boucle.
   ===================================================================== */
const IDLE_MS = BORNE ? 30000 : 60000;
let lastInput = performance.now(), idleTour = false;
for(const ev of ["pointerdown","keydown","wheel","touchstart"]){
	addEventListener(ev, () => {
		lastInput = performance.now();
		if(idleTour && tour){ idleTour = false; stopTour(); }
	}, { passive:true, capture:true });
}
setInterval(() => {
	// jamais pendant un mini-jeu, le formulaire, ou (hors borne) quand le visiteur lit un panneau
	if(!entered || tour || intro || coach || cine || riding || walk || !$("badge").hidden || mode !== "ext" || gamePaused || !$("lead").hidden || !$("welcome").classList.contains("gone")) return;
	if(!BORNE && (current || !$("ambiance").hidden)) return;
	if(performance.now() - lastInput > IDLE_MS){ idleTour = true; startTour(true); }
}, 2000);

{ const w = welcomeView(); camera.position.copy(w.pos); controls.target.copy(w.target); }
applyAmbiance(true);
setQuality(qualityMode === "auto" ? guessQuality() : qualityMode);
refreshHud();
if(BORNE){
	profile = profile || "lycee";
	$("musicPref").checked = false;
	enter();
	lastInput = -1e9;      // la visite démarre dès la fin de l'intro
}
// lien direct vers un mini-jeu (?jeu=dmb : l'identifiant de la formation), pour les enseignants qui le valident ;
// avec &relecture, une bannière chronomètre la partie et tient un journal, repris tout seul par la page relecture/ (même site)
const QS = new URLSearchParams(location.search);
const JEU = QS.get("jeu");
const relecture = GAMES[JEU] && QS.has("relecture") ? relectureMode(JEU, QS.get("relecture")) : null;
if(!BORNE && GAMES[JEU]){
	profile = profile || (JEU === "dmb" ? "bac3" : "lycee");
	$("musicPref").checked = false;
	store.set("introSeen", true);
	enter();
	openGame(JEU);
	$("loader").classList.add("gone");      // le campus ne se dessine pas pendant le jeu : il apparaîtra à la sortie
}
function relectureMode(fid, page){
	const info = GAME_INFO[GAMES[fid]], t0 = Date.now(), steps = [];
	let errors = 0, end = "Partie non terminée", jumps = [], jumped = false;
	const cur = () => steps[steps.length - 1];
	const stage = name => { if(jumped){ jumped = false; name = `↪ ${name} (saut direct)`; } if(cur()?.name === name) return; const now = Date.now(); if(cur()) cur().end = now; steps.push({ name, start:now, err:0, why:[], notes:[] }); };
	const dur = ms => { const s = Math.round(ms/1000), m = Math.floor(s/60); return m ? `${m} min ${String(s % 60).padStart(2, "0")} s` : `${s} s`; };
	const plural = n => `${n} erreur${n > 1 ? "s" : ""}`, short = n => `${n} err.`;
	const text = () => {
		const now = Date.now(), notes = steps.reduce((n, st) => n + st.notes.length, 0);
		return [`Journal de partie · ${info.title}`,
			`${new Date(t0).toLocaleString("fr-FR", { dateStyle:"short", timeStyle:"short" })} · ${dur(now - t0)} · ${plural(errors)}${notes ? ` · ${notes} note${notes > 1 ? "s" : ""}` : ""} · ${end}`,
			`Écran ${innerWidth}×${innerHeight}${matchMedia("(pointer:coarse)").matches ? ", tactile" : ""}`,
			...steps.flatMap(st => [`- ${st.name} : ${dur((st.end || now) - st.start)}${st.err ? `, ${plural(st.err)}` : ""}${st.why.length ? ` (${st.why.join(" ; ")})` : ""}`,
				...st.notes.map(n => `  ✏️ ${n}`)])].join("\n");
	};
	// bannière discrète : une pastille (chrono, erreurs, note, menu) qu'on peut glisser où elle gêne le moins ;
	// le reste (aller à une étape, copier le journal, formulaire) s'ouvre dans un petit menu
	const el = document.createElement("div");
	el.id = "relecture";
	const form = `relecture/#${fid}`;
	el.innerHTML = `<div data-row><b data-grip title="Glisser pour déplacer">⠿ ●</b><span data-t>0:00</span><span data-e>0 err.</span>
		<button type="button" data-note title="Noter une remarque sur cet écran">✏️</button><button type="button" data-more title="Plus d'options" aria-expanded="false">⋯</button></div>
		<div data-menu hidden><select data-jump aria-label="Aller directement à une étape" hidden><option value="">Aller à une étape…</option></select>
		<button type="button" data-copy>Copier le journal</button><a data-form href="${form}" target="_blank" rel="noopener">Formulaire ↗</a></div>
		<form data-pad hidden><textarea rows="3" maxlength="500" placeholder="Ce qui ne va pas sur cet écran (la note est rangée à l'étape en cours)"></textarea><div><button type="submit">Ajouter au journal</button><button type="button" data-cancel>Annuler</button></div></form>`;
	el.style.cssText = "position:fixed;z-index:70;left:50%;top:max(8px, env(safe-area-inset-top, 0px));transform:translateX(-50%);display:flex;flex-direction:column;gap:6px;width:max-content;max-width:min(340px, calc(100vw - 16px));padding:4px 5px 4px 8px;border-radius:12px;background:rgba(24,28,38,.82);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);color:#fff;font:700 12px Nunito,system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.22);touch-action:none";
	el.querySelector("[data-row]").style.cssText = "display:flex;align-items:center;gap:7px;white-space:nowrap";
	for(const b of el.querySelectorAll("button, a, select")) b.style.cssText = "font:700 12px Nunito,system-ui,sans-serif;color:#18202c;background:#ffd36b;border:0;border-radius:8px;padding:4px 8px;cursor:pointer;text-decoration:none;text-align:center;max-width:100%";
	for(const b of el.querySelectorAll("[data-row] button")) b.style.padding = "2px 7px";
	el.querySelector("[data-more]").style.background = el.querySelector("[data-jump]").style.background = el.querySelector("[data-cancel]").style.background = "#e8edf5";
	const menu = el.querySelector("[data-menu]");
	menu.style.cssText = "flex-direction:column;gap:6px";
	const showMenu = on => { menu.hidden = !on; menu.style.display = on ? "flex" : ""; el.querySelector("[data-more]").setAttribute("aria-expanded", on); };
	el.querySelector("[data-more]").addEventListener("click", () => { pad.hidden = true; showMenu(menu.hidden); });
	const pad = el.querySelector("[data-pad]"), ta = pad.querySelector("textarea");
	pad.style.cssText = "margin:0;width:min(300px, calc(100vw - 30px))";          // pas de display ici : l'attribut hidden doit pouvoir la masquer
	ta.style.cssText = "display:block;box-sizing:border-box;margin-bottom:6px;font:500 14px Nunito,system-ui,sans-serif;border-radius:8px;border:0;padding:8px;width:100%;resize:vertical;color:#18202c";
	pad.querySelector("div").style.cssText = "display:flex;gap:6px";
	const grip = el.querySelector("[data-grip]");
	grip.style.cssText = "color:#ff8f7a;cursor:grab;user-select:none;-webkit-user-select:none;padding:2px 0";
	// glisser la pastille (souris ou doigt) ; la place est retenue pour les parties suivantes
	const place = (x, y) => {
		const r = el.getBoundingClientRect(), X = Math.max(4, Math.min(innerWidth - r.width - 4, x)), Y = Math.max(4, Math.min(innerHeight - r.height - 4, y));
		Object.assign(el.style, { left:X + "px", top:Y + "px", right:"auto", transform:"none" });
		return [X/innerWidth, Y/innerHeight];
	};
	// téléphone : le haut de l'écran est pris par les compteurs du jeu ; la pastille se range à droite, sous la croix
	// et se réduit au chrono et au menu, où passe le bouton de note
	if(innerWidth < 640){
		Object.assign(el.style, { left:"auto", right:"max(8px, env(safe-area-inset-right, 0px))", top:"calc(max(8px, env(safe-area-inset-top, 0px)) + 58px)", transform:"none" });
		el.querySelector("[data-e]").hidden = true;
		const note = el.querySelector("[data-note]"); note.textContent = "✏️ Noter une remarque"; note.style.padding = "4px 8px"; menu.prepend(note);
	}
	try { const p = JSON.parse(localStorage.getItem("relecture-place")); if(p) requestAnimationFrame(() => { el.style.right = "auto"; place(p[0]*innerWidth, p[1]*innerHeight); }); } catch(e){}
	grip.addEventListener("pointerdown", e => {
		e.preventDefault(); grip.setPointerCapture(e.pointerId); grip.style.cursor = "grabbing";
		const r = el.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
		const move = m => place(m.clientX - dx, m.clientY - dy);
		const up = u => { grip.removeEventListener("pointermove", move); grip.style.cursor = "grab"; try { localStorage.setItem("relecture-place", JSON.stringify(place(u.clientX - dx, u.clientY - dy))); } catch(x){} };
		grip.addEventListener("pointermove", move); grip.addEventListener("pointerup", up, { once:true });
	});
	document.body.append(el);
	const copy = async () => {
		const b = el.querySelector("[data-copy]");
		try { await navigator.clipboard.writeText(text()); b.textContent = "Journal copié ✓"; }
		catch(e){ prompt("Copiez ce journal puis collez-le dans le formulaire :", text()); }
		setTimeout(() => b.textContent = "Copier le journal", 2200);
	};
	el.querySelector("[data-copy]").addEventListener("click", copy);
	el.querySelector("[data-form]")?.addEventListener("click", copy);
	// note libre, rangée à l'étape en cours
	el.querySelector("[data-note]").addEventListener("click", () => { showMenu(false); pad.hidden = !pad.hidden; if(!pad.hidden) ta.focus(); });
	pad.querySelector("[data-cancel]").addEventListener("click", () => { pad.hidden = true; ta.value = ""; });
	pad.addEventListener("submit", e => {
		e.preventDefault();
		const n = ta.value.replace(/\s+/g, " ").trim(); if(!n) return;
		if(!cur()) stage("Accueil du jeu");
		cur().notes.push(n); ta.value = ""; pad.hidden = true; save();
		const b = el.querySelector("[data-note]"), was = b.textContent; b.textContent = "✓ Note ajoutée"; setTimeout(() => b.textContent = was, 1800);
	});
	// pas à pas : sauter directement à une étape du jeu
	const sel = el.querySelector("[data-jump]");
	sel.addEventListener("change", () => {
		const j = jumps[+sel.value]; sel.value = "";
		if(!j) return;
		showMenu(false);
		jumped = true;
		try { j[1](); } catch(x){ console.warn(x); }
	});
	// le journal est gardé pour la page de relecture du même site, qui le reprend dans le formulaire
	const save = () => { try { localStorage.setItem("relecture-journal-" + fid, text()); } catch(e){} };
	const tick = () => { const s = Math.floor((Date.now() - t0)/1000); el.querySelector("[data-t]").textContent = `${Math.floor(s/60)}:${String(s % 60).padStart(2, "0")}`; if(s % 5 === 0) save(); };
	setInterval(tick, 1000);
	return {
		text,
		event(ev, v){
			if(ev === "stage") stage(String(v));
			else if(ev === "missions"){ jumps = v || []; sel.innerHTML = `<option value="">Aller à une étape…</option>` + jumps.map((j, i) => `<option value="${i}">${j[0]}</option>`).join(""); sel.hidden = !jumps.length; }
			else if(ev === "err"){ if(!cur()) stage("Accueil du jeu"); errors++; cur().err++; if(typeof v === "string" && v && cur().why.length < 4) cur().why.push(v.replace(/\s+/g, " ").slice(0, 90)); }
			else if(ev === "win"){ end = `Terminée, mention ${v}`; el.querySelector("[data-copy]").textContent = "Partie finie : copier le journal"; showMenu(true); }
			else if(ev === "close"){ jumps = []; sel.hidden = true; if(end === "Partie non terminée") stage("Jeu fermé, retour au campus"); }
			el.querySelector("[data-e]").textContent = short(errors);
			save();
		}
	};
}
if(/[?&]debug/.test(location.search)) window.campus = { THREE, scene, camera, controls, renderer, city, selectPlace, enterInterior, exitInterior, openGame, PLACES, LIFE, MAP, interiors, relecture, frame, get mode(){ return mode; },
	// tournage du film de présentation (tools/film/film.js) : changer de lieu sans cinématique, figer la résolution
	loadInterior, placeIn, placeExt, perf, set fly(v){ fly = v; }, set intro(v){ intro = v; },
	view(px,py,pz,tx,ty,tz){ fly = null; intro = null; camera.position.set(px,py,pz); controls.target.set(tx,ty,tz); controls.update(); if(entered) updatePins(); },
	set(k,v){ if(k === "season") seasonKey = v; if(k === "time") timeMode = v; applyAmbiance(true); },
	// heure solaire figée (captures avant/après : tools/captures_rendu.cjs) ; heure() sans argument rend l'horloge réelle
	heure(iso){ vitrine = false; clockFixed = iso ? new Date(iso) : null; timeMode = "auto"; dayTime = null; applyAmbiance(true); return { ...nowSun(), night, golden }; }, setQuality, get post(){ return post; }, crowd, get quality(){ return quality; }, get far(){ return { horizon, farWood }; } };
requestAnimationFrame(frame);
