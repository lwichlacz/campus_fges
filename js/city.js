/* Le quartier Vauban reconstruit d'après OpenStreetMap : façades lilloises,
   toitures, rues, trottoirs, parcs, la Deûle. Tout est fusionné en quelques
   maillages pour rester léger, sauf les bâtiments « à visiter » (POI) qui
   restent séparés pour être cliquables. */
import * as THREE from "three";
import { std, mulberry32 } from "./kit.js?v=ed4f4a85f4";
import { TIME } from "./render.js?v=ed4f4a85f4";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { HAUTEURS } from "./hauteurs.js?v=ed4f4a85f4";

const FH = 2.3, BAY = 1.4;
let FHc = FH;          // hauteur d'un étage pour la carte en cours (MAP.fh : à l'échelle de l'Hôtel Académique)
const HOUSE_WALLS = ["#a8553f","#9b4d3b","#b4654f","#8f4838","#ab5d45","#efe6d6","#e6d9c1","#d9cbb5","#f3eee6","#cdbfa8","#e9d3b4","#c9c2b8"];
const CAMPUS_WALLS = ["#a9533c","#ebe6dc","#c9b8a0"];
// ardoises (0, 1, 3, 7), tuiles flamandes (2, 4, 5), zinc (6) ; la teinte vue sur la photo aérienne (rec[8]) prime
const ROOFS = ["#4f5767","#5d6170","#8d4a3a","#4a505d","#a9583c","#b86a4b","#7f8791","#3b3d42"];
const ROOF_OF = { 1:[2,4,5], 2:[0,3,1], 3:[6] };          // matériau réel du toit (BD TOPO) -> teintes

/* ---------- textures de façade ---------- */
function facade(wall, style){
	/* Fenêtres dessinées sans traits de moins d'un pixel (pas de croisillons fins ni de joints de brique) :
	   ce sont ces lignes trop fines qui « fourmillaient » dès que la caméra bougeait. */
	const c = document.createElement("canvas"); c.width = c.height = 128;
	const x = c.getContext("2d");
	x.fillStyle = wall; x.fillRect(0,0,128,128);
	const glass = (x0, y0, w, h) => {
		const g = x.createLinearGradient(0, y0, 0, y0 + h);
		g.addColorStop(0, "#56677d"); g.addColorStop(1, "#3a4a5f");
		x.fillStyle = g; x.fillRect(x0, y0, w, h);
	};
	x.filter = "blur(1px)";
	if(style === "house"){
		x.fillStyle = "#e4d9c6"; x.fillRect(36,14,56,84);          // encadrement épais
		glass(44, 22, 40, 68);
		x.fillStyle = "rgba(228,217,198,.35)"; x.fillRect(61,22,6,68);   // croisillon discret
		x.fillStyle = "#e9e0cf"; x.fillRect(32,96,64,8);           // appui
	} else if(style === "campus"){
		x.fillStyle = "#ddd6c9"; x.fillRect(6,22,116,76);
		glass(14, 30, 100, 60);
		x.fillStyle = "rgba(221,214,201,.35)"; x.fillRect(60,30,8,60);
	} else if(style === "modern"){
		// immeuble des années 1950-1980 : bandeaux de fenêtres en longueur, allège pleine
		glass(6, 34, 116, 50);
		x.fillStyle = "rgba(255,255,255,.18)"; x.fillRect(0, 92, 128, 10);      // nez de dalle
		x.fillStyle = wall; x.fillRect(60, 34, 8, 50);
	} else if(style === "recent"){
		// bâtiment récent : grandes baies toute hauteur, cadre sombre
		x.fillStyle = "#3b3f46"; x.fillRect(14, 8, 100, 108);
		glass(20, 14, 88, 96);
		x.fillStyle = "rgba(59,63,70,.6)"; x.fillRect(62, 14, 4, 96);
	} else if(style === "sport"){
		glass(0, 12, 128, 30);
		x.fillStyle = "#8a2b4e"; x.fillRect(0,48,128,10);
	} else if(style === "office"){
		// mur-rideau : grands vitrages pleine hauteur, montants fins réguliers (bureaux d'Euratechnologies)
		const dark = wall === "#2f3b4a" || wall === "#3b4656";
		const g = x.createLinearGradient(0, 0, 128, 128);
		g.addColorStop(0, dark ? "#7891ab" : "#a9bfcc"); g.addColorStop(1, dark ? "#4a5d74" : "#7a93a4");
		x.fillStyle = g; x.fillRect(6, 8, 116, 104);
		x.fillStyle = wall; x.fillRect(0, 112, 128, 16); x.fillRect(60, 0, 8, 128);
	} else if(style === "glass"){
		x.fillStyle = "#cfe3e6"; x.fillRect(0,0,128,128);
		x.fillStyle = "#f2efe8"; x.fillRect(0,0,128,10); x.fillRect(0,0,10,128); x.fillRect(64,0,8,128); x.fillRect(0,62,128,8);
	}
	x.filter = "none";
	const t = new THREE.CanvasTexture(c);
	t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 4;
	t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
	return t;
}
function litMap(style, seed){
	const r = mulberry32(seed);
	const c = document.createElement("canvas"); c.width = 128; c.height = 64;
	const x = c.getContext("2d");
	x.fillStyle = "#000"; x.fillRect(0,0,128,64);
	// la forme de toutes les fenêtres ; laquelle s'allume, et dans quelle teinte, se décide dans le shader (softenFar)
	for(let i=0;i<8;i++) for(let j=0;j<4;j++){
		x.fillStyle = "#ffffff";
		if(style === "house") x.fillRect(i*16 + 5.5, j*16 + 2.8, 5, 8.5);
		else x.fillRect(i*16 + 1.5, j*16 + 3.5, 13, 8);
	}
	const t = new THREE.CanvasTexture(c);
	t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1/8, 1/4); t.colorSpace = THREE.SRGBColorSpace;
	return t;
}

/* De loin, une fenêtre ne fait que 2 ou 3 pixels : on lit la texture un peu plus floue
   (biais de mipmap) pour qu'elle ne « fourmille » pas quand la caméra bouge.
   Le flou est progressif : nul de près (façades nettes), maximal au loin. */
const MIP_BIAS = 1.4, BIAS_NEAR = 30, BIAS_FAR = 120;          // flou de loin plus marqué : les grilles de fenêtres ne scintillent plus
export function softenFar(mat, nightU){
	mat.onBeforeCompile = sh => {
		if(nightU){ sh.uniforms.uNight = nightU; sh.uniforms.uTime = TIME; sh.fragmentShader = "uniform float uNight; uniform float uTime;\n" + sh.fragmentShader; }
		sh.fragmentShader = sh.fragmentShader
			.replace("#include <map_fragment>", `float farBias = ${MIP_BIAS.toFixed(2)} * smoothstep( ${BIAS_NEAR.toFixed(1)}, ${BIAS_FAR.toFixed(1)}, length( vViewPosition ) );
#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv, farBias );
	diffuseColor *= sampledDiffuseColor;
#endif`)
			.replace("#include <emissivemap_fragment>", `#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv${nightU ? "" : ", farBias"} );          // la nuit, chaque fenêtre garde sa forme : pas de flou en plus
	totalEmissiveRadiance *= emissiveColor.rgb;
	${nightU ? `#if defined( USE_MAP ) && defined( USE_COLOR )
	{ // chaque fenêtre de chaque bâtiment (la teinte du bâtiment sert de graine) : allumée ou non, et sa couleur
	  vec2 cell = floor( vMapUv + 0.001 );
	  // teinte arrondie : interpolée, elle varie d'un rien d'un pixel à l'autre, et le tirage ci-dessous en faisait de la « neige »
	  float bh = dot( floor( vColor*255.0 + 0.5 )/255.0, vec3( 91.7, 37.3, 13.1 ) );
	  float h1 = fract( sin( dot( cell, vec2( 12.9898, 78.233 ) ) + bh )*43758.5453 );
	  float h2 = fract( h1*7.31 + 0.17 ), h3 = fract( h1*13.7 + 0.53 );
	  float on = step( h1*0.92 + 0.04, uNight*0.36 );          // une fenêtre sur trois
	  // une fenêtre sur dix change d'état de temps en temps (quelqu'un rentre, quelqu'un se couche)
	  if( h2 < 0.1 ){ float per = 25.0 + h3*55.0; on = step( 0.65, fract( sin( floor( ( uTime + h1*300.0 )/per ) + h1*91.0 )*43758.5453 ) )*step( 0.05, uNight ); }
	  vec3 col = h3 < 0.55 ? vec3( 1.0, 0.7, 0.36 ) : ( h3 < 0.8 ? vec3( 1.0, 0.85, 0.6 ) : ( h3 < 0.95 ? vec3( 1.0, 0.92, 0.8 )
	           : vec3( 0.42, 0.58, 1.0 )*( 0.7 + 0.3*sin( uTime*9.0 + h1*40.0 )*sin( uTime*3.7 + h1*5.0 ) ) ) );          // écran de télévision
	  // au loin, une fenêtre ne fait plus que quelques pixels : le tirage se fond en une lueur chaude, égale à la moyenne
	  vec2 fw = fwidth( vMapUv );
	  float blur = smoothstep( 0.16, 0.42, max( fw.x, fw.y ) );
	  totalEmissiveRadiance *= mix( col*on*( 0.6 + 0.4*h2 ), vec3( 1.0, 0.72, 0.42 )*0.3*uNight, blur ); }
	#endif` : ""}
#endif`);
	};
	mat.customProgramCacheKey = () => nightU ? "softenFar|night3" : "softenFar";
}

/* ---------- relief des façades (shader, aucune géométrie en plus) ----------
   Les fenêtres dessinées sur la texture deviennent des baies creusées : on voit le tableau (l'épaisseur du mur)
   du côté opposé à la caméra et l'appui d'en haut, le linteau et le jambage portent leur ombre sur la vitre
   selon la position du soleil. La vitre reflète le ciel (rugosité basse), certaines ont un rideau.
   Corniche claire en haut des murs (ombre portée dessous), soubassement sombre au pied,
   et vitrines au rez-de-chaussée d'une partie des immeubles de ville (enseigne colorée, éclairées la nuit). */
export const FACADE = { uSunW:{ value:new THREE.Vector3(-.6, .6, .4) }, uFH:{ value:FH } };
const GLASS_RECT = {          // vitre dans une cellule (une travée × un étage), v vers le haut ; couleur du tableau
	house:[.344, .656, .297, .828, "#d9ccb6", 1],
	campus:[.109, .891, .297, .766, "#d4ccbe", 0],
	modern:[.047, .953, .344, .734, null, 0],
	recent:[.156, .844, .141, .891, "#3b3f46", 0],
	office:[.047, .953, .125, .9375, null, 0]          // mur-rideau (Euratechnologies) : lames ou bandeaux selon le bâtiment, voir plus bas
};
const v3 = c => { const k = new THREE.Color(c); return `vec3( ${k.r.toFixed(3)}, ${k.g.toFixed(3)}, ${k.b.toFixed(3)} )`; };
function facadeDetail(mat, style, wall, nightU){
	const G = GLASS_RECT[style]; if(!G) return;
	const [gx0, gx1, gy0, gy1, rev, shops] = G;
	const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey;
	mat.onBeforeCompile = (sh, r) => {
		prev.call(mat, sh, r);
		Object.assign(sh.uniforms, FACADE);
		if(nightU) sh.uniforms.uFNight = nightU;
		sh.vertexShader = sh.vertexShader
			.replace("#include <common>", "#include <common>\nattribute float aTop; varying float vFTop; varying float vFY;")
			.replace("#include <project_vertex>", `#include <project_vertex>
	vFTop = aTop; vFY = ( modelMatrix*vec4( transformed, 1.0 ) ).y;`);
		sh.fragmentShader = sh.fragmentShader
			.replace("#include <common>", `#include <common>
uniform vec3 uSunW; uniform float uFH; ${nightU ? "uniform float uFNight;" : ""} varying float vFTop; varying float vFY;
float fHash( vec2 p ){ return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) )*43758.5453 ); }`)
			.replace("#include <color_fragment>", `#include <color_fragment>
	float fGlass = 0.0, fShop = 0.0;
	#ifdef USE_MAP
	{
		vec3 N = normalize( vNormal ), U = normalize( ( viewMatrix*vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
		vec3 T = normalize( cross( N, U ) ), V = normalize( vViewPosition ), L = normalize( ( viewMatrix*vec4( uSunW, 0.0 ) ).xyz );
		float flat_ = 1.0 - abs( dot( N, U ) );                      // murs seulement (pas les dessous ni les dessus)
		vec2 cell = fract( vMapUv ), cid = floor( vMapUv + 0.001 );
		float bh = fract( dot( floor( vColor*255.0 + 0.5 )/255.0, vec3( 91.7, 37.3, 13.1 ) ) );          // arrondie : même tirage sur tout le bâtiment
		float sc = uFH/2.3, top = vFTop;
		// vitrines : rez-de-chaussée des immeubles de ville d'au moins trois niveaux, un sur trois
		${shops ? `if( top > uFH*2.6 && cid.y < 0.5 && bh < 0.36 && flat_ > 0.5 ){
			fShop = 1.0;
			float sx = step( 0.05, cell.x )*step( cell.x, 0.95 );
			float glassS = sx*step( 0.12, cell.y )*step( cell.y, 0.74 );
			float fascia = step( 0.78, cell.y )*step( cell.y, 0.95 );
			vec3 sign_ = bh < 0.09 ? vec3( 0.13, 0.25, 0.19 ) : bh < 0.18 ? vec3( 0.36, 0.09, 0.12 ) : bh < 0.27 ? vec3( 0.10, 0.13, 0.24 ) : vec3( 0.09, 0.09, 0.10 );
			diffuseColor.rgb = mix( diffuseColor.rgb, sign_, fascia );
			diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.24, 0.25, 0.25 ), step( cell.y, 0.12 )*sx );
			vec3 inside = mix( vec3( 0.17, 0.2, 0.24 ), vec3( 0.34, 0.31, 0.27 ), smoothstep( 0.1, 0.6, cell.y ) );
			diffuseColor.rgb = mix( diffuseColor.rgb, inside, glassS );
			fGlass = glassS;
		} else` : ""} {
			// la baie : tableau visible (parallaxe), ombres du linteau et du jambage, vitre
			float inG = step( ${gx0.toFixed(3)}, cell.x )*step( cell.x, ${gx1.toFixed(3)} )*step( ${gy0.toFixed(3)}, cell.y )*step( cell.y, ${gy1.toFixed(3)} );
			if( inG > 0.5 && flat_ > 0.5 ){
				float dU = 0.13*sc/( 1.4*sc ), dV = 0.13*sc/uFH;          // 13 cm de tableau visible, en unités de cellule
				float vn = max( dot( V, N ), 0.12 ), vt = dot( V, T ), vu = dot( V, U );
				float x0 = ${gx0.toFixed(3)}, x1 = ${gx1.toFixed(3)}, y0 = ${gy0.toFixed(3)}, y1 = ${gy1.toFixed(3)};
				// côté vu de la caméra : le tableau du côté opposé, l'appui (vu d'en haut) ou le linteau (vu d'en bas)
				float ox = min( dU*abs( vt )/vn, 0.22*( x1 - x0 ) ), oy = min( dV*abs( vu )/vn, 0.16*( y1 - y0 ) );
				float side = vt > 0.0 ? step( cell.x, x0 + ox ) : step( x1 - ox, cell.x );
				float sill = vu > 0.0 ? step( cell.y, y0 + oy ) : step( y1 - oy, cell.y );
				float ln = dot( L, N ), lt = dot( L, T ), lu = dot( L, U ), sunOn = step( 0.02, ln );
				vec3 revC = ${rev ? v3(rev) : "diffuseColor.rgb*0.92"};
				float gl = 1.0 - max( side, sill );
				// ombres portées sur la vitre (soleil sur la façade) : sous le linteau, contre le jambage
				float lnm = max( ln, 0.05 );
				float sh = sunOn*max( step( y1 - min( dV*1.6*max( lu, 0.0 )/lnm, 0.5*( y1 - y0 ) ), cell.y ), lt > 0.0 ? step( x1 - min( dU*1.6*lt/lnm, 0.5*( x1 - x0 ) ), cell.x ) : step( cell.x, x0 + min( -dU*1.6*lt/lnm, 0.5*( x1 - x0 ) ) ) );
				// le tableau prend la lumière selon son orientation
				float revLit = side > 0.5 ? ( vt > 0.0 ? clamp( -lt*1.4 + 0.75, 0.55, 1.15 ) : clamp( lt*1.4 + 0.75, 0.55, 1.15 ) ) : clamp( lu*0.9 + 0.8, 0.6, 1.2 );
				vec3 c = diffuseColor.rgb;
				// vitre : reflet du ciel en dégradé, rideau sur certaines fenêtres, ombre portée
				float h = fHash( cid + bh*17.0 );
				vec3 glassC = mix( vec3( 0.13, 0.16, 0.21 ), vec3( 0.24, 0.28, 0.33 ), smoothstep( y0, y1, cell.y ) );
				if( h < 0.3 ) glassC = mix( glassC, vec3( 0.62, 0.58, 0.52 ), 0.55*step( y0 + ( y1 - y0 )*( 0.25 + h ), cell.y ) );
				glassC *= 1.0 - 0.45*sh;
				c = mix( glassC, revC*revLit*0.82, 1.0 - gl );
				${style === "office" ? `// bureaux : un bâtiment sur trois a des lames verticales (et leur ombre), un sur trois des bandeaux horizontaux
				if( bh < 0.34 ){
					float fin = max( step( cell.x, 0.11 ), step( 0.89, cell.x ) );
					c = mix( c*( 1.0 - 0.35*sunOn*( lt > 0.0 ? step( cell.x, 0.2 ) : step( 0.8, cell.x ) ) ), bh < 0.17 ? vec3( 0.16, 0.17, 0.19 ) : vec3( 0.82, 0.84, 0.85 ), fin );
					gl *= 1.0 - fin;
				} else if( bh < 0.67 ){
					float band = step( 0.82, cell.y );
					c = mix( c*( 1.0 - 0.3*sunOn*step( 0.68, cell.y ) ), diffuseColor.rgb*1.15 + 0.06, band );
					gl *= 1.0 - band;
				}` : ""}
				diffuseColor.rgb = c;
				fGlass = gl;
			}
		}
		// corniche et soubassement
		if( top > 0.0 && flat_ > 0.5 ){
			float cb = 0.32*sc;
			float corn = step( top - cb, vFY );
			float under = step( top - cb - 0.14*sc, vFY )*( 1.0 - corn );
			diffuseColor.rgb = mix( diffuseColor.rgb, ${style === "house" || style === "campus" ? v3("#e3d8c4") : "diffuseColor.rgb*1.12"}, corn );
			diffuseColor.rgb *= 1.0 - 0.38*under;
			float plinth = 1.0 - step( 0.6*sc, vFY );
			if( fShop < 0.5 ) diffuseColor.rgb = mix( diffuseColor.rgb, ${style === "house" ? v3("#5f6064") : "diffuseColor.rgb*0.72"}, plinth*0.85 );
		}
	}
	#endif`)
			.replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
	roughnessFactor = mix( roughnessFactor, 0.16, fGlass );`)
			.replace("#include <lights_physical_fragment>", `${nightU ? "if( fShop > 0.5 ) totalEmissiveRadiance = fGlass*vec3( 1.0, 0.74, 0.44 )*0.95*smoothstep( 0.1, 0.45, uFNight );\n" : ""}#include <lights_physical_fragment>`);
	};
	const base = prevKey ? prevKey.call(mat) : "";
	mat.customProgramCacheKey = () => base + "|facade-" + style;
}

/* ---------- marquages et revêtements (shaders) ----------
   Chaussée : enrobé taché et rapiécé, caniveaux, passage piéton à chaque carrefour, axe en tirets sur les grandes rues.
   Trottoir : bordure de pierre côté rue, dalles. Rues piétonnes : pavés. Les motifs fins s'effacent au loin (pas de fourmillement). */
const NOISE_GLSL = `float sNoise( vec2 p ){ vec2 i = floor( p ), f = fract( p ); f = f*f*( 3.0 - 2.0*f );
	float a = fract( sin( dot( i, vec2( 127.1, 311.7 ) ) )*43758.5453 ), b = fract( sin( dot( i + vec2( 1.0, 0.0 ), vec2( 127.1, 311.7 ) ) )*43758.5453 );
	float c = fract( sin( dot( i + vec2( 0.0, 1.0 ), vec2( 127.1, 311.7 ) ) )*43758.5453 ), d = fract( sin( dot( i + vec2( 1.0, 1.0 ), vec2( 127.1, 311.7 ) ) )*43758.5453 );
	return mix( mix( a, b, f.x ), mix( c, d, f.x ), f.y ); }`;
function streetShade(mat, key, body){
	const prev = mat.onBeforeCompile;
	const hasPrev = prev && prev !== THREE.Material.prototype.onBeforeCompile;
	mat.onBeforeCompile = (sh, r) => {
		if(hasPrev) prev.call(mat, sh, r);
		sh.vertexShader = sh.vertexShader
			.replace("#include <common>", "#include <common>\nvarying vec2 vSUV; varying vec2 vSW;")
			.replace("#include <project_vertex>", "#include <project_vertex>\n	vSUV = uv; vSW = ( modelMatrix*vec4( transformed, 1.0 ) ).xz;");
		sh.fragmentShader = sh.fragmentShader
			.replace("#include <common>", "#include <common>\nvarying vec2 vSUV; varying vec2 vSW;\n" + NOISE_GLSL)
			.replace("#include <color_fragment>", `#include <color_fragment>
	{ float kq = floor( ( vSUV.x + 500.0 )/1000.0 ), hw = kq*0.25, rem = vSUV.x - kq*1000.0, dualC = step( 50.0, rem ), ac = rem - 100.0*dualC, a = abs( ac ), v = vSUV.y;
	  float fade = 1.0 - smoothstep( 35.0, 90.0, length( vViewPosition ) );
	  vec3 c = diffuseColor.rgb;
	  ${body}
	  diffuseColor.rgb = c; }`);
	};
	const pk = mat.customProgramCacheKey && mat.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey ? mat.customProgramCacheKey.call(mat) : "";
	mat.customProgramCacheKey = () => pk + "|street-" + key;
	mat.needsUpdate = true;
}
function streetShaders(roadM, pedM, walkM){
	// v (voir les rues) : jd = distance au carrefour ; mk = passages piétons permis
	const JD = `float far_ = step( 900.0, v ), noMk = step( 400.0, v )*( 1.0 - far_ ), jd = far_ > 0.5 ? 1e4 : v - 500.0*noMk, mk = ( 1.0 - noMk )*( 1.0 - far_ );`;
	streetShade(roadM, "road", JD + `
	  // unités de la carte (1 ≈ 2,5 m)
	  float n = sNoise( vSW*0.45 )*0.55 + sNoise( vSW*2.2 )*0.3 + sNoise( vSW*7.0 )*0.15;
	  c *= 0.9 + 0.2*n;
	  c *= 1.0 - 0.1*step( 0.82, sNoise( vSW*0.17 + 3.3 ) );                          // reprises d'enrobé
	  c = mix( c, c*0.72, smoothstep( hw - 0.28, hw - 0.05, a )*step( 2.6, jd ) );       // caniveau (pas dans un carrefour)
	  float zb = mk*step( 2.9, jd )*step( jd, 4.2 )*step( a, hw - 0.14 )*step( 0.5, fract( a/0.42 + 0.25 ) )*step( 1.15, hw );
	  c = mix( c, vec3( 0.84, 0.83, 0.8 ), zb*0.9 );
	  float stopL = mk*step( 4.4, jd )*step( jd, 4.5 )*step( a, hw - 0.14 )*step( 1.15, hw );
	  c = mix( c, vec3( 0.82 ), stopL*0.85*step( 0.0, ac ) );
	  float dv = far_ > 0.5 ? v : jd;
	  float dash = step( a, 0.035 )*step( fract( dv/2.4 ), 0.5 )*step( 5.2, dv )*step( 1.75, hw )*( 1.0 - dualC );
	  c = mix( c, vec3( 0.8, 0.79, 0.76 ), dash*0.85 );`);
	streetShade(pedM, "ped", `
	  vec2 q = vSW*vec2( 7.0, 10.0 ); q.x += step( 1.0, mod( floor( q.y ), 2.0 ) )*0.5;
	  vec2 f = fract( q ); float j = smoothstep( 0.0, 0.1, f.x )*smoothstep( 1.0, 0.9, f.x )*smoothstep( 0.0, 0.14, f.y )*smoothstep( 1.0, 0.86, f.y );
	  float h = fract( sin( dot( floor( q ), vec2( 12.9898, 78.233 ) ) )*43758.5453 );
	  c *= mix( 1.0, ( 0.8 + 0.12*h )*mix( 0.82, 1.0, j ), fade ) * ( 0.95 + 0.1*sNoise( vSW*0.3 ) );`);
	streetShade(walkM, "walk", JD + `
	  float rw = hw - 1.3;                                                              // bord de la chaussée
	  float curb = step( rw - 0.02, a )*step( a, rw + 0.11 )*step( 2.6, jd );           // pas de bordure dans un carrefour
	  vec2 g = fract( vSW/0.32 ); float joint = max( step( 0.93, g.x ), step( 0.93, g.y ) );
	  c *= 1.0 - 0.07*joint*fade*( 1.0 - curb );
	  c *= 0.95 + 0.08*sNoise( vSW*1.1 );
	  c = mix( c, vec3( 0.86, 0.83, 0.79 ), curb );
	  c *= 1.0 - 0.25*step( rw + 0.11, a )*step( a, rw + 0.15 )*step( 2.6, jd );                        // joint sombre derrière la bordure`);
}

/* ---------- mobilier : vélos V'Lille aux stations, bancs au bord des pelouses ----------
   Stations : les lieux « 🚲 » de la carte ; une rangée de bornettes et de vélos sur le trottoir, le long de la rue la plus
   proche, et la borne rouge. Bancs : sur les pelouses d'au moins 120 unités², face au centre, un pour 160 unités² (4 au plus). */
function streetFurniture(MAP, scene, S, F){
	const d = new THREE.Object3D(), bikes = [], docks = [], kiosks = [], benches = [];
	for(const [px, pz, icon] of MAP.places || []){
		if(icon !== "🚲") continue;
		let best = null;
		for(const [w, code, p] of MAP.roads){ if(code === 1) continue; for(let i=0;i+3<p.length;i+=2){ const dd = segDist(px, pz, p[i], p[i+1], p[i+2], p[i+3]); if(!best || dd < best.d) best = { d:dd, w, ax:p[i], az:p[i+1], bx:p[i+2], bz:p[i+3] }; } }
		if(!best || best.d > 12) continue;
		const ux = best.bx - best.ax, uz = best.bz - best.az, l = Math.hypot(ux, uz) || 1, tx = ux/l, tz = uz/l;
		const t = Math.max(0, Math.min(l, (px - best.ax)*tx + (pz - best.az)*tz)), cx = best.ax + tx*t, cz = best.az + tz*t;
		let nx = -tz, nz = tx; if((px - cx)*nx + (pz - cz)*nz < 0){ nx = -nx; nz = -nz; }
		const off = best.w/2 + .62, ang = Math.atan2(nx, nz);
		for(let k = -3; k <= 3; k++){
			const x = cx + nx*off + tx*k*.55, z = cz + nz*off + tz*k*.55;
			if(S.inBuilding(x, z, .2)) continue;
			if(k === -3){ kiosks.push([x, z, ang]); continue; }
			docks.push([x, z, ang]);
			if((k*7 + Math.round(px)) % 3) bikes.push([x - nx*.05, z - nz*.05, ang]);
		}
	}
	const rnd = mulberry32(77);
	for(const [code, flat] of MAP.greens || []){
		if(code === 1) continue;
		const p = ring(flat); if(p.length < 3) continue;
		const A = Math.abs(signedArea(p)); if(A < 120) continue;
		const cx = p.reduce((a, q) => a + q[0], 0)/p.length, cz = p.reduce((a, q) => a + q[1], 0)/p.length;
		const n = Math.min(4, Math.round(A/160));
		for(let k=0;k<n;k++){
			const i = Math.floor(rnd()*p.length), a = p[i], b = p[(i+1) % p.length], f = .3 + rnd()*.4;
			let x = a[0] + (b[0]-a[0])*f, z = a[1] + (b[1]-a[1])*f; const dl = Math.hypot(cx - x, cz - z) || 1; x += (cx - x)/dl*1.1; z += (cz - z)/dl*1.1;
			if(!pointInPoly(x, z, p) || S.inBuilding(x, z, .6) || benches.some(([bx, bz]) => Math.hypot(bx - x, bz - z) < 4)) continue;
			if(F && F.banc && nearPt(F.banc, x, z, 12)) continue;          // un vrai banc (OpenStreetMap) est déjà là
			benches.push([x, z, Math.atan2(cx - x, cz - z)]);
		}
	}
	const inst = (geo, mat, list, y = 0, cast = true) => {
		if(!list.length) return;
		const im = new THREE.InstancedMesh(geo, mat, list.length);
		list.forEach(([x, z, a], i) => { d.position.set(x, y, z); d.rotation.set(0, a, 0); d.updateMatrix(); im.setMatrixAt(i, d.matrix); });
		im.castShadow = cast; im.receiveShadow = true; scene.add(im);
	};
	// vélo (le long de l'axe z local : roues en avant et en arrière), ~0,7 de long
	const wheel = new THREE.TorusGeometry(.17, .022, 4, 12).rotateY(Math.PI/2);
	inst(wheel.clone().translate(0, .19, .26), std("#2b2b2e"), bikes);
	inst(wheel.clone().translate(0, .19, -.26), std("#2b2b2e"), bikes);
	inst(new THREE.BoxGeometry(.05, .05, .5).rotateX(-.25).translate(0, .33, 0), std("#d9dadc", { roughness:.5 }), bikes);
	inst(new THREE.BoxGeometry(.06, .06, .3).translate(0, .3, -.22), std("#c8202f"), bikes);          // garde-boue et panier rouges de V'Lille
	inst(new THREE.BoxGeometry(.32, .04, .05).translate(0, .5, .22), std("#2b2b2e"), bikes);
	inst(new THREE.BoxGeometry(.08, .2, .08).translate(0, .1, -.38), std("#3a3d44"), docks);          // bornettes
	inst(new THREE.BoxGeometry(.28, .9, .18).translate(0, .45, 0), std("#c8202f", { roughness:.5 }), kiosks);
	// banc : assise et dossier de bois, piètement noir
	inst(new THREE.BoxGeometry(1.1, .06, .32).translate(0, .3, 0), std("#8a6446"), benches);
	inst(new THREE.BoxGeometry(1.1, .26, .05).rotateX(-.18).translate(0, .48, -.16), std("#8a6446"), benches);
	for(const lx of [-.45, .45]) inst(new THREE.BoxGeometry(.06, .3, .3).translate(lx, .15, 0), std("#2e2f33"), benches, 0, false);
	return { bikes:bikes.length, benches:benches.length };
}

/* ---------- toits plats : une matière par immeuble (shader) ----------
   Vus du ciel, ils couvrent une bonne part de l'image : gravier, membrane bitumée à lés, membrane claire, toiture
   végétalisée (sédum), selon l'immeuble (la teinte de l'immeuble sert de graine) ; la teinte de base (BD TOPO) reste. */
function flatRoofLook(mat){
	if(mat.userData.flatLook) return; mat.userData.flatLook = true;
	const prev = mat.onBeforeCompile, hasPrev = prev && prev !== THREE.Material.prototype.onBeforeCompile;
	mat.onBeforeCompile = (sh, r) => {
		if(hasPrev) prev.call(mat, sh, r);
		sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vRW;")
			.replace("#include <project_vertex>", "#include <project_vertex>\n	vRW = ( modelMatrix*vec4( transformed, 1.0 ) ).xz;");
		sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vRW;\n" + NOISE_GLSL)
			.replace("#include <color_fragment>", `#include <color_fragment>
	#ifdef USE_COLOR
	{ float h = fract( dot( vColor, vec3( 71.3, 29.7, 11.9 ) ) );
	  float fade = 1.0 - smoothstep( 40.0, 120.0, length( vViewPosition ) );
	  vec3 c = diffuseColor.rgb;
	  float n = sNoise( vRW*3.0 )*0.6 + sNoise( vRW*9.0 )*0.4;
	  if( h < 0.42 ) c *= 0.9 + 0.2*mix( 0.5, n, fade );                                            // gravier
	  else if( h < 0.75 ){ c *= 0.86; c *= 1.0 - 0.12*fade*step( 0.93, fract( vRW.x*0.9 + vRW.y*0.1 ) ); }      // membrane bitumée, lés
	  else if( h < 0.95 ){ c = mix( c, vec3( 0.78, 0.78, 0.76 ), 0.45 ); c *= 1.0 - 0.08*fade*step( 0.95, fract( vRW.y*0.9 ) ); }   // membrane claire
	  else { vec3 sed = mix( vec3( 0.42, 0.47, 0.3 ), vec3( 0.58, 0.52, 0.34 ), sNoise( vRW*1.7 ) ); c = mix( c, sed, 0.6 ); }  // sédum
	  diffuseColor.rgb = c; }
	#endif`);
	};
	const pk = mat.customProgramCacheKey && mat.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey ? mat.customProgramCacheKey.call(mat) : "";
	mat.customProgramCacheKey = () => pk + "|flatroof";
	mat.needsUpdate = true;
}

/* ---------- accumulateurs de géométrie ---------- */
function bucket(){ return { pos:[], nor:[], uv:[], col:[], top:[] }; }
let TINT = [1, 1, 1], TOP = -1;          // TOP : hauteur du haut du mur (corniche) ; -1 : pas de corniche (pignons, toits)
function tri(B, a, b, c, n, ua=[0,0], ub=[0,0], uc=[0,0]){
	const e1x=b[0]-a[0], e1y=b[1]-a[1], e1z=b[2]-a[2], e2x=c[0]-a[0], e2y=c[1]-a[1], e2z=c[2]-a[2];
	const cx=e1y*e2z-e1z*e2y, cy=e1z*e2x-e1x*e2z, cz=e1x*e2y-e1y*e2x;
	if(cx*n[0] + cy*n[1] + cz*n[2] < 0){ [b,c] = [c,b]; [ub,uc] = [uc,ub]; }
	B.pos.push(...a,...b,...c); B.nor.push(...n,...n,...n); B.uv.push(...ua,...ub,...uc); B.col.push(...TINT,...TINT,...TINT); B.top.push(TOP, TOP, TOP);
}
function toGeo(B){
	const g = new THREE.BufferGeometry();
	g.setAttribute("position", new THREE.Float32BufferAttribute(B.pos, 3));
	g.setAttribute("normal", new THREE.Float32BufferAttribute(B.nor, 3));
	g.setAttribute("uv", new THREE.Float32BufferAttribute(B.uv, 2));
	g.setAttribute("color", new THREE.Float32BufferAttribute(B.col, 3));
	if(B.top.length === B.pos.length/3) g.setAttribute("aTop", new THREE.Float32BufferAttribute(B.top, 1));
	g.computeBoundingSphere();
	return g;
}
const ring = flat => { const p = []; for(let i=0;i<flat.length;i+=2) p.push([flat[i], flat[i+1]]); return p; };
function signedArea(p){ let s = 0; for(let i=0;i<p.length;i++){ const a = p[i], b = p[(i+1)%p.length]; s += a[0]*b[1] - b[0]*a[1]; } return s/2; }
function capTris(B, p, y, uvFn){
	const contour = p.map(([x,z]) => new THREE.Vector2(x, z));
	let ids;
	try { ids = THREE.ShapeUtils.triangulateShape(contour, []); } catch(e){ return; }
	for(const [i,j,k] of ids) tri(B, [p[i][0],y,p[i][1]], [p[j][0],y,p[j][1]], [p[k][0],y,p[k][1]], [0,1,0], uvFn(p[i]), uvFn(p[j]), uvFn(p[k]));
}
/* ---------- réverbères : toujours sur un trottoir libre ----------
   Candidats en quinconce le long des rues, au bord du trottoir. Un candidat est refusé s'il tombe
   dans un bâtiment (avec une marge), sur la chaussée d'une autre rue (carrefours), dans l'eau,
   sur une emprise faite main (Hôtel Académique, Michel Falise, Wenov) ou trop près d'un autre :
   on essaie alors le trottoir d'en face, sinon on n'en pose pas. */
function segDist(x, z, ax, az, bx, bz){
	const dx = bx - ax, dz = bz - az, l2 = dx*dx + dz*dz || 1;
	const t = Math.max(0, Math.min(1, ((x - ax)*dx + (z - az)*dz)/l2));
	return Math.hypot(x - ax - t*dx, z - az - t*dz);
}
export function polyDist(x, z, p){ let d = 1e9; for(let i=0, j=p.length-1; i<p.length; j=i++) d = Math.min(d, segDist(x, z, p[j][0], p[j][1], p[i][0], p[i][1])); return d; }
let SITE = null;
function site(MAP){
	if(SITE && SITE.MAP === MAP) return SITE;
	const polys = MAP.buildings.map(r => { const f = r[4], p = []; for(let k=0;k<f.length;k+=2) p.push([f[k], f[k+1]]); const xs = p.map(q => q[0]), zs = p.map(q => q[1]); return { p, bb:[Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] }; });
	const rect = o => { const c = Math.cos(o.ang), s = Math.sin(o.ang), L = o.L/2 + 1, D = o.D/2 + 1; return [[-L,-D],[L,-D],[L,D],[-L,D]].map(([a,b]) => [o.x + a*c - b*s, o.z + a*s + b*c]); };
	const hand = [MAP.ha && rect(MAP.ha), MAP.falise && rect(MAP.falise)].filter(Boolean);
	if(MAP.blan){ const f = MAP.blan.pts, p = []; for(let k=0;k<f.length;k+=2) p.push([f[k], f[k+1]]); hand.push(p); }
	for(const f of MAP.hand || []) hand.push(ring(f));          // emprises faites main d'un autre quartier (Wenov…)
	const waterPolys = (MAP.water || []).map(ring);
	// grille de 10 × 10 : on ne teste que les bâtiments proches
	const G = 10, grid = new Map(), key = (a, b) => a*100003 + b;
	polys.forEach((o, k) => { for(let a = Math.floor(o.bb[0]/G); a <= Math.floor(o.bb[2]/G); a++) for(let b = Math.floor(o.bb[1]/G); b <= Math.floor(o.bb[3]/G); b++){ const kk = key(a, b); if(!grid.has(kk)) grid.set(kk, []); grid.get(kk).push(k); } });
	const near = (x, z) => grid.get(key(Math.floor(x/G), Math.floor(z/G))) || [];
	const inBuilding = (x, z, M) => {
		const ks = M > 0 ? [...new Set([-M, M].flatMap(dx => [-M, M].flatMap(dz => near(x + dx, z + dz))))] : near(x, z);
		return ks.some(k => { const { p, bb } = polys[k]; return x > bb[0] - M && x < bb[2] + M && z > bb[1] - M && z < bb[3] + M && (pointInPoly(x, z, p) || (M > 0 && polyDist(x, z, p) < M)); });
	};
	// surface (m²) d'un toit rectangulaire qui tombe sur un bâtiment voisin
	const overNeighbours = (i, cx, cz, ang, L, D2) => {
		const ux = Math.cos(ang), uz = Math.sin(ang), own = polys[i].p; let over = 0;
		for(let s = -L/2 + .25; s < L/2; s += .5) for(let t = -D2 + .25; t < D2; t += .5){
			const x = cx + ux*s - uz*t, z = cz + uz*s + ux*t;
			if(!pointInPoly(x, z, own) && near(x, z).some(k => k !== i && pointInPoly(x, z, polys[k].p))) over += .25;
		}
		return over;
	};
	// le toit tel quel, puis sans débord de gouttière, puis un peu raccourci ; sinon null (toit plat)
	const roofFit = (rec, i) => {
		const [cx, cz, ang, L, D] = rec[3];
		for(const [l, eave] of [[L, .25], [L, 0], [L*.92, 0], [L*.85, 0]])
			if(overNeighbours(i, cx, cz, ang, l, D/2 + eave) <= .3) return [cx, cz, ang, l, D, eave];
		return null;
	};
	// marge entre le point et le bord de la chaussée la plus proche (négatif = sur la chaussée)
	// grille de 8 × 8 pour les tronçons de rue : on ne mesure que les rues proches (au-delà de 8 m, « pas de rue »)
	const RG = 8, rgrid = new Map();
	MAP.roads.forEach(([w, , p]) => { for(let i=0;i+3<p.length;i+=2){
		const s = [w, p[i], p[i+1], p[i+2], p[i+3]], m = w/2;
		for(let a = Math.floor((Math.min(p[i], p[i+2]) - m)/RG); a <= Math.floor((Math.max(p[i], p[i+2]) + m)/RG); a++)
			for(let b = Math.floor((Math.min(p[i+1], p[i+3]) - m)/RG); b <= Math.floor((Math.max(p[i+1], p[i+3]) + m)/RG); b++){ const kk = key(a, b); if(!rgrid.has(kk)) rgrid.set(kk, []); rgrid.get(kk).push(s); }
	} });
	const roadGap = (x, z) => {
		let g = 1e9, best = null; const ca = Math.floor(x/RG), cb = Math.floor(z/RG);
		for(let a = ca - 1; a <= ca + 1; a++) for(let b = cb - 1; b <= cb + 1; b++) for(const s of rgrid.get(key(a, b)) || []){
			const d = segDist(x, z, s[1], s[2], s[3], s[4]) - s[0]/2; if(d < g){ g = d; best = s; }
		}
		return { g, best };
	};
	const inWater = (x, z) => (MAP.canals || []).some(p => { for(let i=0;i+3<p.length;i+=2) if(segDist(x, z, p[i], p[i+1], p[i+2], p[i+3]) < 5.6) return true; return false; })
		|| waterPolys.some(p => pointInPoly(x, z, p) || polyDist(x, z, p) < 1);
	const inHand = (x, z) => hand.some(p => pointInPoly(x, z, p));
	return SITE = { MAP, inBuilding, roadGap, inWater, inHand, roofFit };
}
/* Arbres : un arbre d'alignement OSM tombé sur la chaussée (nos rues sont un peu plus larges que les vraies)
   est ramené sur le trottoir ; un arbre dans un bâtiment ou sans place libre est retiré. */
function settleTrees(MAP, trees){
	const S = site(MAP);
	return trees.filter(t => {
		if(S.inBuilding(t.x, t.z, .4)) return false;
		const { g, best } = S.roadGap(t.x, t.z);
		if(g >= .5) return true;
		const [w, ax, az, bx, bz] = best, dx = bx - ax, dz = bz - az, l2 = dx*dx + dz*dz || 1;
		const k = Math.max(0, Math.min(1, ((t.x - ax)*dx + (t.z - az)*dz)/l2)), px = ax + dx*k, pz = az + dz*k;
		let nx = t.x - px, nz = t.z - pz, n = Math.hypot(nx, nz);
		if(n < .05){ nx = -dz; nz = dx; n = Math.hypot(nx, nz); }
		const x = px + nx/n*(w/2 + 1.1), z = pz + nz/n*(w/2 + 1.1);
		if(S.inBuilding(x, z, .4) || S.roadGap(x, z).g < .5 || S.inWater(x, z)) return false;
		t.x = x; t.z = z; return true;
	});
}
function placeLamps(MAP, spots){
	const S = site(MAP);
	const free = (x, z) => !S.inBuilding(x, z, .3) && S.roadGap(x, z).g > .45 - 1e-6 && !S.inWater(x, z) && !S.inHand(x, z) && spots.every(([a, b]) => Math.hypot(a - x, b - z) > 7);
	for(const [w, code, pts] of MAP.roads){
		if(code === 1) continue;                                  // pas de réverbère sur les rues piétonnes
		const step = code === 2 ? 9 : 14, off = w/2 + .7;          // au milieu du trottoir (1,3 de large)
		// on avance le long de toute la rue (distance cumulée), pas segment par segment
		let run = 0, next = step*.5, n = 0;
		for(let i=0;i+3<pts.length;i+=2){
			const ax = pts[i], az = pts[i+1], bx = pts[i+2], bz = pts[i+3];
			const dx = bx-ax, dz = bz-az, l = Math.hypot(dx,dz); if(l < .01) continue;
			const nx = -dz/l, nz = dx/l;
			while(next <= run + l){
				const k = (next - run)/l, cx = ax + dx*k, cz = az + dz*k, side = (n++ % 2) ? 1 : -1;
				for(const sd of [side, -side]){
					const x = cx + nx*off*sd, z = cz + nz*off*sd;
					if(free(x, z)){ spots.push([x, z]); break; }
				}
				next += step;
			}
			run += l;
		}
	}
}
export function pointInPoly(x, z, p){
	let ins = false;
	for(let i=0, j=p.length-1; i<p.length; j=i++){
		const [xi,zi] = p[i], [xj,zj] = p[j];
		if(((zi > z) !== (zj > z)) && x < (xj-xi)*(z-zi)/(zj-zi) + xi) ins = !ins;
	}
	return ins;
}

/* ---------- un bâtiment ---------- */
const PARAPET = .45;
/* Toit à pans brisés (mansarde lilloise) sur une emprise quelconque : le pourtour est rentré de d vers l'intérieur
   (sommets en onglet). Renvoie null si l'emprise est trop étroite ou trop découpée pour ce retrait. */
function insetRing(p, d){
	const n = p.length, q = [];
	if(n > 40) return null;
	for(let i=0;i<n;i++){
		const a = p[(i+n-1)%n], b = p[i], c = p[(i+1)%n];
		const l1 = Math.hypot(b[0]-a[0], b[1]-a[1]) || 1, l2 = Math.hypot(c[0]-b[0], c[1]-b[1]) || 1;
		const n1x = -(b[1]-a[1])/l1, n1z = (b[0]-a[0])/l1, n2x = -(c[1]-b[1])/l2, n2z = (c[0]-b[0])/l2;
		const k = 1 + n1x*n2x + n1z*n2z;
		if(k < .35) return null;                                    // angle trop aigu
		q.push([b[0] + d*(n1x + n2x)/k, b[1] + d*(n1z + n2z)/k]);
	}
	// chaque côté garde son sens, et le contour rentré ne se recoupe pas
	for(let i=0;i<n;i++){ const a = p[i], b = p[(i+1)%n], qa = q[i], qb = q[(i+1)%n]; if((b[0]-a[0])*(qb[0]-qa[0]) + (b[1]-a[1])*(qb[1]-qa[1]) <= 0) return null; }
	if(signedArea(q) < .5) return null;
	const cross = (a, b, c) => (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]);
	for(let i=0;i<n;i++) for(let j=i+2;j<n;j++){
		if(i === 0 && j === n-1) continue;
		const a = q[i], b = q[i+1], c = q[j], e = q[(j+1)%n];
		if(cross(a,b,c)*cross(a,b,e) < 0 && cross(c,e,a)*cross(c,e,b) < 0) return null;
	}
	return q;
}
/* Emprise poussée vers l'extérieur de quelques centimètres : deux bâtiments dont les emprises se chevauchent
   (OpenStreetMap et BD TOPO) n'ont plus de murs exactement dans le même plan, qui « scintillaient » en se disputant les pixels. */
function nudgeRing(p, d){
	const n = p.length;
	return p.map((b, i) => {
		const a = p[(i+n-1)%n], c = p[(i+1)%n];
		const l1 = Math.hypot(b[0]-a[0], b[1]-a[1]) || 1, l2 = Math.hypot(c[0]-b[0], c[1]-b[1]) || 1;
		const n1x = (b[1]-a[1])/l1, n1z = -(b[0]-a[0])/l1, n2x = (c[1]-b[1])/l2, n2z = -(c[0]-b[0])/l2;
		const k = Math.max(.35, 1 + n1x*n2x + n1z*n2z);
		return [b[0] + d*(n1x + n2x)/k, b[1] + d*(n1z + n2z)/k];
	});
}
function addBuilding(Bw, Br, Bf, rec, i=0, extras=null){
	const [kind, lv, , roof, flat] = rec;
	const rh = rec.length > 5 ? rec[5] : -1;         // hauteur réelle du toit (BD TOPO) ; -1 : inconnue
	let p = ring(flat);
	if(signedArea(p) < 0) p = p.reverse();
	p = nudgeRing(p, rec.inset ? -.15 : .01 + ((i*.618034) % 1)*.04);      // de 1 à 5 cm, différent d'un bâtiment à l'autre (15 cm en retrait : voir overlapFix)
	// léger décalage par bâtiment : deux toits voisins ne sont jamais au même niveau (pas de clignotement)
	const k = FHc/FH, H = (kind === 3 ? lv*3.2*k : kind === 6 ? 2.2*k : kind === 4 ? lv*FHc*1.35 : kind === 7 ? lv*FHc*1.25 : lv*FHc) + (i % 7)*.035;
	let mans = null;
	if(!roof && rh > 0) for(const d of [rh*.5, rh*.32, rh*.2]) if(d >= .3 && (mans = insetRing(p, d))){ mans.d = d; break; }
	const flatRoof = !roof && !mans && kind !== 5;
	const tr = mulberry32(i*131 + 17), wv = .9 + tr()*.17, wh = (tr() - .5)*.05;
	const wallTint = [wv*(1 + wh), wv, wv*(1 - wh)], rv = .84 + tr()*.3, roofTint = [rv*(1 + (tr() - .5)*.08), rv, rv*(1 + (tr() - .5)*.1)];
	TINT = wallTint; TOP = flatRoof ? H + PARAPET : H;
	let per = (rec[2]*3.7) % 5;
	for(let i=0;i<p.length;i++){
		const a = p[i], b = p[(i+1)%p.length];
		const dx = b[0]-a[0], dz = b[1]-a[1], len = Math.hypot(dx, dz);
		if(len < .01) continue;
		const n = [dz/len, 0, -dx/len];
		const bay = BAY*FHc/FH, u0 = per/bay, u1 = (per+len)/bay, v1 = H/FHc;
		tri(Bw, [a[0],0,a[1]], [b[0],0,b[1]], [b[0],H,b[1]], n, [u0,0], [u1,0], [u1,v1]);
		tri(Bw, [a[0],0,a[1]], [b[0],H,b[1]], [a[0],H,a[1]], n, [u0,0], [u1,v1], [u0,v1]);
		if(flatRoof){
			// acrotère : le mur dépasse un peu du toit plat (couleur pleine, sans fenêtre)
			const W = [.02,.02], T = H + PARAPET;
			tri(Bw, [a[0],H,a[1]], [b[0],H,b[1]], [b[0],T,b[1]], n, W, W, W);
			tri(Bw, [a[0],H,a[1]], [b[0],T,b[1]], [a[0],T,a[1]], n, W, W, W);
		}
		per += len;
	}
	TOP = -1;
	if(roof){
		const [cx, cz, ang, L, D, eave = .25] = roof;
		const ux = Math.cos(ang), uz = Math.sin(ang), wx = -uz, wz = ux;
		const L2 = L/2, D2 = D/2 + eave, rh = rec.length > 5 && rec[5] > 0 ? Math.min(rec[5], D*.75) : Math.min(D*.55, 3.4);
		const P = (s, t, y) => [cx + ux*s + wx*t, y, cz + uz*s + wz*t];
		const e1 = P(-L2,-D2,H), e2 = P(L2,-D2,H), e3 = P(L2,D2,H), e4 = P(-L2,D2,H), r1 = P(-L2,0,H+rh), r2 = P(L2,0,H+rh);
		const nl = Math.hypot(rh, D2);
		TINT = roofTint;
		const n1 = [-wx*rh/nl, D2/nl, -wz*rh/nl], n2 = [wx*rh/nl, D2/nl, wz*rh/nl];
		tri(Br, e1, e2, r2, n1, [0,0], [L,0], [L,1]); tri(Br, e1, r2, r1, n1, [0,0], [L,1], [0,1]);
		tri(Br, e3, e4, r1, n2, [0,0], [L,0], [L,1]); tri(Br, e3, r1, r2, n2, [0,0], [L,1], [0,1]);
		const g1 = P(-L/2,-D/2,H), g4 = P(-L/2,D/2,H), q1 = P(-L/2,0,H+rh), g2 = P(L/2,-D/2,H), g3 = P(L/2,D/2,H), q2 = P(L/2,0,H+rh);
		const W = [.02,.02];
		TINT = wallTint;
		tri(Bw, g1, g4, q1, [-ux,0,-uz], W, W, W); tri(Bw, g2, g3, q2, [ux,0,uz], W, W, W);
		// dalle sous le toit : ferme l'emprise là où le toit rectangulaire ne la couvre pas (formes irrégulières, toit raccourci)
		capTris(Bf, p, H - .03, ([x,z]) => [x*.22, z*.22]);
	} else if(mans){
		// pans brisés tout autour, terrasson presque plat au sommet
		const d = mans.d, T = H + rh;
		TINT = roofTint;
		let per2 = 0;
		for(let k=0;k<p.length;k++){
			const a = p[k], b = p[(k+1)%p.length], qa = mans[k], qb = mans[(k+1)%p.length];
			const dx = b[0]-a[0], dz = b[1]-a[1], len = Math.hypot(dx, dz);
			if(len < .01) continue;
			const nx = dz/len, nz = -dx/len, nl = Math.hypot(rh, d);
			const nrm = [nx*rh/nl, d/nl, nz*rh/nl];
			const s = nl/1.6;
			tri(Br, [a[0],H,a[1]], [b[0],H,b[1]], [qb[0],T,qb[1]], nrm, [per2,0], [per2+len,0], [per2+len,s]);
			tri(Br, [a[0],H,a[1]], [qb[0],T,qb[1]], [qa[0],T,qa[1]], nrm, [per2,0], [per2+len,s], [per2,s]);
			per2 += len;
		}
		// terrasson : zinc gris (toit plat) dès qu'il est grand, dans la teinte du toit sur une petite maison
		TINT = [1, 1, 1];
		if(Math.abs(signedArea(mans)) > 20) capTris(Bf, mans, T, ([x,z]) => [x*.22, z*.22]);
		else { TINT = roofTint; capTris(Br, mans, T, ([x,z]) => [x*.5, z*.5]); }
	} else {
		TINT = roofTint;
		capTris(Bf, p, H, ([x,z]) => [x*.22, z*.22]);
		// éléments techniques sur les grands toits plats (climatisation, verrières)
		if(flatRoof && extras){
			const A = Math.abs(signedArea(p));
			if(A > 60){
				const r = mulberry32(i*7 + 3), xs = p.map(q => q[0]), zs = p.map(q => q[1]);
				const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
				const want = Math.min(6, 1 + Math.floor(A/90));
				for(let k=0, t=0; k<want && t<40; t++){
					const x = x0 + r()*(x1-x0), z = z0 + r()*(z1-z0);
					if(!pointInPoly(x, z, p) || !pointInPoly(x+1.2, z, p) || !pointInPoly(x-1.2, z, p) || !pointInPoly(x, z+1.2, p) || !pointInPoly(x, z-1.2, p)) continue;
					extras.push([x, H, z, r() < .3 ? 1 : 0, r()]);
					k++;
				}
			}
		}
	}
	TINT = [1, 1, 1];
	return H;
}

/* ---------- mobilier réel d'OpenStreetMap (js/mobilier.js, tools/build_mobilier.py) ----------
   Bancs, poubelles, conteneurs de tri, arceaux à vélos, feux, arrêts de bus à leur vraie place ; murs, clôtures et haies
   sur leur vrai tracé. Tout est instancié (un appel de dessin par pièce). Un objet tombé sur la chaussée est poussé sur
   le trottoir ; dans un bâtiment ou sur une emprise faite main, il est ignoré. Orientation : face à la rue la plus proche. */
const nearPt = (L, x, z, r) => { for(let i=0;i<L.length;i+=2) if(Math.abs(L[i] - x) < r && Math.abs(L[i+1] - z) < r && Math.hypot(L[i] - x, L[i+1] - z) < r) return true; return false; };
function osmFurniture(MAP, scene, S, F){
	const d = new THREE.Object3D(), stats = {};
	const place = (L, margin = .25) => {
		const out = [];
		for(let i=0;i<L.length;i+=2){
			let x = L[i], z = L[i+1];
			if(S.inBuilding(x, z, .15) || S.inHand(x, z) || S.inWater(x, z)) continue;
			const { g, best } = S.roadGap(x, z);
			let a = (x*12.9898 + z*78.233) % 6.283;
			if(best && g < 6){
				const [w, ax, az, bx, bz] = best, dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1;
				const t = Math.max(0, Math.min(1, ((x - ax)*dx + (z - az)*dz)/(l*l))), cx = ax + dx*t, cz = az + dz*t;
				let nx = x - cx, nz = z - cz; const nl = Math.hypot(nx, nz);
				if(nl < 1e-3){ nx = -dz/l; nz = dx/l; } else { nx /= nl; nz /= nl; }
				if(g < margin){ const push = w/2 + margin + .3; x = cx + nx*push; z = cz + nz*push; if(S.inBuilding(x, z, .1)) continue; }
				a = Math.atan2(-nx, -nz);          // face à la rue
			}
			out.push([x, z, a]);
		}
		return out;
	};
	// tout est immobile : on fusionne chaque pièce, copiée à chaque place, en trois maillages (opaque, verre, voyants)
	// au lieu d'une trentaine de groupes d'instances : trois appels de dessin au lieu de trente (et autant pour les ombres)
	const parts = { opaque:[], verre:[], voyant:[] }, col = new THREE.Color();
	const inst = (geo, mat, list, cast = true, kind = "opaque") => {
		if(!list.length) return;
		const g0 = geo.index ? geo.toNonIndexed() : geo; g0.deleteAttribute("uv");
		col.copy(mat.color); mat.dispose();
		const n = g0.attributes.position.count, c = new Float32Array(n*3);
		for(let i=0;i<n;i++){ c[i*3] = col.r; c[i*3+1] = col.g; c[i*3+2] = col.b; }
		g0.setAttribute("color", new THREE.BufferAttribute(c, 3));
		for(const [x, z, a, sx = 1] of list){
			d.position.set(x, 0, z); d.rotation.set(0, a, 0); d.scale.set(sx, 1, 1); d.updateMatrix();
			parts[kind].push(g0.clone().applyMatrix4(d.matrix));
		}
	};
	const dark = std("#2c2f35", { roughness:.55, metalness:.3 }), wood = std("#8a6446");
	// bancs : assise et dossier de bois, piètement sombre (comme les bancs des pelouses)
	const banc = place(F.banc || []); stats.bancs = banc.length;
	inst(new THREE.BoxGeometry(1.1, .06, .32).translate(0, .3, 0), wood, banc);
	inst(new THREE.BoxGeometry(1.1, .26, .05).rotateX(-.18).translate(0, .48, .16), wood, banc);
	inst(new THREE.BoxGeometry(1, .3, .26).translate(0, .15, 0).scale(1, 1, 1), dark, banc.map(([x, z, a]) => [x, z, a, .1]), false);
	// poubelles de rue : corbeille cylindrique gris anthracite, couvercle
	const poub = place(F.poubelle || []); stats.poubelles = poub.length;
	inst(new THREE.CylinderGeometry(.17, .15, .55, 8).translate(0, .3, 0), std("#3d4247", { roughness:.6, metalness:.2 }), poub);
	inst(new THREE.CylinderGeometry(.19, .19, .05, 8).translate(0, .6, 0), std("#5b6168", { roughness:.5, metalness:.3 }), poub, false);
	// conteneurs de tri (verre) : bloc vert, opercules sur le dessus
	const tri = place(F.tri || [], .5); stats.tri = tri.length;
	inst(new THREE.BoxGeometry(.85, 1, .85).translate(0, .5, 0), std("#2f6b45", { roughness:.7 }), tri);
	inst(new THREE.CylinderGeometry(.16, .16, .08, 8).translate(0, 1.03, 0), std("#cfd3d6"), tri, false);
	// arceaux à vélos : un arceau en U d'acier
	const arc = place(F.arceau || []); stats.arceaux = arc.length;
	inst(new THREE.TorusGeometry(.26, .025, 4, 10, Math.PI).translate(0, .05, 0), std("#8d949b", { roughness:.35, metalness:.6 }), arc, false);
	// feux tricolores : mât et tête ; la nuit, la lentille du haut s'éclaire à peine (rouge)
	const feu = place(F.feu || [], .15); stats.feux = feu.length;
	inst(new THREE.CylinderGeometry(.04, .05, 1.7, 6).translate(0, .85, 0), dark, feu);
	inst(new THREE.BoxGeometry(.16, .42, .14).translate(0, 1.82, 0), std("#24272c", { roughness:.4 }), feu);
	inst(new THREE.BoxGeometry(.08, .08, .02).translate(0, 1.95, .075), std("#ff3b30"), feu, false, "voyant");
	// arrêts de bus : abri (toit, paroi vitrée, poteaux) et poteau d'arrêt
	const arret = place(F.arret || [], .4); stats.arrets = arret.length;
	inst(new THREE.BoxGeometry(1.9, .06, .85).translate(0, 1.3, -.05), std("#3a3f46", { roughness:.4, metalness:.4 }), arret);
	inst(new THREE.BoxGeometry(1.85, 1.15, .03).translate(0, .7, -.45), std("#bfd6df"), arret, false, "verre");
	for(const x of [-.9, .9]) inst(new THREE.BoxGeometry(.05, 1.3, .05).translate(x, .65, -.45), dark, arret, false);
	inst(new THREE.BoxGeometry(.32, .32, .04).translate(1.3, 1.45, .35), std("#d6213a"), arret, false);
	inst(new THREE.CylinderGeometry(.03, .03, 1.45, 5).translate(1.3, .72, .35), dark, arret, false);
	// murs de clôture, clôtures, haies : un pavé par segment, sur le vrai tracé
	const seg = (lines, h, t) => {
		const out = [];
		for(const p of lines) for(let i=0;i+3<p.length;i+=2){
			const ax = p[i], az = p[i+1], bx = p[i+2], bz = p[i+3], l = Math.hypot(bx - ax, bz - az);
			if(l < .05) continue;
			const mx = (ax + bx)/2, mz = (az + bz)/2;
			if(S.inBuilding(mx, mz, -.1) || S.inHand(mx, mz) || S.roadGap(mx, mz).g < -.05) continue;
			out.push([mx, mz, Math.atan2(bx - ax, bz - az) + Math.PI/2, l + t]);
		}
		return out;
	};
	const mur = seg(F.mur || [], .75, .16), clo = seg(F.cloture || [], .62, .04), haie = seg(F.haie || [], .8, .4);
	stats.murs = mur.length; stats.clotures = clo.length; stats.haies = haie.length;
	inst(new THREE.BoxGeometry(1, .75, .16).translate(0, .375, 0), std("#9b5a45"), mur);
	inst(new THREE.BoxGeometry(1, .62, .04).translate(0, .31, 0), std("#33373d", { roughness:.5, metalness:.4 }), clo, false);
	inst(new THREE.BoxGeometry(1, .8, .4).translate(0, .4, 0), std("#4d6a3c"), haie);
	const mats = {
		opaque: std("#ffffff", { vertexColors:true, roughness:.8, metalness:.1 }),
		verre: std("#ffffff", { vertexColors:true, transparent:true, opacity:.35, roughness:.08, metalness:.2, depthWrite:false }),
		voyant: std("#ffffff", { vertexColors:true, emissive:"#ff3b30", emissiveIntensity:.6 })
	};
	for(const k in parts){
		if(!parts[k].length) continue;
		const m = new THREE.Mesh(mergeGeometries(parts[k]), mats[k]);
		m.castShadow = k === "opaque"; m.receiveShadow = true; m.userData.osm = true; m.matrixAutoUpdate = false; scene.add(m);
		parts[k].forEach(g => g.dispose());
	}
	return { stats };
}

export function buildCity(scene, MAP, opts={}){
	FHc = MAP.fh || FH; FACADE.uFH.value = FHc;
	// niveaux corrigés d'après les hauteurs de l'IGN (js/hauteurs.js), seulement si le bâtiment est bien celui attendu
	if(MAP.ha) for(const [i, cx, cz, lv] of HAUTEURS){
		const f = MAP.buildings[i] && MAP.buildings[i][4]; if(!f) continue;
		let x = 0, z = 0; for(let k=0;k<f.length;k+=2){ x += f[k]; z += f[k+1]; }
		if(Math.hypot(x/(f.length/2) - cx, z/(f.length/2) - cz) < .05) MAP.buildings[i][1] = lv;
	}
	const out = { walls:[], roofs:[], flats:[], pois:{}, poiMats:{}, lampSpots:[], trees:[], parkTrees:[], ground:{}, nightU:{ value:0 } };
	const poiIndex = new Map(Object.entries(MAP.pois).filter(([,v]) => v && v.i !== undefined).map(([k,v]) => [v.i, k]));

	/* matériaux */
	const litHouse = litMap("house", 7), litCampus = litMap("campus", 11);
	const wallMat = (hex, style) => {
		const m = new THREE.MeshStandardMaterial({ map:facade(hex, style), roughness: style === "office" ? .38 : .92, metalness: style === "office" ? .25 : 0, emissive:"#ffffff", emissiveIntensity:0, emissiveMap: style === "house" ? litHouse : litCampus, vertexColors:true });
		softenFar(m, out.nightU);
		facadeDetail(m, style, hex, out.nightU);
		out.walls.push(m); return m;
	};
	const houseMats = HOUSE_WALLS.map(c => wallMat(c, "house"));
	// façades selon l'époque réelle (BD TOPO) : immeubles des années 1950-1980, bâtiments récents (créées au besoin)
	const eraMats = { 1:[], 2:[] };
	const eraMat = (style, col) => eraMats[style][col] || (eraMats[style][col] = wallMat(HOUSE_WALLS[col], style === 1 ? "modern" : "recent"));
	const campusMats = CAMPUS_WALLS.map(c => wallMat(c, "campus"));
	const sportMat = wallMat("#d8d2c6", "sport");
	const glassMat = wallMat("#cfe3e6", "glass");
	const officeMats = opts.offices ? ["#2f3b4a", "#d6d9dc", "#3b4656", "#c4c9ce"].map(c => wallMat(c, "office")) : [];
	// ardoises : des rangs doux dans le sens de la pente (sans trait fin, pour ne pas « fourmiller » de loin)
	const slateTex = (() => {
		const c = document.createElement("canvas"); c.width = 16; c.height = 128; const x = c.getContext("2d");
		x.fillStyle = "#ffffff"; x.fillRect(0, 0, 16, 128);
		for(let j=0; j<8; j++){ const g = x.createLinearGradient(0, j*16, 0, j*16 + 16); g.addColorStop(0, "rgba(0,0,0,.02)"); g.addColorStop(.75, "rgba(0,0,0,.09)"); g.addColorStop(1, "rgba(0,0,0,.16)"); x.fillStyle = g; x.fillRect(0, j*16, 16, 16); }
		const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(1, 1.6); t.anisotropy = 4; return t;
	})();
	// ardoises posées en quinconce (joints verticaux décalés d'un rang à l'autre), tuiles flamandes ondulées, zinc à joints debout
	const roofCanvas = draw => { const c = document.createElement("canvas"); c.width = 64; c.height = 128; const x = c.getContext("2d"); x.fillStyle = "#ffffff"; x.fillRect(0, 0, 64, 128); draw(x);
		const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(1, 1.6); t.anisotropy = 8; return t; };
	const slateTex2 = roofCanvas(x => {
		for(let j=0; j<8; j++){
			const g = x.createLinearGradient(0, j*16, 0, j*16 + 16); g.addColorStop(0, "rgba(0,0,0,.0)"); g.addColorStop(.7, "rgba(0,0,0,.08)"); g.addColorStop(1, "rgba(0,0,0,.2)");
			x.fillStyle = g; x.fillRect(0, j*16, 64, 16);
			x.fillStyle = "rgba(0,0,0,.13)"; for(let i=0; i<4; i++) x.fillRect(((i*16 + (j % 2)*8) % 64), j*16, 2, 16);
			x.fillStyle = `rgba(255,255,255,${.03 + (j*37 % 5)*.012})`; x.fillRect((j*23) % 48, j*16 + 2, 14, 10);
		}
	});
	const tileTex = roofCanvas(x => {
		for(let i=0; i<4; i++){ const g = x.createLinearGradient(i*16, 0, i*16 + 16, 0); g.addColorStop(0, "rgba(0,0,0,.2)"); g.addColorStop(.35, "rgba(255,255,255,.08)"); g.addColorStop(.7, "rgba(0,0,0,.02)"); g.addColorStop(1, "rgba(0,0,0,.24)"); x.fillStyle = g; x.fillRect(i*16, 0, 16, 128); }
		for(let j=0; j<8; j++){ const g = x.createLinearGradient(0, j*16, 0, j*16 + 16); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(.8, "rgba(0,0,0,.06)"); g.addColorStop(1, "rgba(0,0,0,.26)"); x.fillStyle = g; x.fillRect(0, j*16, 64, 16); }
	});
	const zincTex = roofCanvas(x => {
		for(const i of [0, 32]){ x.fillStyle = "rgba(255,255,255,.35)"; x.fillRect(i, 0, 2, 128); x.fillStyle = "rgba(0,0,0,.18)"; x.fillRect(i + 2, 0, 3, 128); }
		const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, "rgba(0,0,0,.04)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 128);
	});
	const ROOF_TEX = [slateTex2, slateTex2, tileTex, slateTex2, tileTex, tileTex, zincTex, slateTex2];
	const roofMats = ROOFS.map((c, i) => { const m = std(c, { roughness:i === 6 ? .55 : .82, metalness:i === 6 ? .25 : 0, map:ROOF_TEX[i] || slateTex, vertexColors:true }); m.userData.base = c; out.roofs.push(m); return m; });
	const roofTex = (() => {
		const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d");
		x.fillStyle = "#ffffff"; x.fillRect(0,0,64,64);
		x.fillStyle = "rgba(0,0,0,.08)"; for(let i=0;i<64;i+=16) x.fillRect(i,0,2,64);
		x.fillStyle = "rgba(0,0,0,.05)"; for(let i=0;i<64;i+=32) x.fillRect(0,i,64,2);
		const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
	})();
	const flatMat = new THREE.MeshStandardMaterial({ color:"#a3a19c", map:roofTex, roughness:.95, vertexColors:true }); flatMat.userData.base = "#a3a19c";          // gris clair neutre (plus de kaki) out.flats.push(flatMat);
	// toits plats vus d'avion : gravier clair, gris, bitume sombre, végétalisé
	const flatMats = { 11:flatMat };
	for(const [k, c] of [[10, "#b8b6b1"], [12, "#85868a"], [13, "#9d9f95"]]){ const m = flatMat.clone(); m.color.set(c); m.userData.base = c; out.flats.push(m); flatMats[k] = m; }
	for(const m of out.flats) flatRoofLook(m);
	const extras = [];
	const glassRoof = new THREE.MeshStandardMaterial({ color:"#d9eef0", transparent:true, opacity:.55, roughness:.1, metalness:.2, emissive:"#ffd08a", emissiveIntensity:0 });
	out.glassRoof = glassRoof;

	const groups = new Map();   // clé matériau -> { w, r, f }
	const get = (key) => { if(!groups.has(key)) groups.set(key, { w:bucket(), r:bucket(), f:bucket() }); return groups.get(key); };
	const spires = [], oldRoofs = [];
	const S = site(MAP); let flattened = 0; out.inBuilding = S.inBuilding; out.inHand = S.inHand; out.roadGap = S.roadGap; out.stats = { get flattened(){ return flattened; } };
	// deux emprises superposées pour un même immeuble (OpenStreetMap et BD TOPO) : murs et toits confondus, qui clignotent.
	// La plus petite disparaît si elle ne dépasse pas l'autre en hauteur ; plus haute, elle rentre de 15 cm.
	const overlapFix = new Map();
	{
		const P = MAP.buildings.map(r => { const f = r[4], p = []; for(let k=0;k<f.length;k+=2) p.push([f[k], f[k+1]]); const xs = p.map(q => q[0]), zs = p.map(q => q[1]); return { p, A:Math.abs(signedArea(p)), bb:[Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] }; });
		const G = 12, grid = new Map();
		P.forEach((o, k) => { for(let a = Math.floor(o.bb[0]/G); a <= Math.floor(o.bb[2]/G); a++) for(let b = Math.floor(o.bb[1]/G); b <= Math.floor(o.bb[3]/G); b++){ const kk = a*100003 + b; if(!grid.has(kk)) grid.set(kk, []); grid.get(kk).push(k); } });
		const pairs = new Set();
		for(const list of grid.values()) for(const i of list) for(const j of list){
			if(j <= i || pairs.has(i*4096 + j)) continue; pairs.add(i*4096 + j);
			const A = P[i], B = P[j], x0 = Math.max(A.bb[0], B.bb[0]), x1 = Math.min(A.bb[2], B.bb[2]), z0 = Math.max(A.bb[1], B.bb[1]), z1 = Math.min(A.bb[3], B.bb[3]);
			if(x1 <= x0 || z1 <= z0) continue;
			const small = A.A < B.A ? i : j, big = small === i ? j : i;
			if(poiIndex.has(small)) continue;
			const st = Math.max(.25, Math.sqrt((x1 - x0)*(z1 - z0)/400)); let n = 0;
			for(let x = x0 + st/2; x < x1; x += st) for(let z = z0 + st/2; z < z1; z += st) if(pointInPoly(x, z, A.p) && pointInPoly(x, z, B.p)) n++;
			if(n*st*st < .6*P[small].A) continue;
			overlapFix.set(small, MAP.buildings[small][1] <= MAP.buildings[big][1] ? "drop" : "inset");
		}
		out.stats.overlaps = overlapFix.size;
	}
	MAP.buildings.forEach((rec, i) => {
		const fix = overlapFix.get(i);
		if(fix === "drop") return;
		if(fix === "inset"){ rec = rec.slice(); rec.inset = true; }
		// un toit à deux pentes ne doit ni mordre sur le voisin, ni laisser l'emprise à découvert
		// (sans place pour deux pentes, un toit de hauteur connue devient un toit à pans brisés)
		if(rec[3] && rec[0] !== 4){ const fit = S.roofFit(rec, i); if(!fit) flattened++; const inset = rec.inset; rec = rec.slice(); rec[3] = fit || 0; rec.inset = inset; }
		const [kind, , col] = rec, style = rec[6] || 0;
		if(opts.exclude){ const f = rec[4]; let cx = 0, cz = 0; for(let k=0;k<f.length;k+=2){ cx += f[k]; cz += f[k+1]; } if(opts.exclude(cx/(f.length/2), cz/(f.length/2))) return; }
		let wm;
		if(kind === 0 || kind === 2 || kind === 6) wm = houseMats[col % houseMats.length];
		else if(kind === 1) wm = campusMats[col % campusMats.length];
		else if(kind === 3) wm = sportMat;
		else if(kind === 7) wm = officeMats[col % officeMats.length] || campusMats[1];
		else if(kind === 4) wm = houseMats[0];
		else wm = glassMat;
		if(style && (kind === 0 || kind === 2)) wm = eraMat(style, col % HOUSE_WALLS.length);
		const real = ROOF_OF[rec[7]], seen = rec.length > 8 ? rec[8] : -1;
		const rm = seen >= 0 && seen < 8 ? roofMats[seen] : real ? roofMats[real[i % real.length]] : roofMats[(col + i) % (kind === 0 ? 4 : 2)];
		const fm = flatMats[seen] || flatMat;
		const poi = poiIndex.get(i);
		if(poi === "rizomm") wm = campusMats[0];
		if(poi){
			const G = { w:bucket(), r:bucket(), f:bucket() };
			const ex = [], H = addBuilding(G.w, G.r, G.f, rec, i, ex);
			const grp = new THREE.Group(); scene.add(grp);
			if(ex.length) roofKit(ex, grp);          // ses blocs techniques disparaissent avec lui s'il est remplacé
			const w2 = wm.clone(), r2 = rm.clone(), f2 = kind === 5 ? glassRoof : flatMat.clone(); if(f2 !== glassRoof){ f2.userData.flatLook = false; flatRoofLook(f2); }
			softenFar(w2, out.nightU);
			out.walls.push(w2); out.roofs.push(r2); if(f2 !== glassRoof) out.flats.push(f2);
			for(const [B, m] of [[G.w, w2], [G.r, r2], [G.f, f2]]){ if(!B.pos.length) continue; const me = new THREE.Mesh(toGeo(B), m); me.castShadow = me.receiveShadow = true; grp.add(me); }
			out.pois[poi] = { group:grp, H, mats:[w2, r2, f2] };
			return;
		}
		const g = get(wm.uuid + "|" + rm.uuid + "|" + fm.uuid);
		g.wm = wm; g.rm = rm; if(fm !== flatMat) g.fm = fm;
		const H = addBuilding(g.w, g.r, (kind === 5 ? get("glassroof").f : g.f), rec, i, extras);
		// maison ancienne à deux pentes : cheminées aux murs mitoyens, lucarnes côté rue
		if(kind === 0 && rec[3] && !(rec[6] > 0)) oldRoofs.push([rec[3], H, rec.length > 5 && rec[5] > 0 ? Math.min(rec[5], rec[3][4]*.75) : Math.min(rec[3][4]*.55, 3.4), i]);
		if(kind === 5) get("glassroof").fm = glassRoof;
		if(kind === 4 && rec[3]){ const [cx,cz,ang,L] = rec[3]; spires.push([cx + Math.cos(ang)*L*.42, cz + Math.sin(ang)*L*.42, H]); }
	});
	for(const g of groups.values()){
		for(const [B, m] of [[g.w, g.wm], [g.r, g.rm], [g.f, g.fm || flatMat]]){
			if(!B.pos.length || !m) continue;
			const me = new THREE.Mesh(toGeo(B), m); me.castShadow = me.receiveShadow = true; scene.add(me);
		}
	}
	{
		// lucarnes et cheminées des toits anciens (maisons lilloises), instanciées
		const lucBody = [], lucRoof = [], chim = [];
		for(const [[cx, cz, ang, L, D, eave = .25], H, rh, i] of oldRoofs){
			const r = mulberry32(i*977 + 5), ux = Math.cos(ang), uz = Math.sin(ang), wx = -uz, wz = ux, D2 = D/2;
			const top = H + rh;
			// cheminées : au faîtage, à un bout ou aux deux (murs mitoyens)
			for(const e of r() < .55 ? [-1, 1] : [r() < .5 ? -1 : 1]) chim.push([cx + ux*e*(L/2 - .3), top - .35, cz + uz*e*(L/2 - .3), ang]);
			// lucarnes : sur le pan qui regarde la rue la plus proche
			if(L < 1.8 || rh < 1) continue;
			const side = S.roadGap(cx + wx*(D2 + 2), cz + wz*(D2 + 2)).g < S.roadGap(cx - wx*(D2 + 2), cz - wz*(D2 + 2)).g ? 1 : -1;
			const n = Math.min(3, Math.max(1, Math.floor(L/2.3))), t = D2*.52, y = H + rh*(1 - t/D2) - .15;
			for(let k=0;k<n;k++){
				if(n > 1 && r() < .2) continue;
				const s = (k - (n - 1)/2)*(L/n);
				lucBody.push([cx + ux*s + wx*t*side, y, cz + uz*s + wz*t*side, ang + (side > 0 ? 0 : Math.PI)]);
			}
		}
		const dO = new THREE.Object3D();
		const inst = (geo, mat, list, sc) => {
			const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
			list.forEach(([x, y, z, a], k) => { dO.position.set(x, y, z); dO.rotation.set(0, -a, 0); dO.scale.set(...sc); dO.updateMatrix(); m.setMatrixAt(k, dO.matrix); });
			m.count = list.length; m.castShadow = m.receiveShadow = true; scene.add(m); return m;
		};
		// lucarne : façade claire avec sa fenêtre (repère local : x le long du faîtage, z vers la rue)
		const lb = new THREE.BoxGeometry(.85, .95, 1).translate(0, .47, -.1);
		const lw = new THREE.BoxGeometry(.5, .6, .04).translate(0, .45, .41);
		const lr = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-.55, 0), new THREE.Vector2(.55, 0), new THREE.Vector2(0, .5)]), { depth:1.15, bevelEnabled:false }).translate(0, .93, -.67);
		const white = g => { g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(1), 3)); return g; };
		inst(lb, std("#ece4d4"), lucBody, [1, 1, 1]);
		inst(lw, std("#3e4c5e", { roughness:.3 }), lucBody, [1, 1, 1]);
		inst(white(lr), roofMats[0], lucBody, [1, 1, 1]);
		inst(new THREE.BoxGeometry(.55, 1.25, .95).translate(0, .62, 0), std("#7d3f2f"), chim, [1, 1, 1]);
		inst(new THREE.BoxGeometry(.7, .12, 1.1).translate(0, 1.3, 0), std("#cfc5b5"), chim, [1, 1, 1]);
		out.stats.dormers = lucBody.length; out.stats.chimneys = chim.length;
	}
	roofKit(extras, scene);
	function roofKit(extras, parent){
		// blocs techniques et petites verrières, instanciés
		const unit = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0,.5,0), std("#b9b6b0"), extras.length);
		const sky = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0,.5,0), std("#9fc3cf", { roughness:.2, metalness:.3 }), extras.length);
		const d = new THREE.Object3D(); let nu = 0, ns = 0;
		for(const [x, H, z, kind, r] of extras){
			d.position.set(x, H, z); d.rotation.set(0, r*Math.PI, 0);
			if(kind){ d.scale.set(2.2, .35, 1.4); d.updateMatrix(); sky.setMatrixAt(ns++, d.matrix); }
			else { d.scale.set(.9 + r*.8, .7 + r*.5, .8 + r*.6); d.updateMatrix(); unit.setMatrixAt(nu++, d.matrix); }
		}
		unit.count = nu; sky.count = ns;
		unit.castShadow = true; unit.receiveShadow = true;
		parent.add(unit, sky);
	}
	// ces formes n'ont pas de teinte par sommet : on leur en donne une neutre (matériaux en vertexColors)
	const white = g => { g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(1), 3)); return g; };
	for(const [x,z,H] of spires){
		const s = new THREE.Mesh(white(new THREE.ConeGeometry(1.6, 13, 8).translate(0,6.5,0)), roofMats[0]);
		s.position.set(x, H, z); s.castShadow = true; scene.add(s);
		const b = new THREE.Mesh(white(new THREE.BoxGeometry(3.2, 4, 3.2).translate(0,2,0)), houseMats[0]);
		b.position.set(x, H - 1, z); b.castShadow = true; scene.add(b);
	}

	/* ---------- rues & trottoirs ---------- */
	/* Les couches du sol se recouvrent (pelouses, terrains, trottoirs, rues, eau) à quelques centimètres d'écart :
	   de loin, la carte graphique ne sait plus laquelle est devant et elles « scintillent ». On leur donne un ordre
	   explicite par décalage de profondeur, du dessous vers le dessus : quai, eau, trottoir, pelouse, terrain, rue, piéton (le sol est encore dessous). */
	const layer = (m, k) => { m.polygonOffset = true; m.polygonOffsetFactor = k; m.polygonOffsetUnits = k*2; return m; };
	const roadM = layer(std("#57525c", { flatShading:false, side:THREE.DoubleSide }), -1);
	const pedM = layer(std("#c9b9a1", { flatShading:false, side:THREE.DoubleSide }), -2);
	const walkM = layer(std("#cbc1b2", { flatShading:false, side:THREE.DoubleSide }), 2);
	out.ground.road = roadM; out.ground.ped = pedM; out.ground.walk = walkM;
	const curbM = std("#bdb2a3", { flatShading:false, side:THREE.DoubleSide });
	out.ground.walk = walkM;
	const BR = bucket(), BP = bucket(), BW = bucket();
	/* Coordonnées de rue pour les shaders (marquages, bordures) : u = position en travers (m, signée) + 1000 × la
	   demi-largeur en quarts de mètre ; v = distance au carrefour le plus proche (m), + 1000 si la rue n'en touche pas. */
	function ribbon(B, pts, w, y0, vAt = null, lift = null, tier = 0, dual = false){
		const hw = w/2, enc = 1000*Math.round(hw*4) + (dual ? 100 : 0);          // + 100 : une des deux chaussées d'un boulevard (pas de ligne médiane)
		const V = k => vAt ? vAt[k] : 1000, Y = k => y0 + tier + (lift ? lift[k] : 0);
		for(let i=0;i+3<pts.length;i+=2){
			const ax = pts[i], az = pts[i+1], bx = pts[i+2], bz = pts[i+3];
			const dx = bx-ax, dz = bz-az, l = Math.hypot(dx,dz); if(l < .01) continue;
			const nx = -dz/l*hw, nz = dx/l*hw, va = V(i/2), vb = V(i/2 + 1), par = (i/2 % 2)*.001, ya = Y(i/2) + par, yb = Y(i/2 + 1) + par;          // un tronçon sur deux un peu plus haut : dans un virage, l'ordre des deux est toujours le même
			const A = [ax+nx,ya,az+nz], Bq = [ax-nx,ya,az-nz], C = [bx-nx,yb,bz-nz], D = [bx+nx,yb,bz+nz];
			tri(B, A, Bq, C, [0,1,0], [enc + hw, va], [enc - hw, va], [enc - hw, vb]); tri(B, A, C, D, [0,1,0], [enc + hw, va], [enc - hw, vb], [enc + hw, vb]);
		}
		for(let i=0;i<pts.length;i+=2){
			// raccord rond entre deux tronçons : un peu plus bas (les tronçons passent devant) et sans marquage (v < 0)
			const cx = pts[i], cz = pts[i+1], n = 8, yc = Y(i/2) - .006, U0 = [enc, -1];
			for(let k=0;k<n;k++){
				const a0 = k/n*Math.PI*2, a1 = (k+1)/n*Math.PI*2;
				tri(B, [cx,yc,cz], [cx+Math.cos(a0)*hw,yc,cz+Math.sin(a0)*hw], [cx+Math.cos(a1)*hw,yc,cz+Math.sin(a1)*hw], [0,1,0], U0, U0, U0);
			}
		}
	}
	// carrefours : un bout de rue posé sur un nœud partagé avec une autre rue
	const nk = (x, z) => Math.round(x*2) + "," + Math.round(z*2);
	const deg = new Map();
	MAP.roads.forEach(([, , p], r) => { const seen = new Set(); for(let i=0;i<p.length;i+=2){ const k = nk(p[i], p[i+1]); if(seen.has(k)) continue; seen.add(k); deg.set(k, (deg.get(k) || 0) + 1); } });
	const bollards = [];
	/* Aux carrefours, les rubans de deux rues se recouvrent à la même hauteur : tout ce qui y diffère (passage piéton,
	   caniveau, bordure) clignoterait. On mesure donc, sommet par sommet, la distance au carrefour le plus proche
	   (bout de rue ou croisement en plein milieu) : à moins de 2,6 unités, ni marquage, ni caniveau, ni bordure, et les
	   deux enrobés, identiques (motifs calés sur le monde), peuvent se recouvrir sans que cela se voie. Les passages
	   piétons commencent au-delà de la rue croisée, et le sommet du carrefour est surélevé de quelques millimètres :
	   une rue qui débouche passe devant le caniveau de celle qu'elle rejoint.
	   v = distance au carrefour (passages piétons permis) ; 500 + distance (rue sans marquage) ; 1000 + abscisse (aucun carrefour). */
	// boulevards à deux chaussées : deux voies parallèles qui se touchent (OpenStreetMap en trace une par sens)
	const mids = MAP.roads.map(([w, , p]) => { const k = Math.max(0, Math.floor(p.length/4)*2 - 2); const dx = p[k+2] - p[k], dz = p[k+3] - p[k+1], l = Math.hypot(dx, dz) || 1; return [(p[k] + p[k+2])/2, (p[k+1] + p[k+3])/2, dx/l, dz/l, w]; });
	const dual = MAP.roads.map(([w, code, p], r) => code !== 1 && w >= 2.4 && MAP.roads.some(([w2, c2, q], r2) => {
		if(r2 === r || c2 === 1) return false;
		const [mx, mz, ux, uz] = mids[r];
		for(let i=0;i+3<q.length;i+=2){
			const dx = q[i+2] - q[i], dz = q[i+3] - q[i+1], l = Math.hypot(dx, dz) || 1;
			if(Math.abs(ux*dx/l + uz*dz/l) < .92) continue;
			if(segDist(mx, mz, q[i], q[i+1], q[i+2], q[i+3]) < (w + w2)/2*1.15) return true;
		}
		return false;
	}));
	MAP.roads.forEach(([w, code, pts0], ri) => {
		let pts = pts0, cum = [0];
		for(let i=0;i+3<pts.length;i+=2) cum.push(cum[cum.length-1] + Math.hypot(pts[i+2]-pts[i], pts[i+3]-pts[i+1]));
		const L = cum[cum.length-1];
		let J = [];
		for(let i=0;i<pts.length;i+=2) if((deg.get(nk(pts[i], pts[i+1])) || 0) > 1) J.push(cum[i/2]);
		J = J.filter((d, i) => i === 0 || d - J[i-1] > .01);
		// un sommet à mi-chemin entre deux carrefours : la distance au plus proche reste exacte entre les sommets
		for(let q=0; q+1<J.length; q++){
			const m = (J[q] + J[q+1])/2; let k = 1; while(k < cum.length-1 && cum[k] < m) k++;
			if(cum[k] - m > .05 && m - cum[k-1] > .05){
				const t = (m - cum[k-1])/(cum[k] - cum[k-1]), x = pts[2*k-2] + (pts[2*k] - pts[2*k-2])*t, z = pts[2*k-1] + (pts[2*k+1] - pts[2*k-1])*t;
				pts = [...pts.slice(0, 2*k), x, z, ...pts.slice(2*k)]; cum = [...cum.slice(0, k), m, ...cum.slice(k)];
			}
		}
		const jd = d => J.length ? Math.min(...J.map(j => Math.abs(d - j))) : 1e9;
		const marks = code !== 1 && w >= 2.4 && L > 9 && J.length > 0;
		const vAt = cum.map(d => !J.length ? 1000 + d : marks ? jd(d) : 500 + jd(d));
		// chaque rue a son étage (2 mm × 0…4) : deux voies parallèles qui se recouvrent (boulevards à deux chaussées) ne se disputent plus les pixels
		const lift = cum.map(d => jd(d) < .01 ? .012 : 0), tier = (ri % 5)*.002;
		ribbon(BW, pts, w + 2.6, .035, vAt, lift, tier);
		ribbon(code === 1 ? BP : BR, pts, w, code === 1 ? .105 : .07, vAt, lift, tier, dual[ri]);
		// potelets de part et d'autre de chaque passage piéton, sur le trottoir
		if(marks){
			const walkAlong = d => { let k = 1; while(k < cum.length-1 && cum[k] < d) k++; const a = 2*k-2, t = Math.min(1, Math.max(0, (d - cum[k-1])/((cum[k] - cum[k-1]) || 1)));
				const ax = pts[a], az = pts[a+1], bx = pts[a+2], bz = pts[a+3], l = Math.hypot(bx-ax, bz-az) || 1; return [ax + (bx-ax)*t, az + (bz-az)*t, -(bz-az)/l, (bx-ax)/l]; };
			for(const j of J) for(const dir of [1, -1]) for(const dv of [2.45, 4.65]){
				const d = j + dir*dv; if(d < 0 || d > L || jd(d) < dv - .01) continue;          // passage d'un autre carrefour : on n'en pose pas deux fois
				const [cx, cz, nx, nz] = walkAlong(d);
				for(const sd of [1, -1]){ const x = cx + nx*sd*(w/2 + .2), z = cz + nz*sd*(w/2 + .2);
					if(!S.inBuilding(x, z, .25) && S.roadGap(x, z).g > .2 && !S.inHand(x, z) && bollards.every(([a, b]) => Math.hypot(a - x, b - z) > .5)) bollards.push([x, z]); }
			}
		}
	});
	// lampadaires : d'abord ceux d'OpenStreetMap, à leur vraie place ; la règle comble ensuite les rues sans relevé
	if(opts.mobilier && opts.mobilier.lampadaire){
		const L = opts.mobilier.lampadaire;
		for(let i=0;i<L.length;i+=2){
			const x = L[i], z = L[i+1];
			if(S.inBuilding(x, z, .3) || S.inWater(x, z) || S.inHand(x, z) || S.roadGap(x, z).g < .3) continue;
			if(out.lampSpots.every(([a, b]) => Math.hypot(a - x, b - z) > 3)) out.lampSpots.push([x, z]);
		}
		out.stats.lampadairesOsm = out.lampSpots.length;
	}
	placeLamps(MAP, out.lampSpots);
	for(const [B, m, y] of [[BW, walkM], [BR, roadM], [BP, pedM]]){ if(!B.pos.length) continue; const me = new THREE.Mesh(toGeo(B), m); me.receiveShadow = true; scene.add(me); }
	streetShaders(roadM, pedM, walkM);
	out.stats.furniture = streetFurniture(MAP, scene, S, opts.mobilier);
	if(opts.mobilier){ const r = osmFurniture(MAP, scene, S, opts.mobilier); out.stats.osm = r.stats; }
	if(bollards.length){
		const bm = new THREE.InstancedMesh(new THREE.CylinderGeometry(.03, .04, .42, 6).translate(0, .21, 0), std("#2d2f35", { roughness:.5 }), bollards.length);
		const d = new THREE.Object3D();
		bollards.forEach(([x, z], i) => { d.position.set(x, 0, z); d.updateMatrix(); bm.setMatrixAt(i, d.matrix); });
		bm.castShadow = true; bm.receiveShadow = true; scene.add(bm);
	}
	out.stats.bollards = bollards.length;

	/* ---------- espaces verts ---------- */
	const lawnM = layer(std("#9cb257", { flatShading:false, side:THREE.DoubleSide }), 1); out.ground.lawn = lawnM;
	const pitchM = layer(std("#6fa35a", { flatShading:false, side:THREE.DoubleSide }), 0);
	const BL = bucket(), BPi = bucket();
	const rnd = mulberry32(42);
	for(const [code, flat] of MAP.greens){
		let p = ring(flat); if(p.length < 3) continue;
		capTris(code === 1 ? BPi : BL, p, code === 1 ? .062 : .05, () => [0,0]);
		const A = Math.abs(signedArea(p));
		const xs = p.map(q => q[0]), zs = p.map(q => q[1]);
		const n = code === 2 ? Math.round(A/14) : Math.round(A/40);
		for(let k=0, tries=0; k<n && tries<n*8; tries++){
			const x = Math.min(...xs) + rnd()*(Math.max(...xs)-Math.min(...xs)), z = Math.min(...zs) + rnd()*(Math.max(...zs)-Math.min(...zs));
			if(!pointInPoly(x, z, p)) continue;
			out.parkTrees.push({ x, z, k: rnd() < .25 ? "c" : "d", s:.7 + rnd()*.5 });
			k++;
		}
	}
	const citRing = MAP.citadel ? ring(MAP.citadel.outline) : null, wPolys = (MAP.water || []).map(ring);
	for(const [far, flat] of MAP.parks){
		const p = ring(flat);
		capTris(BL, p, .04, () => [0,0]);
		const A = Math.abs(signedArea(p)), xs = p.map(q => q[0]), zs = p.map(q => q[1]);
		// le Bois de Boulogne est une vraie forêt (photo IGN) : bien plus dense que les jardins ; ni dans l'eau, ni dans la Citadelle (elle a sa forêt)
		const bois = far === "Bois de Boulogne", n = bois ? Math.min(1100, Math.round(A/4.5)) : Math.min(260, Math.round(A/22));
		for(let k=0, tries=0; k<n && tries<n*6; tries++){
			const x = Math.min(...xs) + rnd()*(Math.max(...xs)-Math.min(...xs)), z = Math.min(...zs) + rnd()*(Math.max(...zs)-Math.min(...zs));
			if(!pointInPoly(x, z, p)) continue;
			if(bois && (citRing && pointInPoly(x, z, citRing) || wPolys.some(w => pointInPoly(x, z, w)) || S.inWater(x, z))) continue;
			out.parkTrees.push({ x, z, k: rnd() < .35 ? "c" : "d", s:.8 + rnd()*.6 });
			k++;
		}
	}
	for(const [B, m] of [[BL, lawnM], [BPi, pitchM]]){ if(!B.pos.length) continue; const me = new THREE.Mesh(toGeo(B), m); me.receiveShadow = true; scene.add(me); }

	/* ---------- la Deûle ---------- */
	const waterM = layer(std("#6e9aa4", { roughness:.07, metalness:.18, envMapIntensity:1.45, flatShading:false, side:THREE.DoubleSide }), 4);          // très lisse : le ciel, le soleil et la lune s'y reflètent
	const quayM = layer(std("#cbbfae", { flatShading:false, side:THREE.DoubleSide }), 5);          // sous l'eau (le quai est plus large que le plan d'eau)
	out.ground.water = waterM;
	const BQ = bucket(), BWa = bucket();
	for(const pts of MAP.canals){ ribbon(BQ, pts, 10.5, .025); ribbon(BWa, pts, 8, .045); }
	for(const f of MAP.water || []) capTris(BWa, ring(f), .02, () => [0,0]);      // rivière en surfaces (la Deûle large)
	for(const [B, m] of [[BQ, quayM], [BWa, waterM]]){ if(!B.pos.length) continue; const me = new THREE.Mesh(toGeo(B), m); me.receiveShadow = true; scene.add(me); }

	/* arbres d'alignement */
	for(let i=0;i<MAP.trees.length;i+=2) out.trees.push({ x:MAP.trees[i], z:MAP.trees[i+1], k:"d", s:.85 + rnd()*.3 });
	/* Boulevard Vauban : sur la photo IGN, une voûte continue de grands platanes sur plusieurs rangées (calage, nov. 2026) ;
	   deux rangées de plus de chaque côté de chaque chaussée, là où il y a la place (ni chaussée, ni bâtiment, ni arbre trop près). */
	{
		const bv = (MAP.streets || []).indexOf("Boulevard Vauban");
		// les arbres déjà relevés sur la photo le long du boulevard deviennent de grands platanes : leurs houppiers se rejoignent
		const segs = []; if(bv >= 0) for(const [w, , p, ni] of MAP.roads) if(ni === bv) for(let i=0;i+3<p.length;i+=2) segs.push([w, p[i], p[i+1], p[i+2], p[i+3]]);
		for(const t of out.trees) if(segs.some(([w, ax, az, bx, bz]) => segDist(t.x, t.z, ax, az, bx, bz) < w/2 + 4.5)) t.s = 1.45 + rnd()*.25;
		if(bv >= 0) for(const [w, code, p, ni] of MAP.roads){
			if(ni !== bv) continue;
			for(let i=0;i+3<p.length;i+=2){
				const ax = p[i], az = p[i+1], bx = p[i+2], bz = p[i+3], l = Math.hypot(bx-ax, bz-az); if(l < 1) continue;
				const tx = (bx-ax)/l, tz = (bz-az)/l;
				for(let t = 1.6; t < l; t += 3.2) for(const sd of [1, -1]) for(const off of [w/2 + 1.15, w/2 + 3.1]){
					const x = ax + tx*t - tz*off*sd, z = az + tz*t + tx*off*sd;
					if(S.inBuilding(x, z, 1) || S.roadGap(x, z).g < .5 || S.inHand(x, z)) continue;
					if(out.trees.some(q => Math.abs(q.x - x) < 1.7 && Math.abs(q.z - z) < 1.7)) continue;
					out.trees.push({ x, z, k:"d", s:1.45 + rnd()*.25 });
				}
			}
		}
	}
	out.trees = settleTrees(MAP, out.trees); out.parkTrees = settleTrees(MAP, out.parkTrees);

	/* saisons & nuit */
	out.setSeason = S => {
		for(const m of out.roofs) m.color.set(S.snowy ? "#dfe6ee" : m.userData.base);
		for(const m of out.flats) m.color.set(S.snowy ? "#e6ebf1" : m.userData.base);
		lawnM.color.set(S.lawn); pitchM.color.set(S.snowy ? "#e9eff7" : "#6fa35a");
		walkM.color.set(S.snowy ? "#e3e7ee" : "#cbc1b2");
	};
	/* night : booléen, ou de 0 (jour) à 1 (nuit) pendant une transition : les fenêtres s'allument une à une */
	const waterDay = new THREE.Color("#6e9aa4"), waterNight = new THREE.Color("#2c3f5c");
	out.setNight = night => {
		const k = +night; out.nightU.value = k;
		for(const m of out.walls) m.emissiveIntensity = k > 0 ? 1 : 0;
		glassRoof.emissiveIntensity = .8*k;
		waterM.color.lerpColors(waterDay, waterNight, k);
	};
	return out;
}
