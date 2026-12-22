"""
Prépare l'extension WordPress du campus.

1. Écrit formations.json à la racine du site (lu par l'extension pour le bloc, les liens et les plaquettes)
   et contenu-base.json (textes de départ de l'onglet Contenus), avec leur copie de secours dans l'extension,
   à partir de js/data.js, js/details.js et index.html (base.mjs).
2. Fabrique tools/wordpress/campus-fges.zip, à téléverser dans WordPress (Extensions → Ajouter → Téléverser).

Usage : python tools/wordpress/build.py   (Node.js nécessaire)
"""
import json, subprocess, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PLUGIN = ROOT / "tools" / "wordpress" / "campus-fges"
def lire():
    r = subprocess.run(["node", str(ROOT / "tools" / "wordpress" / "base.mjs")], capture_output=True, text=True, encoding="utf-8", check=True)
    return json.loads(r.stdout)

if __name__ == "__main__":
    data = lire()
    for nom, d in (("formations.json", data["formations"]), ("contenu-base.json", data["base"])):
        for p in (ROOT / nom, PLUGIN / nom):
            p.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
    z = ROOT / "tools" / "wordpress" / "campus-fges.zip"
    with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED) as zf:
        for f in sorted(PLUGIN.rglob("*")):
            if f.is_file(): zf.write(f, "campus-fges/" + f.relative_to(PLUGIN).as_posix())
    n = len(data["formations"]["formations"])
    print(f"formations.json et contenu-base.json : {n} formations · {z.relative_to(ROOT)} prêt")
