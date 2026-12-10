"""Mobilier urbain réel du quartier (phase 3 du réalisme), d'après OpenStreetMap (ODbL).

Entrée : tools/osm/osm_mobilier.json, requête Overpass (bancs, poubelles, conteneurs de tri, arceaux à vélos,
lampadaires, feux, arrêts de bus, potelets, murs, clôtures, haies) sur la boîte 50.6230,3.0300,50.6380,3.0540 :

  [out:json][timeout:120];(
    node["amenity"~"^(bench|waste_basket|recycling|bicycle_parking|waste_disposal)$"](bbox);
    node["barrier"~"^(bollard|gate|lift_gate|block)$"](bbox);
    way["barrier"~"^(fence|wall|hedge|guard_rail)$"](bbox);
    node["highway"~"^(street_lamp|bus_stop|traffic_signals)$"](bbox);
    way["amenity"="parking"](bbox););
  out geom tags;

Les points sont passés dans le repère du jeu (tools/osm/repere.json, écrit par build_map.py) ; seul ce qui tombe
dans la zone à l'échelle réelle est gardé (au-delà, le quartier est comprimé et vu de loin).
Sortie : js/mobilier.js (MOBILIER), lu par buildCity (js/city.js).

Usage :  python tools/build_mobilier.py
"""
import json, math
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OSM = ROOT / "tools" / "osm"
R = json.loads((OSM / "repere.json").read_text(encoding="utf-8"))
LAT0, LON0, K, S, FAR, OZ, CORE, R0 = (R[k] for k in ("LAT0", "LON0", "K", "S", "FAR", "OZ", "CORE", "R0"))
HAC, ux, uz, vx, vz, ZR = R["HAC"], R["ux"], R["uz"], R["vx"], R["vz"], R["ZR"]

def zr(dx, dz):
    a = math.atan2(dz, dx) % math.tau; f = a/math.tau*720; i = int(f) % 720
    return ZR[i] + (ZR[(i + 1) % 720] - ZR[i])*(f - int(f))

def G(lat, lon, margin=-3):
    """lat/lon -> unités du jeu ; None hors de la zone à l'échelle réelle (marge en mètres, négative = à l'intérieur)"""
    x, z = (lon - LON0)*K, -(lat - LAT0)*110540
    dx, dz = x - HAC[0], z - HAC[1]
    if math.hypot(dx, dz) > zr(dx, dz) + margin: return None
    return (round(S*(dx*ux + dz*uz), 2), round(S*(dx*vx + dz*vz) + OZ, 2))

E = json.loads((OSM / "osm_mobilier.json").read_text(encoding="utf-8"))["elements"]
KIND = { ("amenity", "bench"):"banc", ("amenity", "waste_basket"):"poubelle", ("amenity", "waste_disposal"):"poubelle",
         ("amenity", "recycling"):"tri", ("amenity", "bicycle_parking"):"arceau", ("highway", "street_lamp"):"lampadaire",
         ("highway", "traffic_signals"):"feu", ("highway", "bus_stop"):"arret", ("barrier", "bollard"):"potelet",
         ("barrier", "block"):"potelet" }
LINE = { "fence":"cloture", "guard_rail":"cloture", "wall":"mur", "hedge":"haie" }
out = { k:[] for k in set(KIND.values()) | set(LINE.values()) }
for e in E:
    t = e.get("tags", {})
    if e["type"] == "node":
        k = next((v for (a, b), v in KIND.items() if t.get(a) == b), None)
        if not k: continue
        if k == "tri" and t.get("recycling_type") == "centre": continue
        g = G(e["lat"], e["lon"])
        if g: out[k] += g
    elif e["type"] == "way" and t.get("barrier") in LINE:
        pts = [G(p["lat"], p["lon"], 0) for p in e.get("geometry", [])]
        # on coupe la ligne là où elle sort de la zone
        run = []
        for p in pts + [None]:
            if p: run += p
            else:
                if len(run) >= 4: out[LINE[t["barrier"]]].append(run)
                run = []
js = ("/* Mobilier urbain réel (OpenStreetMap, ODbL), en unités du jeu, généré par tools/build_mobilier.py.\n"
      "   Points : x, z à la suite ; lignes (clôtures, murs, haies) : une liste de x, z par tracé. */\n"
      "export const MOBILIER = " + json.dumps(out, separators=(",", ":")) + ";\n")
(ROOT / "js" / "mobilier.js").write_text(js, encoding="utf-8")
print({ k:(len(v)//2 if v and not isinstance(v[0], list) else len(v)) for k, v in out.items() }, round(len(js)/1024), "Ko")
