#!/usr/bin/env python3
"""
Assemble les captures en calques en fichiers OpenRaster (.ora), que Krita
ouvre avec tous leurs calques (Fichier › Ouvrir, puis Enregistrer en .kra).

Lit  captures/calques/<écran>/{complet,formes,textes,images}.png + fond.txt
Écrit captures/krita/<écran>.ora  et  captures/png/<écran>.png (l'image à plat)

    python3 "Dessins et graphismes/calques-vers-krita.py"

Puis, pour des .kra natifs (Krita en flatpak) :
    for f in captures/krita/*.ora; do
      flatpak run org.kde.krita --export --export-filename "$PWD/${f%.ora}.kra" "$PWD/$f"
    done
"""
import io
import re
import shutil
import zipfile
from pathlib import Path

from PIL import Image

ICI = Path(__file__).resolve().parent
SOURCE = ICI / "captures" / "calques"
KRITA = ICI / "captures" / "krita"
PLAT = ICI / "captures" / "png"


def png(image: Image.Image) -> bytes:
    tampon = io.BytesIO()
    image.save(tampon, "PNG", optimize=True)
    return tampon.getvalue()


def couleur(texte: str) -> tuple[int, int, int, int]:
    valeurs = [int(float(v)) for v in re.findall(r"[\d.]+", texte)[:3]]
    return (*valeurs, 255) if len(valeurs) == 3 else (26, 14, 46, 255)


def calque(nom: str, fichier: str, visible: bool = True, opacite: float = 1.0) -> str:
    return (
        f'<layer name="{nom}" src="data/{fichier}" x="0" y="0" '
        f'opacity="{opacite}" visibility="{"visible" if visible else "hidden"}" composite-op="svg:src-over"/>'
    )


def assembler(dossier: Path) -> None:
    complet = Image.open(dossier / "complet.png").convert("RGBA")
    w, h = complet.size
    fond = Image.new("RGBA", (w, h), couleur((dossier / "fond.txt").read_text()))
    vide = Image.new("RGBA", (w, h), (0, 0, 0, 0))

    fichiers = {
        "complet.png": png(complet),
        "fond.png": png(fond),
        "vide.png": png(vide),
        **{f"{n}.png": (dossier / f"{n}.png").read_bytes() for n in ("formes", "textes", "images")},
    }
    # De haut en bas, comme dans le panneau des calques de Krita.
    pile = f"""<?xml version="1.0" encoding="UTF-8"?>
<image version="0.0.5" w="{w}" h="{h}" xres="144" yres="144">
 <stack>
  {calque("✏️ Tes dessins", "vide.png")}
  {calque("📝 Annotations", "vide.png")}
  <stack name="Le jeu" opacity="1.0" visibility="visible" composite-op="svg:src-over">
   {calque("Textes et icônes", "textes.png")}
   {calque("Images", "images.png")}
   {calque("Cases et boutons", "formes.png")}
   {calque("Fond", "fond.png")}
  </stack>
  {calque("Capture d'origine (référence)", "complet.png", visible=False)}
 </stack>
</image>
"""
    vignette = complet.copy()
    vignette.thumbnail((256, 256))

    KRITA.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(KRITA / f"{dossier.name}.ora", "w", zipfile.ZIP_DEFLATED) as ora:
        # Le type doit venir en premier, et sans compression.
        ora.writestr(zipfile.ZipInfo("mimetype"), "image/openraster", compress_type=zipfile.ZIP_STORED)
        ora.writestr("stack.xml", pile)
        for nom, contenu in fichiers.items():
            ora.writestr(f"data/{nom}", contenu)
        ora.writestr("Thumbnails/thumbnail.png", png(vignette))
        ora.writestr("mergedimage.png", fichiers["complet.png"])

    PLAT.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(dossier / "complet.png", PLAT / f"{dossier.name}.png")


if __name__ == "__main__":
    ecrans = sorted(d for d in SOURCE.iterdir() if (d / "complet.png").exists())
    for d in ecrans:
        assembler(d)
        print("✓", d.name)
    print(f"{len(ecrans)} fichiers .ora dans {KRITA}")
