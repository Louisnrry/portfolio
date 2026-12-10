// Vérifie le trajet du parapente (src/lib/flight.ts) au-dessus du vrai relief du GLB :
// marge sous la caméra et distance au relief le plus proche, le long de la courbe.
// Usage : pnpm mountain:flight
//
// Le trajet est une ligne droite vue du dessus : de la vue d'ensemble au sommet, puis la
// face d'en face dans la même direction. Le profil de descente (DESCENT_PROFILE) suit le
// relief relevé le long de cette ligne (bande de ±0,8), plus ~1,1 unité de marge.
import { CatmullRomCurve3, Vector3 } from "three";

import { CLOUD_TOP, DESCENT_PROFILE, flightPoints, SUMMIT } from "../../src/lib/flight.ts";
import { PATCHES } from "../../src/lib/skillsTour.ts";
import { heightmap } from "./heightmap.mjs";

const map = await heightmap(384);

// Vue d'ensemble dans le repère de l'objet, après la 5ᵉ compétence (voir MountainView)
const camera = new Vector3(8, 7, 36);
const last = PATCHES[PATCHES.length - 1].dir;
const angle = Math.atan2(camera.x, camera.z) - Math.atan2(last[0], last[2]);
const start = camera.clone().applyAxisAngle(new Vector3(0, 1, 0), -angle);
const summit = new Vector3(...SUMMIT);
const points = flightPoints(start.toArray(), SUMMIT);
const descent = new CatmullRomCurve3(
  [summit, ...points.descent, points.o, points.end].map((p) =>
    p instanceof Vector3 ? p : new Vector3(...p),
  ),
  false,
  "centripetal",
);
console.log(
  `départ ${start.toArray().map((v) => v.toFixed(2))}, direction ${points.dir.map((v) => v.toFixed(3))}`,
);
console.log(
  `montée ${start.distanceTo(summit).toFixed(1)}, descente ${descent.getLength().toFixed(1)}, ${DESCENT_PROFILE.length} points`,
);

// Distance au relief plus haut que la caméra (approchée sur la grille)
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
const check = (label, p) => {
  const clear = p.y - map.sample(p.x, p.z);
  const near = nearest(p);
  minClear = Math.min(minClear, clear);
  minNear = Math.min(minNear, near);
  return `${label}  (${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)})  marge ${clear.toFixed(2)}  relief à ${near.toFixed(2)}${p.y < CLOUD_TOP ? "  dans les nuages" : ""}`;
};
for (let i = 0; i <= 20; i++) {
  const line = check(`montée ${(i / 20).toFixed(2)}`, start.clone().lerp(summit, i / 20));
  if (i % 5 === 0) console.log(line);
}
for (let i = 0; i <= 400; i++) {
  const line = check(`descente ${(i / 400).toFixed(3)}`, descent.getPointAt(i / 400));
  if (i % 20 === 0) console.log(line);
}
console.log(`marge minimale ${minClear.toFixed(2)}, relief le plus proche ${minNear.toFixed(2)}`);
