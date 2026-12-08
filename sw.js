/* Service worker du campus 3D : la borne de la JPO (et tout visiteur déjà venu) continue de marcher sans réseau.
   - À l'installation, tout le site est mis en cache : pages, modules (avec leur numéro ?v=), three.js, images.
   - Pages : réseau d'abord (pour voir les mises à jour), cache si le réseau manque ou tarde plus de 4 secondes.
   - Modules, images, three.js : cache d'abord. Un nouveau numéro de version change leur adresse, donc rien de périmé.
   - Polices Google : servies du cache, rafraîchies en arrière-plan.
   - Le reste (formulaire, météo, mesure d'audience) passe toujours par le réseau.
   VERSION et FILES sont réécrits par tools/version.py : ne pas les modifier à la main. */
const VERSION = "4177f1f2af";
const FILES = [
	"./",
	"index.html",
	"liste.html",
	"credits.html",
	"formations.json",
	"js/atrium.js?v=4177f1f2af",
	"js/audio.js?v=4177f1f2af",
	"js/bu.js?v=4177f1f2af",
	"js/chapelle.js?v=4177f1f2af",
	"js/citadelle.js?v=4177f1f2af",
	"js/citadelle_osm.js?v=4177f1f2af",
	"js/city.js?v=4177f1f2af",
	"js/data.js?v=4177f1f2af",
	"js/details.js?v=4177f1f2af",
	"js/eura.js?v=4177f1f2af",
	"js/eura_details.js?v=4177f1f2af",
	"js/eura_extra.js?v=4177f1f2af",
	"js/eura_far.js?v=4177f1f2af",
	"js/euramap.js?v=4177f1f2af",
	"js/games/affaires-data.js?v=4177f1f2af",
	"js/games/affaires.js?v=4177f1f2af",
	"js/games/audit.js?v=4177f1f2af",
	"js/games/biodata.js?v=4177f1f2af",
	"js/games/boutique.js?v=4177f1f2af",
	"js/games/bureau.js?v=4177f1f2af",
	"js/games/cargo.js?v=4177f1f2af",
	"js/games/clinique.js?v=4177f1f2af",
	"js/games/coldchain.js?v=4177f1f2af",
	"js/games/comite.js?v=4177f1f2af",
	"js/games/comptoir.js?v=4177f1f2af",
	"js/games/crise.js?v=4177f1f2af",
	"js/games/dossier.js?v=4177f1f2af",
	"js/games/gaming.js?v=4177f1f2af",
	"js/games/guichet-data.js?v=4177f1f2af",
	"js/games/guichet.js?v=4177f1f2af",
	"js/games/jardin.js?v=4177f1f2af",
	"js/games/jourj.js?v=4177f1f2af",
	"js/games/jpo.js?v=4177f1f2af",
	"js/games/marquelle.js?v=4177f1f2af",
	"js/games/moniac.js?v=4177f1f2af",
	"js/games/palier.js?v=4177f1f2af",
	"js/games/patrimoine.js?v=4177f1f2af",
	"js/games/rancon.js?v=4177f1f2af",
	"js/games/rendu.js?v=4177f1f2af",
	"js/games/robot.js?v=4177f1f2af",
	"js/games/ruee-data.js?v=4177f1f2af",
	"js/games/ruee.js?v=4177f1f2af",
	"js/games/signature.js?v=4177f1f2af",
	"js/games/stage3d.js?v=4177f1f2af",
	"js/games/studio.js?v=4177f1f2af",
	"js/games/table.js?v=4177f1f2af",
	"js/games/tp.js?v=4177f1f2af",
	"js/hauteurs.js?v=4177f1f2af",
	"js/kit.js?v=4177f1f2af",
	"js/landmarks.js?v=4177f1f2af",
	"js/main.js?v=4177f1f2af",
	"js/monuments.js?v=4177f1f2af",
	"js/rame.js?v=4177f1f2af",
	"js/render.js?v=4177f1f2af",
	"js/station.js?v=4177f1f2af",
	"js/traffic.js?v=4177f1f2af",
	"js/vauban.js?v=4177f1f2af",
	"js/vauban_far.js?v=4177f1f2af",
	"js/wenovin.js?v=4177f1f2af",
	"vendor/three-0.165.0/build/three.module.min.js",
	"vendor/three-0.165.0/examples/jsm/controls/OrbitControls.js",
	"vendor/three-0.165.0/examples/jsm/environments/RoomEnvironment.js",
	"vendor/three-0.165.0/examples/jsm/geometries/RoundedBoxGeometry.js",
	"vendor/three-0.165.0/examples/jsm/libs/meshopt_decoder.module.js",
	"vendor/three-0.165.0/examples/jsm/loaders/GLTFLoader.js",
	"vendor/three-0.165.0/examples/jsm/math/SimplexNoise.js",
	"vendor/three-0.165.0/examples/jsm/postprocessing/EffectComposer.js",
	"vendor/three-0.165.0/examples/jsm/postprocessing/GTAOPass.js",
	"vendor/three-0.165.0/examples/jsm/postprocessing/MaskPass.js",
	"vendor/three-0.165.0/examples/jsm/postprocessing/OutputPass.js",
	"vendor/three-0.165.0/examples/jsm/postprocessing/Pass.js",
	"vendor/three-0.165.0/examples/jsm/postprocessing/RenderPass.js",
	"vendor/three-0.165.0/examples/jsm/postprocessing/ShaderPass.js",
	"vendor/three-0.165.0/examples/jsm/postprocessing/UnrealBloomPass.js",
	"vendor/three-0.165.0/examples/jsm/shaders/CopyShader.js",
	"vendor/three-0.165.0/examples/jsm/shaders/GTAOShader.js",
	"vendor/three-0.165.0/examples/jsm/shaders/LuminosityHighPassShader.js",
	"vendor/three-0.165.0/examples/jsm/shaders/OutputShader.js",
	"vendor/three-0.165.0/examples/jsm/shaders/PoissonDenoiseShader.js",
	"vendor/three-0.165.0/examples/jsm/utils/BufferGeometryUtils.js",
	"vendor/three-0.165.0/examples/jsm/utils/SkeletonUtils.js",
	"img/apercu.jpg",
	"img/carte.jpg",
	"img/embleme-ucl.svg",
	"img/fges%20logo.png",
	"img/icone.png",
	"img/logo-fges.png",
	"img/logo-fges.svg",
	"img/sol.png",
	"img/sol_eura.png"
];
const CACHE = "campus-" + VERSION, RUNTIME = "campus-runtime";
const FONTS = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;

self.addEventListener("install", e => {
	e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
	e.waitUntil(caches.keys()
		.then(keys => Promise.all(keys.filter(k => k.startsWith("campus-") && k !== CACHE && k !== RUNTIME).map(k => caches.delete(k))))
		.then(() => self.clients.claim()));
});

function timeout(ms){ return new Promise((_, no) => setTimeout(() => no(new Error("délai")), ms)); }

self.addEventListener("fetch", e => {
	const req = e.request;
	if(req.method !== "GET") return;
	const url = new URL(req.url);

	if(req.mode === "navigate"){
		e.respondWith(Promise.race([fetch(req), timeout(4000)])
			.then(res => { if(res.ok){ const copy = res.clone(); caches.open(RUNTIME).then(c => c.put(req, copy)); } return res; })
			.catch(async () => (await caches.match(req, { ignoreSearch:true })) || (await caches.match("index.html")) || Response.error()));
		return;
	}
	if(FONTS.test(req.url)){
		e.respondWith(caches.open(RUNTIME).then(async c => {
			const hit = await c.match(req);
			const net = fetch(req).then(res => { if(res.ok || res.type === "opaque") c.put(req, res.clone()); return res; }).catch(() => hit);
			return hit || net;
		}));
		return;
	}
	if(url.origin !== location.origin) return;
	e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
		if(res.ok && !url.pathname.startsWith("/api/")){ const copy = res.clone(); caches.open(RUNTIME).then(c => c.put(req, copy)); }
		return res;
	})));
});
