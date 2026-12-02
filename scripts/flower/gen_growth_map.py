"""Génère la carte de tracé de la fleur du hero : les traits se dessinent un par un.

1. Le dessin est découpé en traits (watershed sur la distance à l'encre : les grosses
   taches sont coupées en pétales, les traits fins en tronçons).
2. Chaque trait est classé « branche » (tige, feuille, trait fin) ou « pétale » (tache
   large et ramassée). Toutes les branches sont tracées d'abord, depuis la base des
   tiges ; les pétales ne commencent qu'une fois la dernière branche finie, fleur par
   fleur, en tournant autour du cœur.
3. Chaque trait est tracé de son point de départ (côté base ou côté cœur) jusqu'à sa
   pointe, à vitesse de pinceau constante : sa durée dépend de sa longueur.
4. Les petites taches (éclaboussures, points) apparaissent quand le pinceau passe à côté.

Entrée : assets/flower/source.webp (dessin noir sur fond blanc)
Sorties (recadrées sur le dessin + marge) :
- public/flower/ink.png    : le dessin en noir sur transparent (texture + niveau Statique)
- public/flower/growth.png : moment où chaque pixel est tracé, 16 bits (R = octet fort, G = faible)
- src/data/flower.json     : dimensions et nombre de traits
- scripts/flower/strokes-preview.png : aperçu des traits et de leur ordre (non versionné)

Usage (depuis la racine du repo) :
  pnpm flower:setup   # une fois : crée scripts/flower/.venv avec les dépendances
  pnpm flower:map
"""

import json
import math
import os

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from skimage.feature import peak_local_max
from skimage.graph import MCP_Geometric
from skimage.segmentation import watershed

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(ROOT, "assets/flower/source.webp")
OUT_INK = os.path.join(ROOT, "public/flower/ink.png")
OUT_GROWTH = os.path.join(ROOT, "public/flower/growth.png")
OUT_PARAMS = os.path.join(ROOT, "src/data/flower.json")
OUT_PREVIEW = os.path.join(ROOT, "scripts/flower/strokes-preview.png")

# --- Réglages (coordonnées en pixels de l'image source 1125 × 2000) ---------------

MARGIN = 40  # marge autour du dessin
INK_THRESHOLD = 0.35  # opacité à partir de laquelle un pixel compte comme de l'encre

# Bases des tiges : le tracé des tiges part d'ici
STEM_BASES = [(785, 1188), (605, 1562)]

# Fleurs, dans l'ordre où leurs pétales sont dessinés (après toutes les branches).
# Un trait peut être un pétale si son centre est à moins de `radius` du cœur
# (et au-dessus de `y_max` si précisé : en dessous, ce sont des tiges).
FLOWERS = [
    {"name": "bas", "center": (548, 1392), "radius": 250, "y_max": 1490},
    {"name": "haut", "center": (722, 693), "radius": 175},
    {"name": "gauche", "center": (425, 915), "radius": 190},
]

# Classement branche / pétale (un trait hors des fleurs est toujours une branche)
BRANCH_MAX_WIDTH = 9  # demi-épaisseur max (px) : en dessous, c'est une branche
BRANCH_MIN_ELONGATION = 8  # longueur / demi-épaisseur : au-dessus, c'est une branche (feuille)
BRANCH_MIN_LENGTH = 60  # dans une fleur, un trait fin plus court (point, étamine) va avec les pétales

PEAK_MIN_DISTANCE = 20  # espacement des germes du découpage : plus petit = traits plus courts
MIN_STROKE_AREA = 80  # en px : en dessous, c'est une tache qui suit le pinceau voisin
SPEED_EXPONENT = 0.8  # durée ∝ longueur^exposant (< 1 : les longs traits vont plus vite)
STROKE_GAP = 0.1  # pause entre deux traits, en part de la durée moyenne d'un trait
GROUP_GAP = 0.8  # pause entre les branches et les pétales, et entre deux fleurs (idem)


def geodesic(mask, starts):
    """Distance géodésique dans `mask` depuis les points `starts` [(ligne, colonne)]."""
    cost = np.where(mask, 1.0, np.inf)
    dist, _ = MCP_Geometric(cost).find_costs(starts)
    return np.where(np.isfinite(dist), dist, np.nan)


def main():
    lum = np.asarray(Image.open(SRC).convert("L"), dtype=np.float32) / 255.0
    alpha_full = np.clip((1.0 - lum - 0.04) / 0.9, 0, 1)
    H_src, W_src = alpha_full.shape

    # Recadrage sur le dessin
    ys, xs = np.nonzero(alpha_full > 0.05)
    x0, y0 = max(0, xs.min() - MARGIN), max(0, ys.min() - MARGIN)
    x1, y1 = min(W_src, xs.max() + MARGIN), min(H_src, ys.max() + MARGIN)
    alpha = alpha_full[y0:y1, x0:x1]
    H, W = alpha.shape
    ink = alpha > INK_THRESHOLD

    def to_local(p):  # (x, y) source -> (ligne, colonne) recadrées
        return (int(p[1] - y0), int(p[0] - x0))

    # 1. Découpage en traits
    dist = ndi.distance_transform_edt(ink)
    components, _ = ndi.label(ink, structure=np.ones((3, 3)))
    peaks = peak_local_max(
        dist, min_distance=PEAK_MIN_DISTANCE, labels=components, exclude_border=False
    )
    markers = np.zeros_like(components)
    markers[tuple(peaks.T)] = np.arange(1, len(peaks) + 1)
    seg = watershed(-dist, markers, mask=ink)
    # Composantes sans germe (très petites) : un trait chacune
    orphans, n_orphans = ndi.label(ink & (seg == 0), structure=np.ones((3, 3)))
    seg = np.where(orphans > 0, orphans + seg.max(), seg)

    labels = np.unique(seg[seg > 0])
    ones = np.ones_like(seg)
    areas = ndi.sum_labels(ones, seg, labels)
    centroids = ndi.center_of_mass(ones, seg, labels)

    # Distance le long de l'encre depuis la base des tiges (le papier coûte plus cher)
    stem_cost = np.where(ink, 1.0, 8.0)
    d_stem, _ = MCP_Geometric(stem_cost).find_costs([to_local(p) for p in STEM_BASES])

    flowers_local = [
        {**f, "c": to_local(f["center"]), "y_max_l": f.get("y_max", 1e9) - y0} for f in FLOWERS
    ]

    # 2. Classement et ordre de chaque trait
    strokes = []
    for lab, area, (cy, cx) in zip(labels, areas, centroids):
        if area < MIN_STROKE_AREA:
            continue
        mask = seg == lab
        rows, cols = np.nonzero(mask)
        r0, r1, c0, c1 = rows.min(), rows.max() + 1, cols.min(), cols.max() + 1
        sub = mask[r0:r1, c0:c1]
        width = float(dist[mask].max())
        # Longueur : diamètre géodésique (aller au plus loin, puis encore au plus loin)
        d = geodesic(sub, [(rows[0] - r0, cols[0] - c0)])
        far = np.unravel_index(np.nanargmax(d), d.shape)
        diameter = float(np.nanmax(geodesic(sub, [far])))

        flower = None
        for i, f in enumerate(flowers_local):
            fy, fx = f["c"]
            if math.hypot(cy - fy, cx - fx) < f["radius"] and cy < f["y_max_l"]:
                flower = i
                break
        is_branch = flower is None or (
            diameter >= BRANCH_MIN_LENGTH
            and (width <= BRANCH_MAX_WIDTH or diameter / width >= BRANCH_MIN_ELONGATION)
        )

        if is_branch:
            group = 0
            dd = np.where(mask, d_stem, np.inf)
            start = np.unravel_index(np.argmin(dd), dd.shape)
            key = float(dd[start])
        else:
            group = flower + 1
            f = flowers_local[flower]
            fy, fx = f["c"]
            k = np.argmin((rows - fy) ** 2 + (cols - fx) ** 2)
            start = (rows[k], cols[k])
            # Pétales du centre d'abord, puis en tournant (sens horaire, depuis le bas)
            ring = 0 if math.hypot(cy - fy, cx - fx) < 0.3 * f["radius"] else 1
            angle = (math.atan2(cy - fy, cx - fx) - math.pi / 2) % (2 * math.pi)
            key = ring * 10 + angle

        # 3. Tracé depuis le départ, à vitesse constante
        d = geodesic(sub, [(start[0] - r0, start[1] - c0)])
        length = max(float(np.nanmax(d)), 1.0)
        strokes.append(
            {
                "group": group,
                "key": key,
                "start": start,
                "mask": mask,
                "box": (r0, r1, c0, c1),
                "local": np.nan_to_num(d / length, nan=1.0),
                "duration": length**SPEED_EXPONENT,
            }
        )

    strokes.sort(key=lambda s: (s["group"], s["key"]))

    mean = float(np.mean([s["duration"] for s in strokes]))
    t = 0.0
    previous_group = 0
    time = np.full((H, W), np.nan)
    for s in strokes:
        if s["group"] != previous_group:
            t += GROUP_GAP * mean
            previous_group = s["group"]
        r0, r1, c0, c1 = s["box"]
        sub = time[r0:r1, c0:c1]
        m = s["mask"][r0:r1, c0:c1]
        sub[m] = t + s["local"][m] * s["duration"]
        s["t0"], s["t1"] = t, t + s["duration"]
        t += s["duration"] + STROKE_GAP * mean
    total = t - STROKE_GAP * mean
    branch_end = max(s["t1"] for s in strokes if s["group"] == 0) / total
    petal_start = min(s["t0"] for s in strokes if s["group"] > 0) / total
    assert branch_end < petal_start, "des pétales commencent avant la fin des branches"
    print(f"branches : 0 → {branch_end:.2f} ; pétales : {petal_start:.2f} → 1")
    time /= total

    # 4. Taches et papier : moment du pixel tracé le plus proche
    known = ~np.isnan(time)
    _, (iy, ix) = ndi.distance_transform_edt(~known, return_indices=True)
    time = time[iy, ix]

    # 5. Écriture
    v = np.round(np.clip(time, 0, 1) * 65535).astype(np.uint32)
    rgb = np.stack([(v >> 8) & 255, v & 255, np.zeros_like(v)], -1).astype(np.uint8)
    os.makedirs(os.path.dirname(OUT_GROWTH), exist_ok=True)
    Image.fromarray(rgb).save(OUT_GROWTH, optimize=True)

    rgba = np.zeros((H, W, 4), dtype=np.uint8)
    rgba[..., 3] = np.round(alpha * 255).astype(np.uint8)
    Image.fromarray(rgba).save(OUT_INK, optimize=True)

    with open(OUT_PARAMS, "w") as fh:
        json.dump(
            {"width": int(W), "height": int(H), "margin": MARGIN, "strokes": len(strokes)},
            fh,
            indent=2,
        )
        fh.write("\n")

    # Aperçu : branches en bleu, pétales en rouge (clair = tôt, foncé = tard),
    # numéro = ordre du trait
    hue = np.clip(time, 0, 1)[..., None]
    branch_px = np.zeros((H, W), dtype=bool)
    for s in strokes:
        if s["group"] == 0:
            branch_px |= s["mask"]
    blue = np.array([120, 160, 255]) * (1 - hue) + np.array([10, 30, 140]) * hue
    red = np.array([255, 170, 150]) * (1 - hue) + np.array([150, 20, 10]) * hue
    color = np.where(branch_px[..., None], blue, red)
    preview = Image.fromarray(np.where(ink[..., None], color, 255).astype(np.uint8))
    draw = ImageDraw.Draw(preview)
    for i, s in enumerate(strokes):
        y, x = s["start"]
        draw.text((int(x) + 2, int(y) - 4), str(i + 1), fill=(0, 0, 0))
    n_branches = sum(1 for s in strokes if s["group"] == 0)
    print(f"{n_branches} branches, {len(strokes) - n_branches} pétales")
    preview.save(OUT_PREVIEW)

    print(f"{len(strokes)} traits ({n_orphans} composantes sans germe), {W}×{H}")
    print("ok :", OUT_INK, OUT_GROWTH, OUT_PARAMS)


if __name__ == "__main__":
    main()
