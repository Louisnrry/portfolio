"""Génère la carte de croissance (growth map) de la fleur du hero.

Chaque pixel reçoit un « temps d'apparition » entre 0 et 1 :
- les tiges : distance géodésique depuis leur base, à travers l'encre
  (le papier coûte plus cher, ce qui permet de franchir les petits vides) ;
- les fleurs : distance géodésique depuis leur cœur, démarrant quand la tige y arrive.

Entrée : assets/flower/source.webp (dessin noir sur fond blanc)
Sorties :
- public/flower/ink.png    : le dessin en noir sur transparent (texture + image du niveau Statique)
- public/flower/growth.png : temps d'apparition en niveaux de gris 8 bits, mi-résolution
  (le bruit du shader masque les paliers ; filtrage linéaire à l'affichage)
Les sorties sont recadrées sur le dessin (+ marge).
- src/data/flower.json     : centres, rayons et timings des fleurs (uniforms du shader)
- scripts/flower/growth-preview.png : aperçu lisible de la carte (non versionné)

Usage (depuis la racine du repo) : python3 scripts/flower/gen_growth_map.py
Dépendances : numpy, Pillow
"""

import heapq
import json
import math
import os

import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(ROOT, "assets/flower/source.webp")
OUT_INK = os.path.join(ROOT, "public/flower/ink.png")
OUT_GROWTH = os.path.join(ROOT, "public/flower/growth.png")
OUT_PARAMS = os.path.join(ROOT, "src/data/flower.json")
OUT_PREVIEW = os.path.join(ROOT, "scripts/flower/growth-preview.png")
SCALE = 0.5  # calcul à mi-résolution, puis remise à l'échelle
INK_COST = 1.0
PAPER_COST = 7.0

# Coordonnées en pixels de l'image source (1125 x 2000)
STEM_SOURCES = [((785, 1188), 0.0), ((605, 1562), 0.10)]  # (point, délai en part du temps tige)
# start : moment où la fleur commence à éclore (0..1)
# y_max : au-delà (vers le bas), on laisse la main aux tiges (pixels source)
FLOWERS = [
    {"name": "bas", "center": (548, 1392), "radius": 270, "start": 0.30, "y_max": 1490},
    {"name": "haut", "center": (722, 693), "radius": 175, "start": 0.36},
    {"name": "gauche", "center": (425, 915), "radius": 205, "start": 0.44},
]

MARGIN = 40  # marge autour du dessin, en pixels source
STEM_PHASE = 0.42  # les tiges se dessinent sur [0, 0.42]
FLOWER_DURATION = 0.50  # durée d'éclosion d'une fleur


def load_ink(path):
    im = Image.open(path).convert("L")
    w, h = im.size
    small = im.resize((int(w * SCALE), int(h * SCALE)), Image.BILINEAR)
    lum = np.asarray(small, dtype=np.float32) / 255.0
    return (w, h), lum < 0.5


def geodesic(ink, sources, box=None):
    """Dijkstra 8-connexe. sources: liste de ((x, y), coût initial). box: (x0, y0, x1, y1)."""
    h, w = ink.shape
    x0, y0, x1, y1 = box if box else (0, 0, w, h)
    cost = np.where(ink, INK_COST, PAPER_COST).astype(np.float32)
    dist = np.full((h, w), np.inf, dtype=np.float64)
    heap = []
    for (sx, sy), d0 in sources:
        dist[sy, sx] = d0
        heapq.heappush(heap, (d0, sx, sy))
    nbrs = [(-1, 0, 1.0), (1, 0, 1.0), (0, -1, 1.0), (0, 1, 1.0),
            (-1, -1, math.sqrt(2)), (1, -1, math.sqrt(2)), (-1, 1, math.sqrt(2)), (1, 1, math.sqrt(2))]
    while heap:
        d, x, y = heapq.heappop(heap)
        if d > dist[y, x]:
            continue
        c = cost[y, x]
        for dx, dy, step in nbrs:
            nx, ny = x + dx, y + dy
            if x0 <= nx < x1 and y0 <= ny < y1:
                nd = d + step * 0.5 * (c + cost[ny, nx])
                if nd < dist[ny, nx]:
                    dist[ny, nx] = nd
                    heapq.heappush(heap, (nd, nx, ny))
    return dist


def box_blur(a, r):
    k = 2 * r + 1
    p = np.pad(a, r, mode="edge")
    c = p.cumsum(0)
    c = np.vstack([np.zeros((1, c.shape[1])), c])
    a = (c[k:] - c[:-k]) / k
    c = a.cumsum(1)
    c = np.hstack([np.zeros((c.shape[0], 1)), c])
    return (c[:, k:] - c[:, :-k]) / k


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def main():
    (W, H), ink = load_ink(SRC)
    h, w = ink.shape
    s = lambda p: (int(p[0] * SCALE), int(p[1] * SCALE))

    # 1. Tiges
    stem = geodesic(ink, [(s(p), 0.0) for p, _ in STEM_SOURCES])
    # délais par source : on relance avec le délai converti en distance
    stem_max = np.percentile(stem[ink], 99)
    stem = geodesic(ink, [(s(p), delay * stem_max) for p, delay in STEM_SOURCES])
    stem_max = np.percentile(stem[ink], 99)
    t_stem = np.clip(stem / stem_max, 0, 1.2) * STEM_PHASE

    yy, xx = np.mgrid[0:h, 0:w]
    t = t_stem.copy()
    flowers = []

    # 2. Fleurs
    for f in FLOWERS:
        cx, cy = s(f["center"])
        r = f["radius"] * SCALE
        start = f["start"]
        box = (max(0, int(cx - r * 1.3)), max(0, int(cy - r * 1.3)),
               min(w, int(cx + r * 1.3)), min(h, int(cy + r * 1.3)))
        d = geodesic(ink, [((cx, cy), 0.0)], box)
        finite = np.isfinite(d)
        dmax = np.percentile(d[finite & ink & (np.hypot(xx - cx, yy - cy) < r)], 98)
        t_flower = start + np.clip(d / dmax, 0, 1.0) * FLOWER_DURATION
        rr = np.hypot(xx - cx, yy - cy)
        # Poids de la fleur : disque autour du cœur, étendu à tout pétale relié
        # au cœur (sinon les pointes au bord du disque prennent le temps des tiges)
        petal = smoothstep(dmax * 1.2, dmax * 1.05, np.nan_to_num(d, posinf=1e9)) * (rr < r * 1.3)
        wgt = np.maximum(smoothstep(r, r * 0.75, rr), petal) * finite
        if "y_max" in f:
            ym = f["y_max"] * SCALE
            wgt = wgt * smoothstep(ym + 25 * SCALE, ym - 25 * SCALE, yy)
        t = np.where(finite, t * (1 - wgt) + np.nan_to_num(t_flower, posinf=1) * wgt, t)
        flowers.append({
            "name": f["name"],
            # UV du shader : origine en bas à gauche, rayon en part de la hauteur
            "center": [round(f["center"][0] / W, 5), round(1 - f["center"][1] / H, 5)],
            "radius": round(f["radius"] / H, 5),
            "start": start,
            "duration": FLOWER_DURATION,
        })
        print(f"fleur {f['name']}: début {start:.3f}")

    # 3. Normalisation, lissage, recadrage, encodage
    norm = float(np.percentile(t[ink], 99.8))
    t = np.clip(t / norm, 0, 1)
    for fl in flowers:
        fl["start"] = round(fl["start"] / norm, 4)
        fl["duration"] = round(fl["duration"] / norm, 4)
    t = box_blur(t, 2)
    # Cadre : boîte englobante de l'encre (pleine résolution) + marge
    lum = np.asarray(Image.open(SRC).convert("L"), dtype=np.float32) / 255.0
    alpha = np.clip((1.0 - lum - 0.04) / 0.9, 0, 1)
    ys, xs = np.nonzero(alpha > 0.05)
    m = MARGIN
    x0, y0 = max(0, xs.min() - m), max(0, ys.min() - m)
    x1, y1 = min(W, xs.max() + m), min(H, ys.max() + m)
    cw, ch = x1 - x0, y1 - y0

    tc = t[int(y0 * SCALE):int(y1 * SCALE), int(x0 * SCALE):int(x1 * SCALE)]
    g = np.round(np.clip(tc, 0, 1) * 255).astype(np.uint8)
    os.makedirs(os.path.dirname(OUT_GROWTH), exist_ok=True)
    Image.fromarray(g).save(OUT_GROWTH, optimize=True)
    Image.fromarray(g).save(OUT_PREVIEW)

    # 4. Dessin en noir sur transparent, recadré
    rgba = np.zeros((ch, cw, 4), dtype=np.uint8)
    rgba[..., 3] = np.round(alpha[y0:y1, x0:x1] * 255).astype(np.uint8)
    Image.fromarray(rgba).save(OUT_INK, optimize=True)

    # Centres et rayons exprimés dans le cadre recadré
    for fl, f in zip(flowers, FLOWERS):
        cx, cy = f["center"]
        fl["center"] = [round((cx - x0) / cw, 5), round(1 - (cy - y0) / ch, 5)]
        fl["radius"] = round(f["radius"] / ch, 5)

    with open(OUT_PARAMS, "w") as fh:
        json.dump({"width": int(cw), "height": int(ch), "flowers": flowers}, fh, indent=2)
        fh.write("\n")
    print("ok :", OUT_INK, OUT_GROWTH, OUT_PARAMS)


if __name__ == "__main__":
    main()
