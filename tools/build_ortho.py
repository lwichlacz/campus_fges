"""Photo aérienne plaquée sur les toits et le sol du quartier (phase 2 du réalisme).

Source : orthophotographies de la Métropole Européenne de Lille (Licence Ouverte 2.0), service WMS
https://mel-geoserver.lillemetropole.fr/geoserver/Raster/wms ; par défaut l'orthophoto 2016 « sans dévers »
(vraie orthophoto, 7 cm/px : les toits ne penchent pas, ils tombent pile sur les emprises).

La photo est rééchantillonnée sur la grille du jeu (unités du jeu, axe du boulevard Vauban, compression du
lointain : le repère tools/osm/repere.json écrit par build_map.py), comme img/sol.png. Au navigateur, il n'y a
donc plus qu'une projection plane, sans couture ni calcul de coordonnées.

Sorties :
  img/ortho/zone.webp   toute la zone à l'échelle réelle, 4 px par unité du jeu (≈ 62 cm/px)
  img/ortho/coeur.webp  le cœur du campus, 12 px par unité (≈ 21 cm/px)
  js/ortho.js           l'emprise de chaque image (unités du jeu)
Le canal alpha vaut 0 hors de la zone (le jeu garde alors son sol et ses toits dessinés), avec un fondu de 6 m.

Usage :  python tools/build_ortho.py [couche WMS]      (téléchargements gardés dans tools/osm/mel_*.jpg)
"""
import io, json, math, sys, urllib.request
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OSM = ROOT / "tools" / "osm"
WMS = "https://mel-geoserver.lillemetropole.fr/geoserver/Raster/wms"
LAYER = sys.argv[1] if len(sys.argv) > 1 else "2016_trueorthomel_7cm"
R = json.loads((OSM / "repere.json").read_text(encoding="utf-8"))
LAT0, LON0, K, S, FAR, OZ, CORE, R0 = (R[k] for k in ("LAT0", "LON0", "K", "S", "FAR", "OZ", "CORE", "R0"))
HAC, ux, uz, vx, vz, ZR = R["HAC"], R["ux"], R["uz"], R["vx"], R["vz"], np.array(R["ZR"])

def zr(dx, dz):
    a = np.mod(np.arctan2(dz, dx), 2*math.pi); f = a/(2*math.pi)*720; i = f.astype(int) % 720
    return ZR[i] + (ZR[(i + 1) % 720] - ZR[i])*(f - np.floor(f))

def ginv(gx, gz):
    """unités du jeu -> mètres (repère OSM), en défaisant la compression du lointain (même calcul que build_map.Ginv)"""
    dx, dz = (gx*ux + (gz - OZ)*vx)/S, (gx*uz + (gz - OZ)*vz)/S
    d = np.hypot(dx, dz); r = zr(dx, dz); R0d = r - (CORE - R0)
    f = np.where(d > R0d, (R0d + (d - R0d)/FAR)/np.maximum(d, 1e-6), 1.0)
    dx, dz = dx*f, dz*f
    return HAC[0] + dx, HAC[1] + dz, np.hypot(dx, dz) - r          # dernier : distance (m) au bord de la zone, < 0 dedans

def fetch(box, w, h, name):
    """image WMS (EPSG:4326) gardée en cache ; box = lat min, lon min, lat max, lon max"""
    out = OSM / f"mel_{LAYER}_{name}.jpg"
    if not out.exists():
        tiles, T = [], 2000          # le serveur refuse les très grandes images : par carreaux
        nx, ny = math.ceil(w/T), math.ceil(h/T)
        img = Image.new("RGB", (w, h))
        for j in range(ny):
            for i in range(nx):
                x0, x1 = i*w//nx, (i + 1)*w//nx; y0, y1 = j*h//ny, (j + 1)*h//ny
                lon0 = box[1] + (box[3] - box[1])*x0/w; lon1 = box[1] + (box[3] - box[1])*x1/w
                lat1 = box[2] - (box[2] - box[0])*y0/h; lat0 = box[2] - (box[2] - box[0])*y1/h
                url = (f"{WMS}?service=WMS&version=1.3.0&request=GetMap&layers={LAYER}&styles=&crs=EPSG:4326"
                       f"&bbox={lat0},{lon0},{lat1},{lon1}&width={x1 - x0}&height={y1 - y0}&format=image/jpeg")
                with urllib.request.urlopen(url, timeout=180) as r:
                    img.paste(Image.open(io.BytesIO(r.read())).convert("RGB"), (x0, y0))
                print(f"  carreau {i + 1},{j + 1} / {nx}×{ny}")
        img.save(out, quality=92)
    return np.asarray(Image.open(out).convert("RGB"), dtype=np.float32)

def bake(name, gbox, ppu, mpp):
    """gbox : x0, z0, largeur, hauteur en unités du jeu ; ppu : pixels par unité ; mpp : mètres par pixel de la source"""
    X0, Z0, W, H = gbox
    w, h = round(W*ppu), round(H*ppu)
    gx, gz = np.meshgrid(X0 + (np.arange(w) + .5)/ppu, Z0 + (np.arange(h) + .5)/ppu)
    mx, mz, edge = ginv(gx, gz)
    lat, lon = LAT0 - mz/110540, LON0 + mx/K
    m = 15/110540          # marge de la source : 15 m
    box = (lat.min() - m, lon.min() - m*1.6, lat.max() + m, lon.max() + m*1.6)
    sw = round((box[3] - box[1])*K/mpp); sh = round((box[2] - box[0])*110540/mpp)
    print(f"{name} : {w}×{h} px ; source {LAYER} {sw}×{sh} px à {mpp} m/px")
    src = fetch(box, sw, sh, f"{name}_{mpp}")
    # bilinéaire
    px = (lon - box[1])/(box[3] - box[1])*sw - .5; py = (box[2] - lat)/(box[2] - box[0])*sh - .5
    x0 = np.clip(np.floor(px).astype(int), 0, sw - 2); y0 = np.clip(np.floor(py).astype(int), 0, sh - 2)
    fx = np.clip(px - x0, 0, 1)[..., None]; fy = np.clip(py - y0, 0, 1)[..., None]
    c = (src[y0, x0]*(1 - fx)*(1 - fy) + src[y0, x0 + 1]*fx*(1 - fy) + src[y0 + 1, x0]*(1 - fx)*fy + src[y0 + 1, x0 + 1]*fx*fy)
    a = np.clip((-edge)/6, 0, 1)*255          # fondu de 6 m au bord de la zone
    rgba = np.dstack([c, a]).round().astype(np.uint8)
    (ROOT / "img" / "ortho").mkdir(parents=True, exist_ok=True)
    out = ROOT / "img" / "ortho" / f"{name}.webp"
    Image.fromarray(rgba, "RGBA").save(out, "WEBP", quality=72, method=6, alpha_quality=40)
    print(f"  -> {out.relative_to(ROOT)} {out.stat().st_size//1024} Ko")
    return [X0, Z0, W, H]

zone = R["sol"] or [-389, -228, 525, 360]          # même emprise que img/sol.png
CORE_BOX = [-90, -75, 170, 140]                     # cœur du campus : Hôtel Académique, Falise, Rizomm, BU, ISA, Maison de l'étudiant
boxes = { "zone":bake("zone", zone, 4, .5), "coeur":bake("coeur", CORE_BOX, 12, .2) }
(ROOT / "js" / "ortho.js").write_text(
    "/* Emprises (unités du jeu : x0, z0, largeur, hauteur) des photos aériennes plaquées sur les toits et le sol,\n"
    "   générées par tools/build_ortho.py. Photo : © Métropole Européenne de Lille, " + LAYER + ", Licence Ouverte 2.0. */\n"
    "export const ORTHO = " + json.dumps({ "layer":LAYER, **boxes }) + ";\n", encoding="utf-8")
print("js/ortho.js écrit")
