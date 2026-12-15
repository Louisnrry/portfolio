// Vérifie le trajet du parapente (src/lib/flight.ts) au-dessus du vrai relief du GLB :
// marge sous la caméra et distance au relief le plus proche, le long de la courbe.
// Usage : node scripts/mountain/flight-path.mjs
//
// Le couloir de descente a été trouvé ainsi : carte des hauteurs (heightmap.mjs) lissée
// (flou gaussien de ~1 unité), puis plus grande pente depuis l'épaule ouest du sommet
// (-0,6 ; -0,9). Tous les départs proches convergent vers la même vallée, plein ouest.
import { CatmullRomCurve3, Vector3 } from "three";

import { ASCENT, CLIMB, CLOUD_TOP, DESCENT, SUMMIT } from "../../src/lib/flight.ts";
import { PATCHES } from "../../src/lib/skillsTour.ts";
import { heightmap } from "./heightmap.mjs";

const map = await heightmap(384);

// Vue d'ensemble dans le repère de l'objet, après la 5ᵉ compétence (voir MountainView)
const camera = new Vector3(8, 7, 36);
const last = PATCHES[PATCHES.length - 1].dir;
const angle = Math.atan2(camera.x, camera.z) - Math.atan2(last[0], last[2]);
const start = camera.clone().applyAxisAngle(new Vector3(0, 1, 0), -angle);

const points = [start, ...CLIMB, SUMMIT, ...DESCENT].map((p) =>
  Array.isArray(p) ? new Vector3(...p) : p,
);
const curve = new CatmullRomCurve3(points, false, "centripetal");
console.log(
  `départ ${start.toArray().map((v) => v.toFixed(2))}, longueur ${curve.getLength().toFixed(1)}`,
);

// Distance horizontale au relief plus haut que la caméra (approchée sur la grille)
function nearest(p) {
  let best = Infinity;
  for (let dz = -2; dz <= 2; dz += 0.1) {
    for (let dx = -2; dx <= 2; dx += 0.1) {
      const y = map.sample(p.x + dx, p.z + dz);
      const d = Math.hypot(dx, dz, Math.max(0, p.y - y));
      if (d < best) best = d;
    }
  }
  return best;
}

let minClear = Infinity;
let minNear = Infinity;
const n = 400;
for (let i = 0; i <= n; i++) {
  const u = i / n;
  const p = curve.getPointAt(u);
  const clear = p.y - map.sample(p.x, p.z);
  const near = nearest(p);
  minClear = Math.min(minClear, clear);
  minNear = Math.min(minNear, near);
  if (i % 20 === 0 || clear < 0.4) {
    console.log(
      `${u.toFixed(3)}  (${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)})  marge ${clear.toFixed(2)}  relief à ${near.toFixed(2)}${p.y < CLOUD_TOP ? "  dans les nuages" : ""}`,
    );
  }
}
console.log(`marge minimale ${minClear.toFixed(2)}, relief le plus proche ${minNear.toFixed(2)}`);

// Remontée : mêmes mesures le long de ASCENT
const ascent = new CatmullRomCurve3(
  ASCENT.map((p) => new Vector3(...p)),
  false,
  "centripetal",
);
console.log(`\nremontée, longueur ${ascent.getLength().toFixed(1)}`);
let ascentClear = Infinity;
for (let i = 0; i <= 200; i++) {
  const p = ascent.getPointAt(i / 200);
  const clear = p.y - map.sample(p.x, p.z);
  ascentClear = Math.min(ascentClear, clear);
  if (i % 10 === 0 || clear < 0.4) {
    console.log(
      `${(i / 200).toFixed(3)}  (${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)})  marge ${clear.toFixed(2)}  relief à ${nearest(p).toFixed(2)}`,
    );
  }
}
console.log(`marge minimale de la remontée ${ascentClear.toFixed(2)}`);
