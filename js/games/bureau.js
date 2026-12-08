/* Ossature « bureau » des jeux de l'ISEA (déc. 2026), tirée de L'Enquête de l'auditeur (audit.js, qui garde sa copie).
   Rien de visible ici : chaque jeu construit sa pièce, ses objets et sa fiche. Ce module donne ce que CFA a rodé :
   - le rendu soigné (ton neutre, lumière d'ambiance, ombres douces) et la caméra posée par étape ;
   - les documents en papier, dessinés au canvas et redessinables, et le coup de tampon qui bave ;
   - la main : saisir, glisser et déposer avec des zones très larges (visée par l'angle du geste, cône d'environ 35°),
     tirer un trait de crayon ou un fil, toucher, et un geste libre (tracer, maintenir) pour ce que le jeu invente ;
   - la calculatrice de bureau, et les petites animations (envol, apparition, tremblement au tampon).
   createBureau(canvas, { views, bg, fog }) → l'objet W que l'on donne à mountTable (T.bind(W)). */
import * as THREE from "three";
import { studio } from "./studio.js?v=4177f1f2af";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { soigner, rendreJeu, ombreSelonQualite, geoBiseau, decalSurSurface } from "./rendu.js?v=4177f1f2af";

export { THREE };
export const PX = 96;              // pixels de texture par unité, pour des documents lisibles

export function createBureau(canvas, o = {}){
	const renderer = rendreJeu(canvas);          // stencil (24 bits de profondeur sur iPhone), ton neutre, densité selon la qualité
	const bg = o.bg || "#dfe3e6";
	const scene = new THREE.Scene(); scene.background = new THREE.Color(bg); scene.fog = new THREE.Fog(bg, ...(o.fog || [70, 140]));
	studio(renderer, scene, {});
	const camera = new THREE.PerspectiveCamera(38, 1, .3, 260);          // plan proche à 0,3 : la caméra ne vient jamais à moins de 2
	const controls = new OrbitControls(camera, canvas);
	controls.enableDamping = true; controls.enablePan = false; controls.minDistance = 5; controls.maxDistance = 46; controls.maxPolarAngle = 1.3;
	controls.enableRotate = false;          // sur un bureau, un geste qui rate un objet ne doit pas faire tourner la pièce
	soigner(renderer, scene, { env:o.env ?? .45 });
	scene.add(new THREE.HemisphereLight(o.sky || "#ffffff", o.ground || "#b7b2a8", o.hemi ?? .9));
	const sun = new THREE.DirectionalLight(o.sunColor || "#fff6e8", o.sun ?? 1.9); sun.position.set(...(o.sunPos || [-12, 22, 10])); sun.castShadow = true;
	ombreSelonQualite(sun, 2048); Object.assign(sun.shadow.camera, { left:-24, right:24, top:24, bottom:-24, near:1, far:80 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .03; sun.shadow.radius = 4;
	scene.add(sun);
	const maxAniso = renderer.capabilities.getMaxAnisotropy();

	const mats = {}, M = (c, op = {}) => mats[c + JSON.stringify(op)] || (mats[c + JSON.stringify(op)] = new THREE.MeshStandardMaterial({ color:c, roughness:.75, ...op }));
	const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
	const box = (w, h, d, c, x, y, z) => mesh(geoBiseau(w, h, d, .06),          // arêtes adoucies : elles accrochent la lumière
		 typeof c === "string" ? M(c) : c, x, y + h/2, z);
	const cyl = (rt, rb, h, c, x, y, z, seg = 24) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), typeof c === "string" ? M(c) : c, x, y + h/2, z);
	const tex = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
	const hidden = new THREE.MeshBasicMaterial({ visible:false });
	const hitBox = (w, h, d, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), hidden); m.position.set(x, y, z); return m; };

	/* --- étiquettes, plus grandes sur téléphone --- */
	let LS = 1;
	function drawLabel(sp, text, op){
		const c = sp.userData.c || (sp.userData.c = document.createElement("canvas")), x = c.getContext("2d");
		const f = `700 ${op.big ? 56 : 42}px Inter,Arial,sans-serif`; x.font = f;
		const w = Math.ceil(x.measureText(text).width) + 44, h = op.big ? 84 : 66;
		c.width = w; c.height = h; x.font = f;
		x.fillStyle = op.bg || "#0f3168"; x.beginPath(); x.roundRect(2, 2, w - 4, h - 4, 12); x.fill();
		x.fillStyle = op.fg || "#ffffff"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(text, w/2, h/2 + 3);
		if(sp.material.map) sp.material.map.dispose();
		const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; sp.material.map = t; sp.material.needsUpdate = true;
		const s = (op.size || .55)*LS; sp.scale.set(s*w/h, s, 1); sp.userData.base = sp.scale.clone().divideScalar(LS);
	}
	function label(text, op = {}){ const sp = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest:false, transparent:true })); sp.renderOrder = 10; drawLabel(sp, text, op); sp.userData.op = op; return sp; }
	const relabel = (sp, text, op) => drawLabel(sp, text, { ...sp.userData.op, ...op });

	/* --- petites animations --- */
	const anims = [];
	const anim = (dur, fn, done, delay = 0) => anims.push({ t0:performance.now() + delay, dur, fn, done });
	const ease = k => k < .5 ? 2*k*k : 1 - Math.pow(-2*k + 2, 2)/2;
	const popIn = (g, s = 1) => { g.visible = true; g.scale.setScalar(.001); anim(380, k => g.scale.setScalar(Math.max(.001, s*(1 + .2*Math.sin(k*Math.PI))*k))); };
	const popOut = (g, done) => { if(!g.visible){ done && done(); return; } const s = g.scale.x || 1; anim(260, k => g.scale.setScalar(Math.max(.001, s*(1 - k))), () => { g.visible = false; g.scale.setScalar(1); done && done(); }); };
	const wiggle = g => { const r0 = g.rotation.y; anim(480, k => g.rotation.y = r0 + Math.sin(k*Math.PI*6)*.08*(1 - k), () => g.rotation.y = r0); };
	function fly(g, to, op = {}){
		const from = g.position.clone(), d = from.distanceTo(to), h = op.h ?? Math.min(3, .6 + d*.15), dur = op.dur || (300 + d*28);
		const r0 = g.rotation.y, r1 = op.ry ?? r0, s0 = g.scale.x, s1 = op.s ?? s0;
		anim(dur, k => { const e = ease(k); g.position.lerpVectors(from, to, e); g.position.y += h*4*e*(1 - e); g.rotation.y = r0 + (r1 - r0)*e; g.scale.setScalar(s0 + (s1 - s0)*e); }, op.done);
	}
	let shakeT = 0, shakeA = 0;
	const shakeCam = (a = .22) => { shakeT = performance.now(); shakeA = a; };
	const ticks = new Set();
	const onFrame = f => { ticks.add(f); return () => ticks.delete(f); };

	/* --- les documents : du papier, une face dessinée au canvas, qu'on peut redessiner --- */
	function wrap(x, s, px, py, maxW, lh){ const words = String(s).split(" "); let line = ""; for(const w of words){ const t = line ? line + " " + w : w; if(x.measureText(t).width > maxW && line){ x.fillText(line, px, py); py += lh; line = w; } else line = t; } if(line) x.fillText(line, px, py); return py; }
	function doc(w, h, draw, op = {}){
		const px = op.px || PX, g = new THREE.Group();
		const c = document.createElement("canvas"); c.width = Math.round(w*px); c.height = Math.round(h*px);
		const x = c.getContext("2d"), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
		const paper = mesh(new THREE.BoxGeometry(w, op.thick || .05, h), M(op.paper || "#f1eee6"), 0, (op.thick || .05)/2, 0); g.add(paper);
		const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map:t, color:"#f4f4f4", transparent:!!op.film })); face.rotation.x = -Math.PI/2; face.position.y = (op.thick || .05) + .002; decalSurSurface(face); g.add(face);          // décalage de profondeur, pas d'écart en mm (scintillement de loin)
		if(op.film){ paper.visible = false; face.renderOrder = 4; }
		const D = { g, c, x, t, w, h, px, hit:paper, face, state:{}, redraw(){ x.save(); x.clearRect(0, 0, c.width, c.height); draw(x, c.width, c.height, D); x.restore(); (D.inks || []).forEach(p => p()); t.needsUpdate = true; } };
		paper.userData.doc = D; D.redraw();
		// un point du document (en pixels de sa texture) dans le monde
		D.at = (cx, cy, y = .1) => D.g.localToWorld(new THREE.Vector3((cx/c.width - .5)*w, y, (cy/c.height - .5)*h));
		// et l'inverse : un point du monde, en pixels de la texture
		D.px2 = p => { const l = D.g.worldToLocal(p.clone()); return [(l.x/w + .5)*c.width, (l.z/h + .5)*c.height]; };
		return D;
	}
	const T = (x, s, px, py, size, op = {}) => { x.font = `${op.i ? "italic " : ""}${op.w || 300} ${size}px ${op.f || "Inter,Arial,sans-serif"}`; x.fillStyle = op.c || "#22262e"; x.textAlign = op.a || "left"; x.textBaseline = "alphabetic"; x.fillText(s, px, py); return x.measureText(s).width; };
	// le coup de tampon : un cadre et un mot, l'encre qui bave un peu, des manques, quelques éclaboussures
	function ink(D, text, color, lx, lz, rot, op = {}){
		const x = D.x, s = D.px/PX*(op.s || 1), cx = (lx + D.w/2)*D.px, cy = (lz + D.h/2)*D.px;
		const paint = () => {
			x.save(); x.translate(cx, cy); x.rotate(rot);
			const fs = 46*s; x.font = `700 ${fs}px Inter,Arial,sans-serif`; x.textAlign = "center"; x.textBaseline = "middle";
			const bw = x.measureText(text).width + 44*s, bh = fs + 30*s;
			x.globalAlpha = .88; x.strokeStyle = x.fillStyle = color; x.lineWidth = 6*s;
			x.beginPath(); x.roundRect(-bw/2, -bh/2, bw, bh, 8*s); x.stroke(); x.fillText(text, 0, 3*s);
			x.globalAlpha = .5; x.fillStyle = "#fffdf8";
			let seed = text.length*97; const r = () => (seed = (seed*16807) % 2147483647)/2147483647;
			for(let i = 0; i < 70; i++) x.fillRect((r() - .5)*bw, (r() - .5)*bh, (1 + r()*2.5)*s, (1 + r()*2.5)*s);
			x.globalAlpha = .55; x.fillStyle = color;
			for(let i = 0; i < 9; i++){ const a = r()*Math.PI*2; x.beginPath(); x.arc(Math.cos(a)*(bw/2 + 6*s)*r()*1.1, Math.sin(a)*(bh/2 + 6*s), (1 + r()*2.6)*s, 0, 7); x.fill(); }
			x.restore(); D.t.needsUpdate = true;
			return [fs, bw, bh];
		};
		const [fs, bw, bh] = paint();
		(D.inks = D.inks || []).push(paint);      // le tampon survit aux redessins du document
		let n = 0;
		anim(520, k => {
			if(k*5 < n) return; n++;
			x.save(); x.translate(cx, cy); x.rotate(rot); x.globalAlpha = .07; x.strokeStyle = x.fillStyle = color; x.shadowColor = color; x.shadowBlur = (3 + n*2)*s;
			x.font = `700 ${fs}px Inter,Arial,sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.lineWidth = (6 + n)*s;
			x.beginPath(); x.roundRect(-bw/2, -bh/2, bw, bh, 8*s); x.stroke(); x.fillText(text, 0, 3*s); x.restore(); D.t.needsUpdate = true;
		});
	}
	const dyn = new THREE.Group(); scene.add(dyn);        // ce qu'une étape pose, effacé à la suivante

	/* --- fils et traits --- */
	const links = new THREE.Group(); scene.add(links);
	function stick(m, a, b){ const d = new THREE.Vector3().subVectors(b, a), L = Math.max(.001, d.length()); m.position.copy(a).addScaledVector(d, .5); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); }
	function link(a, b, col, r = .06){ const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 8), M(col, { roughness:.6 })); m.castShadow = true; stick(m, a, b); links.add(m); return m; }
	const live = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 1, 8), M("#4a4a52")); live.visible = false; scene.add(live);

	/* --- la calculatrice de bureau (celle de CFA) --- */
	const tapHits = [];
	let calc = null;
	function addCalc(px, pz, ry = 0){
		const g = new THREE.Group(); g.position.set(px, 0, pz); g.rotation.y = ry; scene.add(g);
		g.add(box(4.4, .5, 6.4, M("#2e333b", { roughness:.5 }), 0, 0, 0));
		let S = "", show = "0";
		const lc = document.createElement("canvas"); lc.width = 380; lc.height = 110;
		const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace;
		const lcd = mesh(new THREE.PlaneGeometry(3.8, 1.1), new THREE.MeshBasicMaterial({ map:lt }), 0, .52, -2.4); lcd.rotation.x = -Math.PI/2; g.add(lcd);
		const draw = () => { const x = lc.getContext("2d"); x.fillStyle = "#b9c7a5"; x.fillRect(0, 0, 380, 110); x.fillStyle = "#1d2a1a"; x.textAlign = "right"; x.font = `700 ${show.length > 11 ? 44 : 64}px Inter,Arial,sans-serif`; x.fillText(show, 362, 80); lt.needsUpdate = true; };
		draw();
		const KEYS = [["C", "←", "÷", "×"], ["7", "8", "9", "−"], ["4", "5", "6", "+"], ["1", "2", "3", "="], ["0", "00", ",", "OK"]];
		KEYS.forEach((row, r) => row.forEach((k, cc) => {
			const op = "÷×−+=←".includes(k), col = k === "OK" ? "#3d7a55" : k === "C" ? "#c4532f" : op ? "#5d6b7a" : "#e7e9ec";
			const key = new THREE.Group(); key.position.set(-1.5 + cc, .5, -1.1 + r*.98); g.add(key);
			key.add(mesh(new THREE.BoxGeometry(.8, .26, .78), M(col, { roughness:.5 }), 0, .13, 0));
			const face = new THREE.Mesh(new THREE.PlaneGeometry(.74, .72), new THREE.MeshBasicMaterial({ map:tex(64, 64, (x, w, h) => { x.fillStyle = col; x.fillRect(0, 0, w, h); x.fillStyle = col === "#e7e9ec" ? "#22262e" : "#fff"; x.font = `700 ${k.length > 1 ? 24 : 34}px Inter,Arial,sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(k, w/2, h/2 + 2); }) }));
			face.rotation.x = -Math.PI/2; face.position.y = .265; key.add(face);
			const hit = hitBox(.98, .6, .96, 0, .2, 0); hit.userData.tap = "key:" + k; hit.userData.key = key; key.add(hit); tapHits.push(hit);
		}));
		const pretty = s => s.replace(/\*/g, "×").replace(/\//g, "÷").replace(/-/g, "−").replace(/\./g, ",");
		const evalS = s => { s = s.replace(/[+\-*/]+$/, ""); if(!/^[0-9.+\-*/]+$/.test(s)) return null; try { const v = Function('"use strict";return (' + s + ")")(); return isFinite(v) ? Math.round(v*1000)/1000 : null; } catch(e){ return null; } };
		calc = {
			g, onCalc:null,
			key(k){
				const map = { "÷":"/", "×":"*", "−":"-", "+":"+" };
				if(k === "C"){ S = ""; show = "0"; }
				else if(k === "←"){ S = S.slice(0, -1); show = S ? pretty(S) : "0"; }
				else if(map[k]){ if(!S) S = k === "−" ? "" : "0"; S = S.replace(/[+*/]$/, "").replace(/(.)-$/, "$1") + map[k]; show = pretty(S); }
				else if(k === "=" || k === "OK"){
					const v = evalS(S || "0");
					if(v === null){ S = ""; show = "Erreur"; }
					else { S = String(v); show = v.toLocaleString("fr-FR", { maximumFractionDigits:3 }); if(k === "OK" && calc.onCalc) calc.onCalc(v); }
				}
				else { const d = k === "," ? "." : k; if(d === "." && /\.[0-9]*$/.test(S)) return draw(); S += d; show = pretty(S); }
				draw();
			},
			reset(){ S = ""; show = "0"; draw(); calc.onCalc = null; }
		};
		return calc;
	}

	/* ================= la main : saisir, glisser, déposer — ou toucher, ou un geste libre ================= */
	const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane();
	let drags = [], zones = [], onDrop = null, onTap = null, onPick = null, free = null, enabled = true, grab = null, tapHit = null, selected = null, hover = null, freeOn = false;
	const ring = mesh(new THREE.TorusGeometry(1.6, .08, 8, 40), new THREE.MeshBasicMaterial({ color:o.ring || "#cb971a" })); ring.rotation.x = Math.PI/2; ring.visible = false; ring.castShadow = false; scene.add(ring);
	function setRay(e){ const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left)/r.width*2 - 1, -(e.clientY - r.top)/r.height*2 + 1); ray.setFromCamera(ndc, camera); }
	function planePoint(e, d){
		setRay(e);
		if(d && d.plane) plane.copy(d.plane); else plane.set(new THREE.Vector3(0, 1, 0), -((d && d.lift) ?? .12));
		return ray.ray.intersectPlane(plane, new THREE.Vector3());
	}
	const scr = v => { const r = canvas.getBoundingClientRect(), p = v.clone().project(camera); return [(p.x + 1)/2*r.width + r.left, (1 - p.y)/2*r.height + r.top]; };
	// zones de dépôt très larges : lâché tout près d'une zone, c'est elle ; sinon celle que vise le geste (cône d'environ 35°) ;
	// sinon la plus proche dans un grand rayon
	function pickZone(d, x0, y0, x1, y1){
		const r = canvas.getBoundingClientRect(), m = Math.min(r.width, r.height), Rc = m*.05 + 20, R = m*.3 + 40;
		const zs = zones.filter(z => z.id !== d?.self && !(z.accept && !z.accept(d))).map(z => { const [zx, zy] = scr(z.pos()); return { z, zx, zy, dd:Math.hypot(x1 - zx, y1 - zy) }; }).sort((a, b) => a.dd - b.dd);
		if(!zs.length) return null;
		if(zs[0].dd < Rc) return zs[0].z;
		const gx = x1 - x0, gy = y1 - y0, gl = Math.hypot(gx, gy);
		if(gl >= 36 && !(d && d.near)){
			let best = null, ba = .62;
			for(const q of zs){ const vx = q.zx - x0, vy = q.zy - y0, vl = Math.hypot(vx, vy); if(vl < 1) continue;
				const a = Math.acos(Math.max(-1, Math.min(1, (vx*gx + vy*gy)/(vl*gl)))); if(a < ba){ ba = a; best = q.z; } }
			if(best) return best;
		}
		return zs[0].dd < (d && d.near ? Rc*2.2 : R) ? zs[0].z : null;
	}
	function setHover(z){ if(hover === z) return; if(hover){ hover.hl ? hover.hl(false) : hover.obj && hover.obj.scale.setScalar(1); } hover = z; if(z){ z.hl ? z.hl(true) : z.obj && z.obj.scale.setScalar(1.05); } }
	function select(d){ selected = d; ring.visible = !!(d && d.g && !d.plane && !d.noRing); if(onPick) onPick(d ? d.id : null); }
	const visible = obj => { for(let n = obj; n; n = n.parent) if(!n.visible) return false; return true; };
	canvas.addEventListener("pointerdown", e => {
		if(!enabled || e.button > 0) return;
		setRay(e);
		const live_ = drags.filter(d => visible(d.hit));
		const dh = ray.intersectObjects(live_.map(d => d.hit), true)[0];
		if(dh){
			const d = live_.find(x => { for(let n = dh.object; n; n = n.parent) if(n === x.hit) return true; return false; });
			grab = { d, x0:e.clientX, y0:e.clientY, moved:false }; controls.enabled = false; canvas.setPointerCapture(e.pointerId);
			if(d.press) d.press(e);
			return;
		}
		const th = ray.intersectObjects(tapHits.filter(visible), false)[0];
		tapHit = { id:th ? th.object.userData.tap : null, x0:e.clientX, y0:e.clientY, obj:th && th.object };
		if(free && !th){ const p = planePoint(e, free); if(p && free.down && free.down(p, e) !== false){ freeOn = true; tapHit = null; controls.enabled = false; canvas.setPointerCapture(e.pointerId); } }
	});
	canvas.addEventListener("pointermove", e => {
		if(freeOn && free){ const p = planePoint(e, free); if(p && free.move) free.move(p, e); return; }
		if(!grab) return;
		const d = grab.d;
		if(!grab.moved && Math.hypot(e.clientX - grab.x0, e.clientY - grab.y0) < 9) return;
		if(!grab.moved){ grab.moved = true; select(null); if(d.line){ live.material = M(d.line.col || "#4a4a52"); live.visible = true; } else if(d.g && !d.move) anim(120, k => d.g.position.y = d.home.y + (d.lift - d.home.y)*k); }
		const p = planePoint(e, d); if(!p) return;
		if(d.move) d.move(p, e);
		else if(d.line) stick(live, d.line.from(), p);
		else if(d.g) d.g.position.set(p.x, d.lift, p.z);
		if(!d.drop) setHover(pickZone(d, grab.x0, grab.y0, e.clientX, e.clientY));
	});
	function release(e){
		if(freeOn){ freeOn = false; controls.enabled = true; const p = free && planePoint(e, free); free && free.up && free.up(p, e); return; }
		if(grab){
			const { d, moved, x0, y0 } = grab; grab = null; controls.enabled = true; live.visible = false; setHover(null);
			if(d.release) d.release(e, moved);
			if(!moved){ if(d.tap && onTap) return onTap(d.id); if(d.drop || d.noSelect) return; select(selected === d ? null : d); return; }
			if(d.drop) return d.drop(planePoint(e, d), e);
			const z = pickZone(d, x0, y0, e.clientX, e.clientY);
			if(z && onDrop) return onDrop(d, z.id);
			goHome(d); return;
		}
		if(!tapHit) return;
		const t = tapHit; tapHit = null;
		if(Math.hypot(e.clientX - t.x0, e.clientY - t.y0) > 10) return;
		if(t.id){
			if(t.id.startsWith("key:") && calc){ const key = t.obj.userData.key; anim(140, k => key.position.y = .5 - Math.sin(k*Math.PI)*.12); calc.key(t.id.slice(4)); if(o.onKey) o.onKey(); }
			if(onTap) onTap(t.id, t.obj); return;
		}
		if(selected){ const z = pickZone(selected, e.clientX, e.clientY, e.clientX, e.clientY); const d = selected; select(null); if(z && onDrop) return onDrop(d, z.id); }
		if(onTap) onTap(null);
	}
	canvas.addEventListener("pointerup", release);
	canvas.addEventListener("pointercancel", release);
	function goHome(d){ if(d.g && d.home) fly(d.g, d.home, { h:.6, dur:320 }); }

	/* --- caméra : une vue posée par étape --- */
	const VIEWS = o.views || {};
	let cam = null;
	function look(k, v = VIEWS[k], dur = 1.1){
		const p1 = new THREE.Vector3(v[0], v[1], v[2]), t1 = new THREE.Vector3(v[3], v[4], v[5]);
		if(camera.aspect < 1) p1.sub(t1).multiplyScalar(1 + (1 - camera.aspect)*.55).add(t1);
		cam = { k:0, dur, p0:camera.position.clone(), t0:controls.target.clone(), p1, t1 };
	}
	// cadrer un document posé sur la table (vu de dessus) ou au mur (vu de face)
	function zoomOn(c, w, h, wall){
		const half = Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
		const dist = Math.max(h/2*1.15/half, w/2*1.15/(half*camera.aspect)) + .3;
		look(null, wall ? [c.x, c.y, c.z + dist, c.x, c.y, c.z] : [c.x, c.y + dist*.94, c.z + dist*.34, c.x, c.y, c.z]);
	}

	/* --- boucle --- */
	let raf = 0, last = performance.now();
	const off = new THREE.Vector3();
	function loop(now){
		raf = requestAnimationFrame(loop);
		const dt = Math.min(.05, (now - last)/1000); last = now;
		for(let i = anims.length - 1; i >= 0; i--){
			const a = anims[i], k = Math.min(1, (now - a.t0)/a.dur); if(k < 0) continue;
			a.fn(k); if(k >= 1){ anims.splice(i, 1); a.done && a.done(); }
		}
		for(const f of ticks) f(now, dt);
		if(selected && selected.g){ ring.position.set(selected.g.position.x, .1, selected.g.position.z); ring.scale.setScalar(1 + .08*Math.sin(now/170)); }
		if(cam){ cam.k = Math.min(1, cam.k + dt/cam.dur); const e = ease(cam.k); camera.position.lerpVectors(cam.p0, cam.p1, e); controls.target.lerpVectors(cam.t0, cam.t1, e); if(cam.k >= 1) cam = null; }
		controls.update();
		const sk = (now - shakeT)/280;
		if(sk < 1){ const a = shakeA*(1 - sk); off.set((Math.random() - .5)*a, (Math.random() - .5)*a*.6, (Math.random() - .5)*a); camera.position.add(off); }
		renderer.render(scene, camera);
		if(sk < 1) camera.position.sub(off);
	}
	let VD = 0, VW = 1, VH = 1;
	function reserve(px){
		VD = px;
		const a = VW/(VH + VD);
		camera.fov = Math.max(34, Math.min(66, THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(28))/a))));
		camera.setViewOffset(VW, VH + VD, 0, VD, VW, VH); camera.updateProjectionMatrix();
	}
	function resize(w, h){
		VW = w; VH = h;
		const ls = w < 600 ? 1.3 : 1;
		if(ls !== LS){ LS = ls; scene.traverse(q => { if(q.isSprite && q.userData.base) q.scale.copy(q.userData.base).multiplyScalar(LS); }); }
		renderer.setSize(w, h, false); canvas.style.width = w + "px"; canvas.style.height = h + "px"; camera.aspect = w/h;
		reserve(VD);
	}
	camera.position.set(0, 18, 22); controls.target.set(0, 2, -3);
	const GROUPS = {};
	function group(k){ const g = new THREE.Group(); g.visible = false; scene.add(g); GROUPS[k] = g; return g; }
	// montrer seulement ces groupes ; on retient l'état voulu, pour qu'une sortie en cours n'efface pas une entrée qui la suit
	function only(list){
		for(const [k, g] of Object.entries(GROUPS)){
			const on = list.includes(k); if(on === !!g.userData.on) continue; g.userData.on = on;
			if(on) popIn(g);
			else { const s = g.scale.x || 1; anim(260, q => { if(!g.userData.on) g.scale.setScalar(Math.max(.001, s*(1 - q))); }, () => { if(!g.userData.on){ g.visible = false; g.scale.setScalar(1); } }); }
		}
	}
	function reset(){
		drags = []; zones = []; onDrop = onTap = onPick = null; free = null; freeOn = false; select(null); setHover(null); grab = null; live.visible = false;
		for(const q of [...dyn.children]) dyn.remove(q);
		links.clear(); if(calc) calc.reset();
	}
	raf = requestAnimationFrame(loop);
	return {
		THREE, renderer, scene, camera, controls, M, mesh, box, cyl, tex, hitBox, hidden, label, relabel, anim, ease, fly, popIn, popOut, wiggle, shakeCam, onFrame,
		doc, ink, T, wrap, dyn, link, stick, links, addCalc, tapHits, group, only, reset, look, zoomOn, resize, reserve, scr, goHome, select,
		get calc(){ return calc; },
		setDrags(l){ drags = l; }, setZones(l){ zones = l; }, setFree(f){ free = f; freeOn = false; },
		set onDrop(f){ onDrop = f; }, set onTap(f){ onTap = f; }, set onPick(f){ onPick = f; },
		set enabled(v){ enabled = v; if(!v){ grab = null; select(null); controls.enabled = true; } },
		dispose(){ cancelAnimationFrame(raf); ticks.clear(); controls.dispose(); renderer.dispose(); renderer.forceContextLoss(); scene.traverse(q => { if(q.geometry) q.geometry.dispose(); if(q.material && q.material.map) q.material.map.dispose(); }); }
	};
}
