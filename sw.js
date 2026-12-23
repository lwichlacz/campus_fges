/* Service worker du campus 3D : la borne de la JPO (et tout visiteur déjà venu) continue de marcher sans réseau.
   - À l'installation, tout le site est mis en cache : pages, modules (avec leur numéro ?v=), three.js, images.
   - Pages : réseau d'abord (pour voir les mises à jour), cache si le réseau manque ou tarde plus de 4 secondes.
   - Modules, images, three.js : cache d'abord. Un nouveau numéro de version change leur adresse, donc rien de périmé.
   - Polices Google : servies du cache, rafraîchies en arrière-plan.
   - Le reste (formulaire, météo, mesure d'audience) passe toujours par le réseau.
   VERSION et FILES sont réécrits par tools/version.py : ne pas les modifier à la main. */
const VERSION = "ed4f4a85f4";
const FILES = [
	"./",
	"index.html",
	"liste.html",
	"credits.html",
	"formations.json",
	"js/atrium.js?v=ed4f4a85f4",
	"js/audio.js?v=ed4f4a85f4",
	"js/bu.js?v=ed4f4a85f4",
	"js/chapelle.js?v=ed4f4a85f4",
	"js/citadelle.js?v=ed4f4a85f4",
	"js/citadelle_osm.js?v=ed4f4a85f4",
	"js/city.js?v=ed4f4a85f4",
	"js/contenu-campus.js?v=ed4f4a85f4",
	"js/contenu.js?v=ed4f4a85f4",
	"js/data.js?v=ed4f4a85f4",
	"js/details.js?v=ed4f4a85f4",
	"js/eura.js?v=ed4f4a85f4",
	"js/eura_details.js?v=ed4f4a85f4",
	"js/eura_extra.js?v=ed4f4a85f4",
	"js/eura_far.js?v=ed4f4a85f4",
	"js/euramap.js?v=ed4f4a85f4",
	"js/games/affaires-data.js?v=ed4f4a85f4",
	"js/games/affaires.js?v=ed4f4a85f4",
	"js/games/audit.js?v=ed4f4a85f4",
	"js/games/biodata.js?v=ed4f4a85f4",
	"js/games/boutique.js?v=ed4f4a85f4",
	"js/games/bureau.js?v=ed4f4a85f4",
	"js/games/cargo.js?v=ed4f4a85f4",
	"js/games/clinique.js?v=ed4f4a85f4",
	"js/games/coldchain.js?v=ed4f4a85f4",
	"js/games/comite.js?v=ed4f4a85f4",
	"js/games/comptoir.js?v=ed4f4a85f4",
	"js/games/crise.js?v=ed4f4a85f4",
	"js/games/dossier.js?v=ed4f4a85f4",
	"js/games/gaming.js?v=ed4f4a85f4",
	"js/games/guichet-data.js?v=ed4f4a85f4",
	"js/games/guichet.js?v=ed4f4a85f4",
	"js/games/jardin.js?v=ed4f4a85f4",
	"js/games/jourj.js?v=ed4f4a85f4",
	"js/games/jpo.js?v=ed4f4a85f4",
	"js/games/marquelle.js?v=ed4f4a85f4",
	"js/games/moniac.js?v=ed4f4a85f4",
	"js/games/palier.js?v=ed4f4a85f4",
	"js/games/patrimoine.js?v=ed4f4a85f4",
	"js/games/rancon.js?v=ed4f4a85f4",
	"js/games/rendu.js?v=ed4f4a85f4",
	"js/games/robot.js?v=ed4f4a85f4",
	"js/games/ruee-data.js?v=ed4f4a85f4",
	"js/games/ruee.js?v=ed4f4a85f4",
	"js/games/signature.js?v=ed4f4a85f4",
	"js/games/stage3d.js?v=ed4f4a85f4",
	"js/games/studio.js?v=ed4f4a85f4",
	"js/games/table.js?v=ed4f4a85f4",
	"js/games/tp.js?v=ed4f4a85f4",
	"js/hauteurs.js?v=ed4f4a85f4",
	"js/icons.js?v=ed4f4a85f4",
	"js/kit.js?v=ed4f4a85f4",
	"js/landmarks.js?v=ed4f4a85f4",
	"js/main.js?v=ed4f4a85f4",
	"js/mobilier.js?v=ed4f4a85f4",
	"js/monuments.js?v=ed4f4a85f4",
	"js/ortho.js?v=ed4f4a85f4",
	"js/rame.js?v=ed4f4a85f4",
	"js/render.js?v=ed4f4a85f4",
	"js/station.js?v=ed4f4a85f4",
	"js/traffic.js?v=ed4f4a85f4",
	"js/vauban.js?v=ed4f4a85f4",
	"js/vauban_far.js?v=ed4f4a85f4",
	"js/wenovin.js?v=ed4f4a85f4",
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
	"img/jeu-affaires.jpg",
	"img/jeu-audit.jpg",
	"img/jeu-biodata.jpg",
	"img/jeu-boutique.jpg",
	"img/jeu-cargo.jpg",
	"img/jeu-clinique.jpg",
	"img/jeu-comite.jpg",
	"img/jeu-comptoir.jpg",
	"img/jeu-crise.jpg",
	"img/jeu-gaming.jpg",
	"img/jeu-guichet.jpg",
	"img/jeu-jardin.jpg",
	"img/jeu-jourj.jpg",
	"img/jeu-marquelle.jpg",
	"img/jeu-moniac.jpg",
	"img/jeu-patrimoine.jpg",
	"img/jeu-rancon.jpg",
	"img/jeu-robot.jpg",
	"img/jeu-ruee.jpg",
	"img/jeu-signature.jpg",
	"img/jeu-telephone.jpg",
	"img/jeu-tp.jpg",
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
