# Montagne haute définition : à lancer dans Blender, assets/mountain/mountain.blend ouvert.
#   Blender assets/mountain/mountain.blend --python scripts/mountain/hd.py
# (ou exec() depuis la console Python de Blender).
#
# Part de la forme d'origine (objet « Montagne », grille 420 × 420, attribut « Col » :
# r = neige, g = creux/arêtes, b = strates) et produit, sans la modifier :
# - une carte des hauteurs 2048 × 2048 (≈ 0,012 unité par pixel) : la forme d'origine
#   interpolée en douceur + relief fin (crêtes dentelées, bancs rocheux, éboulis sur la
#   roche raide ; surface calme sous la neige) ;
# - public/mountain/normal.webp : normales en repère GLB (Y vers le haut), 2048 px ;
# - public/mountain/data.webp : r = neige, g = creux/arêtes, b = strates, 2048 px ;
#   (+ versions 1024 px « -lite » pour le niveau Allégé) ;
# - les objets « Montagne_HD » (grille 410, Complet) et « Montagne_HD_lite » (grille 205),
#   exportés en public/mountain/mountain.glb et mountain-lite.glb (POSITION seule, meshopt).
# Le relief ajouté reste petit (≲ 0,15 unité) : patchs des compétences et trajet du
# parapente restent valables (à revérifier avec `pnpm mountain:flight`).
import bpy, bmesh, os, math
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(bpy.data.filepath), "..", ".."))
OUT = os.path.join(ROOT, "public", "mountain")
SIZE = 24.0          # la carte couvre [-12, 12]² (repère Blender, Z vers le haut)
RES = 2048
N0 = 420             # grille de la forme d'origine
rng = np.random.default_rng(11)
# Neige forcée autour des patchs : pleine jusqu’à 0,8 unité, fondue jusqu’à 1,3 (vue de dessus)
PATCH_SNOW = (0.8, 1.3)


def patch_points():
    """Centres des patchs (x, z du GLB), lus dans src/lib/skillsTour.ts (source unique)."""
    import re
    src = open(os.path.join(ROOT, "src", "lib", "skillsTour.ts"), encoding="utf-8").read()
    pts = re.findall(r"point:\s*\[\s*([-\d.]+),\s*[-\d.]+,\s*([-\d.]+)\s*\]", src)
    assert pts, "patchs introuvables dans skillsTour.ts"
    return [(float(x), float(z)) for x, z in pts]


# ---------------------------------------------------------------- forme d'origine
def read_source():
    me = bpy.data.objects["Montagne"].data
    n = len(me.vertices)
    co = np.empty(n * 3); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
    col = np.empty(n * 4); me.color_attributes["Col"].data.foreach_get("color", col)
    col = col.reshape(-1, 4)
    step = SIZE / (N0 - 1)
    ix = np.rint((co[:, 0] + SIZE / 2) / step).astype(int)
    iy = np.rint((co[:, 1] + SIZE / 2) / step).astype(int)
    H = np.full((N0, N0), -0.2); D = np.zeros((N0, N0, 3))
    H[iy, ix] = co[:, 2]; D[iy, ix] = col[:, :3]
    return H, D


def cubic_weights(t):
    # Catmull-Rom
    t2, t3 = t * t, t * t * t
    return np.stack([-0.5 * t3 + t2 - 0.5 * t, 1.5 * t3 - 2.5 * t2 + 1,
                     -1.5 * t3 + 2 * t2 + 0.5 * t, 0.5 * t3 - 0.5 * t2], -1)


def upsample(A, res):
    """Interpolation bicubique de la grille N0 (nœuds de -12 à 12) aux centres de pixels."""
    step = SIZE / (A.shape[0] - 1)
    c = (-SIZE / 2 + (np.arange(res) + 0.5) * SIZE / res + SIZE / 2) / step
    i0 = np.floor(c).astype(int); t = c - i0
    w = cubic_weights(t)
    idx = np.clip(i0[:, None] + np.arange(-1, 3)[None, :], 0, A.shape[0] - 1)
    # le long de x (colonnes), puis de y (lignes)
    rows = (A[:, idx] * w[None]).sum(-1)              # (N0, res)
    out = (rows[idx, :] * w[:, :, None]).sum(1)       # (res, res)
    return out


# ---------------------------------------------------------------- bruit (numpy)
PERM = rng.permutation(256)
PERM = np.concatenate([PERM, PERM])
GRAD = np.array([[1, 0], [-1, 0], [0, 1], [0, -1], [0.7071, 0.7071], [-0.7071, 0.7071],
                 [0.7071, -0.7071], [-0.7071, -0.7071]])


def perlin(x, y):
    xi = np.floor(x).astype(np.int64); yi = np.floor(y).astype(np.int64)
    xf = x - xi; yf = y - yi
    xi &= 255; yi &= 255
    def g(dx, dy):
        h = PERM[PERM[xi + dx] + ((yi + dy) & 255)] & 7
        return GRAD[h, 0] * (xf - dx) + GRAD[h, 1] * (yf - dy)
    u = xf * xf * xf * (xf * (xf * 6 - 15) + 10)
    v = yf * yf * yf * (yf * (yf * 6 - 15) + 10)
    a = g(0, 0) + u * (g(1, 0) - g(0, 0))
    b = g(0, 1) + u * (g(1, 1) - g(0, 1))
    return (a + v * (b - a)) * 1.4   # ≈ [-1, 1]


def fbm(x, y, f, octaves, gain=0.5, lac=2.03):
    s = 0.0; a = 1.0; norm = 0.0
    for o in range(octaves):
        s = s + a * perlin(x * f + 13.1 * o, y * f - 7.7 * o); norm += a
        a *= gain; f *= lac
    return s / norm


def ridged(x, y, f, octaves, gain=0.5, lac=2.07):
    s = 0.0; a = 1.0; norm = 0.0; w = 1.0
    for o in range(octaves):
        r = 1.0 - np.abs(perlin(x * f + 5.3 * o, y * f + 3.1 * o))
        r = r * r * w
        w = np.clip(r * 1.6, 0, 1)
        s = s + a * r; norm += a
        a *= gain; f *= lac
    return s / norm


def blur(A, radius_px, passes=3):
    """Flou ~gaussien : passes de moyennes glissantes séparables."""
    r = int(max(1, round(radius_px)))
    for _ in range(passes):
        for axis in (0, 1):
            p = np.pad(A, [(r, r) if a == axis else (0, 0) for a in (0, 1)], mode="edge")
            c = np.cumsum(p, axis=axis)
            c = np.concatenate([np.zeros_like(np.take(c, [0], axis=axis)), c], axis=axis)
            hi = np.take(c, np.arange(2 * r + 1, c.shape[axis]), axis=axis)
            lo = np.take(c, np.arange(0, c.shape[axis] - 2 * r - 1), axis=axis)
            A = (hi - lo) / (2 * r + 1)
    return A


def ss(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


# ---------------------------------------------------------------- relief fin
def build_maps(res):
    H0, D0 = read_source()
    px = SIZE / res
    H = upsample(H0, res)
    snowM = np.clip(upsample(D0[..., 0], res), 0, 1)
    c = -SIZE / 2 + (np.arange(res) + 0.5) * px
    X, Y = np.meshgrid(c, c)                         # Y = lignes (Blender y)
    gy, gx = np.gradient(H, px)
    slope = np.hypot(gx, gy)
    hmax = H.max()
    hn = np.clip(H / hmax, 0, 1)
    base = ss(0.03, 0.12, hn)                        # rien sur la base fondue dans le noir
    steep = ss(0.5, 1.6, slope)
    rock = 1 - ss(0.25, 0.7, snowM)                  # 1 = roche

    # direction de la pente (relief dentelé dans le sens de l'écoulement)
    gl = np.hypot(gx, gy) + 1e-6
    ux, uy = gx / gl, gy / gl
    u = -X * uy + Y * ux                             # le long des courbes de niveau
    v = X * ux + Y * uy                              # dans le sens de la pente

    # 1. crêtes et arêtes dentelées (ridged, de 0,9 à 0,03 unité)
    crest = ridged(X, Y, 1.1, 6) - 0.45
    # 2. nervures dans le sens de la pente (éperons, petits couloirs)
    ribs = ridged(u * 1.0, v * 0.25, 2.3, 4) - 0.45
    # 3. bancs rocheux : marches dans la hauteur, d'épaisseur variable, inclinées et
    #    interrompues (sinon on dirait des stores)
    warp = H + 0.35 * fbm(X, Y, 0.3, 3) + 0.04 * X
    spacing = 0.22 * (1 + 0.45 * fbm(X, Y, 0.18, 2))
    t = warp / spacing
    fr = t - np.floor(t)
    terr = (np.floor(t) + ss(0.3, 0.9, fr)) * spacing - warp
    terr *= ss(0.0, 0.45, fbm(X, Y, 0.55, 3))
    # 4. éboulis / blocs : petite rugosité
    grit = fbm(X, Y, 9.0, 4, 0.55)

    rockAmp = rock * base
    dH = (0.075 * crest * (0.5 + 0.5 * steep)
          + 0.06 * ribs * steep
          + 0.16 * terr * steep * ss(0.15, 0.4, hn)
          + 0.012 * grit) * rockAmp
    # neige : surface calme (le relief fin est en grande partie comblé), vaguelettes de vent
    snowAmp = (1 - rock) * base
    drift = fbm(X * 0.6 + Y * 0.3, Y * 1.4 - X * 0.2, 3.0, 3, 0.5)
    dH = dH + snowAmp * (0.008 * drift + 0.06 * 0.075 * crest)
    Hd = H + dH
    # roches qui percent la neige au bord des plaques
    edge = ss(0.25, 0.5, snowM) * (1 - ss(0.5, 0.8, snowM))
    Hd = Hd + 0.03 * edge * np.clip(crest, 0, None) * base

    # ---------------- cartes dérivées
    gy, gx = np.gradient(Hd, px)
    nb = np.stack([-gx, -gy, np.ones_like(gx)], -1)
    nb /= np.linalg.norm(nb, axis=-1, keepdims=True)
    nz = nb[..., 2]
    # creux / arêtes à deux échelles
    c1 = Hd - blur(Hd, 0.06 / px)
    c2 = Hd - blur(Hd, 0.5 / px)
    conv = np.tanh(c1 / 0.012) * 0.45 + np.tanh(c2 / 0.08) * 0.55
    G = np.clip(0.5 + 0.5 * conv, 0, 1)
    # strates : bandes inclinées + grain
    band = 0.5 + 0.5 * perlin(X * 0.12 + 0.4 * fbm(X, Y, 0.25, 2), (Hd + 0.12 * X) * 2.4)
    B = band   # le grain fin vient de la matière de roche (rock-detail)
    lo, hi = np.percentile(B, [2, 98]); B = np.clip((B - lo) / (hi - lo), 0, 1)
    # neige : masque d'origine, affiné par le relief fin (la neige tient sur le plat et
    # dans les creux, glisse des arêtes)
    nzs = blur(nz, 0.15 / px)
    cav = np.tanh(-c1 / 0.01)
    R = snowM + 0.9 * (nz - nzs) + 0.10 * cav
    # patchs des compétences : la plongée doit finir dans de la neige pleine, sans un
    # pixel de roche à l'écran (voir docs/05-design.md, « Le parcours des compétences »)
    for px_, pz_ in patch_points():
        d = np.hypot(X - px_, Y + pz_)                 # repère GLB (x, z) → Blender (x, -z)
        R = np.maximum(R, 1 - ss(PATCH_SNOW[0], PATCH_SNOW[1], d))
    R = np.clip(R, 0, 1)
    return dict(H=Hd, H0=H, R=R, G=G, B=B, n=nb, px=px)


# ---------------------------------------------------------------- images
def write_webp(name, rgba, color_mode="RGB", quality=85):
    """Écrit public/mountain/<name>.webp, puis (re)charge l'image <name> depuis ce fichier.

    L'écriture passe par une image temporaire : l'image nommée n'est jamais supprimée,
    les matériaux qui l'utilisent (Montagne_HD) gardent leur lien.
    """
    res = rgba.shape[0]
    tmp = bpy.data.images.new(name + "__tmp", res, res, alpha=color_mode == "RGBA")
    tmp.colorspace_settings.name = "Non-Color"
    tmp.alpha_mode = "CHANNEL_PACKED"
    tmp.pixels.foreach_set(rgba.astype(np.float32).ravel())
    sc = bpy.context.scene
    st = sc.render.image_settings
    old = (st.file_format, st.quality, st.color_mode)
    st.file_format = "WEBP"; st.quality = quality; st.color_mode = color_mode
    path = os.path.join(OUT, name + ".webp")
    tmp.save_render(path, scene=sc)
    st.file_format, st.quality, st.color_mode = old
    bpy.data.images.remove(tmp)
    img = bpy.data.images.get(name)
    if img is None:
        img = bpy.data.images.load(path); img.name = name
    img.source = "FILE"; img.filepath = bpy.path.relpath(path); img.reload()
    img.colorspace_settings.name = "Non-Color"
    img.alpha_mode = "CHANNEL_PACKED"
    return img, os.path.getsize(path)


def save_image(name, rgb, res):
    rgba = np.concatenate([rgb, np.ones(rgb.shape[:2] + (1,))], -1)
    return write_webp(name, rgba, "RGB")


def resize(A, res):
    k = A.shape[0] // res
    return A.reshape(res, k, res, k, *A.shape[2:]).mean((1, 3))


# ---------------------------------------------------------------- matières (Poly Haven)
# Importées avec le MCP Blender (import_asset, 1k, png) : marble_cliff_03 (roche) et
# snow_02 (neige), CC0, https://polyhaven.com. Rangées en une image RGBA par matière :
# r, g = relief fin (normale en repère tangent, convention OpenGL), b = luminosité en
# gris (normalisée), a = hauteur (sert à loger la neige dans les creux de la roche).
DETAIL = {"rock": "marble_cliff_03", "snow": "snow_02"}


def pixels(name):
    im = bpy.data.images[name]
    p = np.empty(im.size[0] * im.size[1] * 4, dtype=np.float32)
    im.pixels.foreach_get(p)
    return p.reshape(im.size[1], im.size[0], 4)


def normalize(a, lo=1, hi=99):
    l, h = np.percentile(a, [lo, hi]); return np.clip((a - l) / (h - l), 0, 1)


def pack_detail(res=1024):
    sizes = {}
    for key, asset in DETAIL.items():
        dif = pixels(asset + "_Diffuse")[..., :3]
        nor = pixels(asset + "_nor_gl")[..., :3]
        disp = pixels(asset + "_Displacement")[..., 0]
        gray = normalize(dif @ np.array([0.2126, 0.7152, 0.0722]))
        # relief recentré : une matière qui se répète ne doit pas pencher d'un côté
        nx = nor[..., 0] - nor[..., 0].mean() + 0.5
        ny = nor[..., 1] - nor[..., 1].mean() + 0.5
        rgba = np.stack([nx, ny, gray, normalize(disp)], -1)
        full = res if key == "rock" else res // 2   # grain de neige discret : 512 px suffisent
        for suffix, r in (("", full), ("-lite", full // 2)):
            k = rgba.shape[0] // r
            img_px = rgba.reshape(r, k, r, k, 4).mean((1, 3))
            name = f"{key}-detail{suffix}"
            _, size = write_webp(name, img_px, "RGBA")
            sizes[name] = round(size / 1024)
    return sizes


# ---------------------------------------------------------------- maillage
def build_mesh(name, H, every):
    res = H.shape[0]
    px = SIZE / res
    idx = np.arange(every // 2, res, every)
    n = len(idx)
    c = -SIZE / 2 + (idx + 0.5) * px
    X, Y = np.meshgrid(c, c)
    Z = H[np.ix_(idx, idx)]
    verts = np.stack([X, Y, Z], -1).reshape(-1, 3)
    a = np.arange(n * n).reshape(n, n)
    q = np.stack([a[:-1, :-1], a[:-1, 1:], a[1:, 1:], a[1:, :-1]], -1).reshape(-1, 4)
    # la base sous y = 0,25 a exactement la couleur du fond (fondu dans le noir) :
    # ses triangles sont invisibles, on ne les exporte pas
    keep = ~(Z.ravel()[q] < 0.25).all(1)
    q = q[keep]
    used = np.unique(q)
    remap = -np.ones(n * n, int); remap[used] = np.arange(len(used))
    verts = verts[used]; q = remap[q]
    me = bpy.data.meshes.get(name) or bpy.data.meshes.new(name)
    me.clear_geometry()
    me.vertices.add(len(verts)); me.vertices.foreach_set("co", verts.ravel().astype(np.float32))
    me.loops.add(q.size); me.loops.foreach_set("vertex_index", q.ravel())
    me.polygons.add(len(q))
    me.polygons.foreach_set("loop_start", np.arange(0, q.size, 4))
    me.polygons.foreach_set("loop_total", np.full(len(q), 4))
    me.update(calc_edges=True)
    me.polygons.foreach_set("use_smooth", np.ones(len(q), bool))
    # UV (Blender seulement) : projection de dessus, comme le shader du site
    uv = me.uv_layers.get("Carte") or me.uv_layers.new(name="Carte")
    lv = verts[q.ravel()]
    uvs = np.stack([(lv[:, 0] + SIZE / 2) / SIZE, (lv[:, 1] + SIZE / 2) / SIZE], -1)
    uv.data.foreach_set("uv", uvs.ravel().astype(np.float32))
    ob = bpy.data.objects.get(name)
    if not ob:
        ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    return ob


def run():
    m = build_maps(RES)
    n = m["n"]
    # repère GLB : (x, y, z) = (bx, bz, -by) ; encodé en [0, 1]
    n_glb = np.stack([n[..., 0], n[..., 2], -n[..., 1]], -1) * 0.5 + 0.5
    data = np.stack([m["R"], m["G"], m["B"]], -1)
    sizes = {}
    _, sizes["normal"] = save_image("normal", n_glb, RES)
    _, sizes["data"] = save_image("data", data, RES)
    _, sizes["normal-lite"] = save_image("normal-lite", resize(n_glb, 1024), 1024)
    _, sizes["data-lite"] = save_image("data-lite", resize(data, 1024), 1024)
    full = build_mesh("Montagne_HD", m["H"], 5)    # grille 410, ≈ 0,06 unité
    lite = build_mesh("Montagne_HD_lite", m["H"], 10)   # grille 205
    return dict(
        sizes_kb={k: round(v / 1024) for k, v in sizes.items()},
        full_verts=len(full.data.vertices), lite_verts=len(lite.data.vertices),
        dH=[round(float(x), 3) for x in np.percentile(m["H"] - m["H0"], [0.1, 50, 99.9])],
    )


def export_glb():
    """POSITION seule (les normales et les données sont dans les cartes), meshopt."""
    sizes = {}
    for obn, fn in (("Montagne_HD", "mountain"), ("Montagne_HD_lite", "mountain-lite")):
        ob = bpy.data.objects[obn]
        hidden = ob.hide_get(); ob.hide_set(False)
        bpy.ops.object.select_all(action="DESELECT")
        ob.select_set(True); bpy.context.view_layer.objects.active = ob
        path = os.path.join(OUT, fn + ".glb")
        bpy.ops.export_scene.gltf(
            filepath=path, export_format="GLB", use_selection=True, export_apply=True,
            export_materials="NONE", export_vertex_color="NONE", export_normals=False,
            export_texcoords=False, export_cameras=False, export_lights=False, export_yup=True,
            export_meshopt_compression_enable=True,
            export_meshopt_extension="EXT_meshopt_compression")
        ob.hide_set(hidden)
        sizes[fn] = round(os.path.getsize(path) / 1024)
    return sizes


if __name__ == "__main__":
    print(run())
    print(export_glb())
    # Matières : seulement si les images Poly Haven sont chargées (voir DETAIL)
    if all(bpy.data.images.get(a + "_Diffuse") for a in DETAIL.values()):
        print(pack_detail())
