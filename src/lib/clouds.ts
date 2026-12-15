import { CEILING_TOP, CLOUD_TOP } from "./flight";

/**
 * Mer de nuages en volume (descente en parapente) : même relief que la carte calculée
 * sur la carte graphique (src/shaders/clouds.ts, cloudsHeightFragmentShader), recalculé
 * ici en un point, pour savoir si la caméra est entrée dans le nuage.
 */

/** Épaisseur de la couche (unités) : les dômes vont de CLOUD_TOP - CLOUD_THICKNESS à CLOUD_TOP. */
export const CLOUD_THICKNESS = 0.9;
/** En dessous de cette hauteur de dôme (0 → 1), il n'y a pas de nuage : un trou. */
const HOLE = 0.04;

const fract = (x: number) => x - Math.floor(x);

function hash(x: number, y: number) {
  let px = fract(x * 123.34);
  let py = fract(y * 456.21);
  const d = px * (px + 45.32) + py * (py + 45.32);
  px += d;
  py += d;
  return fract(px * py);
}

function noise(x: number, y: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy);
  const b = hash(ix + 1, iy);
  const c = hash(ix, iy + 1);
  const d = hash(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, octaves: number) {
  let sum = 0;
  let amp = 0.5;
  for (let i = 0; i < Math.min(octaves, 6); i++) {
    sum += amp * noise(x, y);
    const nx = 1.6 * x - 1.2 * y;
    y = 1.2 * x + 1.6 * y;
    x = nx;
    amp *= 0.5;
  }
  return sum;
}

const smoothstep = (x: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Hauteur du dôme (0 → 1) au point (x, z) du sol, à l'instant `time` (s). */
function domeAt(x: number, z: number, time: number, octaves: number) {
  const px = x * 0.22 + time * 0.012;
  const py = z * 0.22 + time * 0.004;
  const n = fbm(px, py, octaves);
  const billow = fbm(px * 2.7 + 5, py * 2.7 + 5, 3);
  return smoothstep(n, 0.2, 0.72) * (0.68 + 0.45 * billow);
}

/**
 * Hauteur (monde) du dessus du nuage au point (x, z) du sol, à l'instant `time` (s), ou
 * -Infinity s'il y a un trou à cet endroit.
 */
export function cloudSurfaceAt(x: number, z: number, time: number, octaves: number) {
  const h = domeAt(x, z, time, octaves);
  if (h < HOLE) return -Infinity;
  return CLOUD_TOP - CLOUD_THICKNESS * (1 - h);
}

/** Épaisseur de nuage traversée pour devenir tout blanc (unités) : le blanc vient d'un coup. */
const ENTER = 0.04;

/**
 * Entrée dans le nuage (0 → 1) pour une caméra en (x, y, z) : blanc dès qu'elle passe sous
 * la surface du nuage à sa verticale. Si elle arrive par un trou, le blanc vient quand
 * elle s'enfonce sous le milieu de la couche (le nuage l'entoure).
 */
export function cloudEntry(x: number, y: number, z: number, time: number, octaves: number) {
  if (y > CLOUD_TOP) return 0;
  const surface = cloudSurfaceAt(x, z, time, octaves);
  const inside = smoothstep(surface - y, 0, ENTER);
  const deep =
    1 - smoothstep(y, CLOUD_TOP - CLOUD_THICKNESS * 0.65, CLOUD_TOP - CLOUD_THICKNESS * 0.5);
  return Math.max(inside, deep);
}

/** Remontée : épaisseur minimale du plafond (0 → 1), sans trou, pour cacher le sommet. */
export const CEILING_FILL = 0.5;
/** Brume sous le plafond (unités) : le blanc monte en l'approchant, sans éclair. */
const MIST = 0.5;

/**
 * Remontée : présence dans le plafond de nuages (0 → 1) pour une caméra en (x, y, z). La
 * couche est la même, mais ses dômes pendent vers le bas (shaders/clouds.ts, uBelow).
 */
export function ceilingEntry(x: number, y: number, z: number, time: number, octaves: number) {
  const dome = CEILING_FILL + (1 - CEILING_FILL) * domeAt(x, z, time, octaves);
  const bottom = CEILING_TOP - CLOUD_THICKNESS * Math.min(1, dome);
  return smoothstep(y, bottom - MIST, bottom + ENTER);
}
