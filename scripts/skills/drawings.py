"""Dessins des compétences : assets/skills/NN-nom.png -> public/skills/nom.webp

Encre noire sur fond transparent (l'alpha est l'encre), recadrée au même carré pour
tous (même échelle), centrée sur le sujet. Pillow suffit, par exemple avec
l'environnement de la fleur (pnpm flower:setup) :
    scripts/flower/.venv/bin/python scripts/skills/drawings.py
"""

from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[2]
SIDE = 880  # côté du cadre, dans les sources de 1080 px : contient le plus large (le nœud)

out_dir = ROOT / "public" / "skills"
out_dir.mkdir(parents=True, exist_ok=True)

for source in sorted((ROOT / "assets" / "skills").glob("*.png")):
    ink = ImageOps.invert(Image.open(source).convert("L"))
    left, top, right, bottom = ink.point(lambda v: 255 if v > 127 else 0).getbbox()
    x, y = (left + right - SIDE) // 2, (top + bottom - SIDE) // 2
    ink = ink.crop((x, y, x + SIDE, y + SIDE))
    drawing = Image.new("RGBA", (SIDE, SIDE), (0, 0, 0, 0))
    drawing.putalpha(ink)
    target = out_dir / f"{source.stem.split('-', 1)[1]}.webp"
    drawing.save(target, quality=80, alpha_quality=90, method=6)
    print(target.relative_to(ROOT), f"{target.stat().st_size / 1024:.0f} Ko")
