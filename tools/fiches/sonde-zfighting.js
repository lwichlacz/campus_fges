/* Sonde anti-scintillement des mini-jeux (audit qualité 3D, déc. 2026).
   Dans la console d'un jeu ouvert (?jeu=<formation>&debug) :
     const S = await import("/tools/fiches/sonde-zfighting.js"); await S.armer();   // avant l'ouverture, ou bien :
     S.mesurer()                                                              // après au moins une image
   Elle intercepte le rendu pour retrouver la scène et la caméra, puis cherche les paires de surfaces
   parallèles qui se recouvrent à moins de la précision du tampon de profondeur, à la distance où la caméra les voit :
   - « partout » : l'écart est sous 4 pas de profondeur en 24 bits (clignote sur tous les écrans) ;
   - « iPhone » : sous 1 pas en 16 bits (clignote sur Safari quand le rendu n'a pas demandé de stencil).
   Rien n'est modifié dans le jeu. */
let last = null;
export async function armer(){
	const THREE = await import("three");
	// WebGLRenderer pose render() sur l'instance (pas sur le prototype) : on passe par le crochet que le rendu
	// appelle sur toute scène, Scene.onBeforeRender, hérité tant que le jeu ne le redéfinit pas
	const P = THREE.Scene.prototype;
	if(P.__sonde) return;
	P.onBeforeRender = function(renderer, scene, camera){ if(camera && camera.isPerspectiveCamera && scene.children.length > 3) last = { scene, camera, renderer }; };
	P.__sonde = true;
}
export async function mesurer(o = {}){
	if(!last) return "aucun rendu capté : armer() puis laisser passer une image";
	const THREE = await import("three");
	const { scene, camera, renderer } = last;
	const gl = renderer.getContext(), bits = gl.getParameter(gl.DEPTH_BITS), stencil = !!renderer.getContextAttributes().stencil;
	const near = camera.near, cam = camera.position;
	const items = [];
	scene.updateMatrixWorld(true);
	scene.traverse(n => {
		if(!n.isMesh || n.isInstancedMesh || !n.geometry) return;
		for(let p = n; p; p = p.parent) if(!p.visible) return;
		const m = Array.isArray(n.material) ? n.material[0] : n.material;
		if(!m || !m.visible || m.opacity === 0 || m.colorWrite === false || m.depthTest === false) return;
		const b = new THREE.Box3().setFromObject(n);
		if(b.isEmpty()) return;
		const s = b.getSize(new THREE.Vector3());
		items.push({ n, b, s, off:m.polygonOffset, map:!!m.map,name:n.name || n.geometry.type.replace("Geometry", ""), col:m.color ? "#" + m.color.getHexString() : "" });
	});
	const res = [];
	// deux boîtes se recouvrent sur deux axes, et l'une a une face à quelques millimètres d'une face de l'autre sur le troisième
	for(let i = 0; i < items.length; i++) for(let j = i + 1; j < items.length; j++){
		const A = items[i], B = items[j];
		if(A.off || B.off) continue;
		if(A.col === B.col && !A.map && !B.map) continue;          // même matière unie : le scintillement ne se voit pas
		for(const ax of ["x", "y", "z"]){
			const o1 = ax === "x" ? "y" : "x", o2 = ax === "z" ? "y" : "z";
			const ov = k => Math.min(A.b.max[k], B.b.max[k]) - Math.max(A.b.min[k], B.b.min[k]);
			const a1 = ov(o1), a2 = ov(o2);
			if(a1 <= 1e-4 || a2 <= 1e-4) continue;
			// on ne garde que les recouvrements d'une certaine surface (pas un simple contact d'arête)
			const area = a1*a2, minArea = Math.min(A.s[o1]*A.s[o2], B.s[o1]*B.s[o2]);
			if(minArea <= 0 || area < minArea*.15) continue;
			const faces = [[A.b.max[ax], B.b.max[ax]], [A.b.min[ax], B.b.min[ax]]];
			// une face d'un objet épais posée exactement contre une face de l'autre n'est un problème que si l'un des deux est mince
			const thinA = A.s[ax] < Math.max(A.s[o1], A.s[o2])*.03, thinB = B.s[ax] < Math.max(B.s[o1], B.s[o2])*.03;
			if(!thinA && !thinB) continue;
			// mince contre épais : seul compte l'objet mince collé sur la face « haute » de l'épais (décal sur un dessus de
			// table, affiche sur la face avant d'un mur). Un objet posé SUR un plan (pied de meuble sur le sol) cache le plan
			// à cet endroit, et sa face d'appui est tournée vers le bas : pas de scintillement visible.
			let gap = Infinity;
			if(thinA && thinB) for(const [u, v] of faces) gap = Math.min(gap, Math.abs(u - v));
			else { const T = thinA ? A : B, K = thinA ? B : A; const tc = (T.b.min[ax] + T.b.max[ax])/2; gap = Math.abs(tc - K.b.max[ax]); if(tc < K.b.max[ax] - 1e-6 && tc > K.b.min[ax] + 1e-6) gap = Infinity; }
			const c = new THREE.Vector3(); A.b.getCenter(c);
			const d = Math.max(near, c.distanceTo(cam));
			const step = bitsN => d*d/(near*Math.pow(2, bitsN));   // pas de profondeur à cette distance (far ≫ near)
			const all = gap < step(24)*4, ios = !stencil && gap < step(16);          // avec stencil, Safari donne 24 bits : plus de risque propre à l'iPhone
			if(all || ios) res.push({ grave:all ? "partout" : "iPhone", a:`${A.name} ${A.col}`, b:`${B.name} ${B.col}`, axe:ax, ecart_mm:+(gap*1000).toFixed(2), dist:+d.toFixed(1), pos:c.toArray().map(v => +v.toFixed(2)).join(", ") });
			break;
		}
	}
	res.sort((p, q) => (p.grave === q.grave ? p.ecart_mm - q.ecart_mm : p.grave === "partout" ? -1 : 1));
	return { profondeur:bits + " bits", stencil, near, far:camera.far, objets:items.length, partout:res.filter(r => r.grave === "partout").length, iPhone:res.filter(r => r.grave === "iPhone").length, exemples:res.slice(0, o.n || 12) };
}
