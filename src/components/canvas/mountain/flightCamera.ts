import { CatmullRomCurve3, MathUtils, Vector3 } from "three";

import {
  ASCENT,
  ascentDistance,
  CLIMB,
  CLIMB_END,
  DESCENT,
  DROP,
  flightDistance,
  SUMMIT,
} from "@/lib/flight";

/**
 * Caméra de la descente en parapente : trajet de src/lib/flight.ts, du point de vue
 * d'ensemble jusque dans les nuages. Le trajet est dans le repère de l'objet ; la
 * montagne ne tourne plus pendant la descente, on le passe donc une fois dans le monde.
 *
 * La caméra ne tangue pas : ni roulis, ni balancement. Elle suit le trajet, l'horizon
 * reste droit ; seul le regard change de direction, en douceur.
 */

const UP = new Vector3(0, 1, 0);
/** Distance du point regardé, devant la caméra, le long du trajet. */
const LOOK_AHEAD = 6;
/** Arrêt au sommet : on regarde la vallée, plongée du regard (radians, ~30°). */
const SUMMIT_PITCH = 0.55;
/** Hauteur du pic (sous SUMMIT, où la caméra s'arrête). */
const PEAK = 9.36;
/**
 * Le point visé glisse du pic vers la vallée à partir de là (progression f), jusqu'à
 * l'arrivée au sommet ; il finit à VIEW_DISTANCE du sommet, dans l'axe de la vallée.
 */
const TURN_FROM = 0.4;
const VIEW_DISTANCE = 4;
/**
 * Finesse de la table longueur → paramètre de la courbe. Avec la valeur par défaut de
 * three (200 segments, ~0,3 unité chacun), la vitesse change par paliers : à-coups.
 */
const ARC_DIVISIONS = 8000;
/**
 * Champ vertical en vol (degrés) : on quitte le téléobjectif de la vue d'ensemble pour un
 * champ de première personne pendant la montée, puis il s'élargit avec la vitesse.
 */
export const FLIGHT_FOV = 58;
const FOV_BOOST = 12;

/**
 * Allure de la montée : une unité de distance « coûte » autant que 1/TURN_WEIGHT radian
 * de rotation du regard, et le coût avance à vitesse régulière au scroll. La spirale
 * autour du pic, où le regard tourne beaucoup, prend donc plus de scroll ; l'approche en
 * ligne droite, où il ne tourne pas, en prend moins.
 */
const TURN_WEIGHT = 60;
/** Finesse de la table coût → progression de la montée. */
const WARP_STEPS = 1500;
/** Montée : part du scroll pour prendre de l'élan, et pour freiner avant le sommet. */
const CLIMB_ACCEL = 0.12;
const CLIMB_BRAKE = 0.22;

type Curve = {
  angle: number;
  curve: CatmullRomCurve3;
  length: number;
  /** Part de la longueur au sommet. */
  summitAt: number;
  /** Coût cumulé de la montée (WARP_STEPS + 1 valeurs, de 0 à CLIMB_END), calculé une fois. */
  cost: Float32Array | null;
};
let cached: Curve | null = null;

/** Trajet dans le monde pour une rotation de la montagne `angle` (recalculé s'il change). */
function curveFor(angle: number, start: Vector3) {
  if (cached && Math.abs(cached.angle - angle) < 1e-6) return cached;
  const toWorld = (p: readonly [number, number, number]) =>
    new Vector3(...p).applyAxisAngle(UP, angle);
  const points = [start.clone(), ...CLIMB.map(toWorld), toWorld(SUMMIT), ...DESCENT.map(toWorld)];
  const curve = new CatmullRomCurve3(points, false, "centripetal");
  curve.arcLengthDivisions = ARC_DIVISIONS;
  // Part de la longueur parcourue au sommet (point de contrôle n° CLIMB.length + 1)
  const lengths = curve.getLengths();
  const length = lengths[lengths.length - 1];
  const at = (k: number) => lengths[Math.round((k / (points.length - 1)) * ARC_DIVISIONS)] / length;
  cached = { angle, curve, length, summitAt: at(CLIMB.length + 1), cost: null };
  return cached;
}

const tangent = new Vector3();
const summit = new Vector3();
const ahead = new Vector3();
const valley = new Vector3();
const look = new Vector3();

export type FlightPose = {
  position: Vector3;
  lookAt: Vector3;
  /** Champ vertical (degrés). */
  fov: number;
};

/** Point du trajet à une distance u (0 → 1), prolongé en ligne droite au-delà de la fin. */
function pointAt(c: Curve, u: number, out: Vector3) {
  if (u <= 1) return c.curve.getPointAt(u, out);
  c.curve.getPointAt(1, out);
  return out.addScaledVector(c.curve.getTangentAt(1, tangent), (u - 1) * c.length);
}

/** Point visé, non lissé, depuis la position `position` à la progression f. */
function rawLook(c: Curve, f: number, u: number, angle: number, target: Vector3, out: Vector3) {
  // Montée : de la vue d'ensemble vers le pic, qu'il suit pendant la spirale le long de la
  // paroi. Le point visé glisse peu à peu du pic vers la vallée (au-delà du pic, plus
  // bas) : arrivé au sommet, on regarde la vallée, plongé de SUMMIT_PITCH, sans virage
  // final (viser le pic jusqu'à être dessus faisait tourner le regard d'un coup)
  summit.set(SUMMIT[0], PEAK, SUMMIT[2]).applyAxisAngle(UP, angle);
  valley
    .set(...DESCENT[DESCENT.length - 1])
    .applyAxisAngle(UP, angle)
    .sub(summit)
    .setY(0)
    .normalize();
  const toValley = MathUtils.smootherstep(f, TURN_FROM, CLIMB_END);
  look
    .copy(summit)
    .addScaledVector(valley, VIEW_DISTANCE * toValley)
    .addScaledVector(UP, (SUMMIT[1] - PEAK - VIEW_DISTANCE * Math.tan(SUMMIT_PITCH)) * toValley);
  out.lerpVectors(target, look, MathUtils.smoothstep(f, 0, CLIMB_END * 0.35));

  // Départ : le regard replonge avec la pente, devant soi
  const toPath = MathUtils.smoothstep(f, DROP - 0.02, DROP + 0.08);
  if (toPath > 0) out.lerp(pointAt(c, u + LOOK_AHEAD / c.length, ahead), toPath);
  return out;
}

/** Position et point visé de base (montée à vitesse constante, sans lissage). */
function basePose(c: Curve, f: number, angle: number, target: Vector3, pos: Vector3, at: Vector3) {
  const u = flightDistance(f, c.summitAt);
  pointAt(c, u, pos);
  return rawLook(c, f, u, angle, target, at);
}

/** Avancement 0 → 1 de la montée au scroll : élan, vitesse régulière, freinage. */
function climbEase(t: number) {
  const top = 1 / (1 - CLIMB_ACCEL / 2 - CLIMB_BRAKE / 2);
  if (t < CLIMB_ACCEL) return (top * t * t) / (2 * CLIMB_ACCEL);
  if (t > 1 - CLIMB_BRAKE) return 1 - (top * (1 - t) ** 2) / (2 * CLIMB_BRAKE);
  return top * (t - CLIMB_ACCEL / 2);
}

const warpPos = new Vector3();
const warpLook = new Vector3();
const warpDir = new Vector3();
const warpPrevPos = new Vector3();
const warpPrevDir = new Vector3();

/**
 * Progression réelle pour une progression f au scroll : pendant la montée, le coût
 * (distance + rotation du regard, TURN_WEIGHT) avance selon climbEase. Ensuite, inchangée.
 */
function warp(c: Curve, f: number, angle: number, target: Vector3) {
  if (f >= CLIMB_END) return f;
  if (!c.cost) {
    const cost = new Float32Array(WARP_STEPS + 1);
    for (let i = 0; i <= WARP_STEPS; i++) {
      basePose(c, (i / WARP_STEPS) * CLIMB_END, angle, target, warpPos, warpLook);
      warpDir.subVectors(warpLook, warpPos).normalize();
      if (i > 0) {
        const turn = warpDir.angleTo(warpPrevDir);
        cost[i] = cost[i - 1] + warpPos.distanceTo(warpPrevPos) + TURN_WEIGHT * turn;
      }
      warpPrevPos.copy(warpPos);
      warpPrevDir.copy(warpDir);
    }
    c.cost = cost;
  }
  const cost = c.cost;
  const goal = climbEase(Math.max(0, f) / CLIMB_END) * cost[WARP_STEPS];
  // Recherche dichotomique, puis interpolation linéaire entre deux pas
  let lo = 0;
  let hi = WARP_STEPS;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (cost[mid] < goal) lo = mid;
    else hi = mid;
  }
  const span = cost[hi] - cost[lo];
  return ((lo + (span > 0 ? (goal - cost[lo]) / span : 0)) / WARP_STEPS) * CLIMB_END;
}

/**
 * Lissage du regard : la direction regardée est la moyenne (pondérée en cloche) des
 * directions sur ±SMOOTH_SPAN de progression autour de f. Le regard tourne ainsi à
 * vitesse régulière : sans lissage, la spirale autour du pic le faisait tourner jusqu'à
 * 140° par écran de scroll, et le départ de la descente piquait du nez puis se relevait.
 */
const SMOOTH_SPAN = 0.08;
const SMOOTH_SAMPLES = 6;
/** Pas de lissage au tout début : le regard part exactement de la vue d'ensemble. */
const SMOOTH_IN = 0.1;

const samplePos = new Vector3();
const sampleLook = new Vector3();
const sampleDir = new Vector3();
const dir = new Vector3();

/**
 * Pose de la caméra pour une progression f (0 → 1).
 * @param start   position de la vue d'ensemble (début du trajet)
 * @param target  point visé par la vue d'ensemble
 * @param baseFov champ vertical de la vue d'ensemble (degrés)
 */
export function flightPose(
  f: number,
  angle: number,
  start: Vector3,
  target: Vector3,
  baseFov: number,
  out: FlightPose,
) {
  const c = curveFor(angle, start);
  const fw = warp(c, f, angle, target);
  basePose(c, fw, angle, target, out.position, sampleLook);
  // Distance du point visé : celle du regard non lissé (le champ n'en dépend pas)
  const distance = sampleLook.distanceTo(out.position);

  const span = SMOOTH_SPAN * MathUtils.smoothstep(f, 0, SMOOTH_IN);
  dir.set(0, 0, 0);
  for (let k = -SMOOTH_SAMPLES; k <= SMOOTH_SAMPLES; k++) {
    const fk = MathUtils.clamp(f + (span * k) / SMOOTH_SAMPLES, 0, 1);
    basePose(c, warp(c, fk, angle, target), angle, target, samplePos, sampleLook);
    const weight = Math.exp(-2 * (k / SMOOTH_SAMPLES) ** 2);
    dir.addScaledVector(sampleDir.subVectors(sampleLook, samplePos).normalize(), weight);
  }
  out.lookAt.copy(out.position).addScaledVector(dir.normalize(), distance);
  return finish(fw, baseFov, out);
}

/** Champ : téléobjectif → première personne pendant la montée, puis élargi par la vitesse. */
function finish(f: number, baseFov: number, out: FlightPose) {
  out.fov =
    MathUtils.lerp(baseFov, FLIGHT_FOV, MathUtils.smoothstep(f, 0.02, CLIMB_END * 0.8)) +
    FOV_BOOST * Math.pow(MathUtils.smoothstep(f, DROP, 1), 1.5);
  return out;
}

/** Hauteur visée sur l'axe du pic : à mi-pente depuis la vallée, puis là où le nuage le cache. */
const ASCENT_LOOK_LOW = 4.8;
const ASCENT_LOOK_HIGH = 8;
/** Trajet de la remontée, dans le repère de l'objet (il ne dépend d'aucune rotation). */
const ascentCurve = new CatmullRomCurve3(
  ASCENT.map((p) => new Vector3(...p)),
  false,
  "centripetal",
);
ascentCurve.arcLengthDivisions = 2000;

/**
 * Pose de la caméra pendant la remontée (t : 0 → 1, du fond de la vallée au sommet). Le
 * regard vise toujours l'axe du pic : il ne fait que se lever, sans virage ni roulis.
 */
export function ascentPose(t: number, angle: number, out: FlightPose) {
  ascentCurve.getPointAt(ascentDistance(t), out.position).applyAxisAngle(UP, angle);
  const height = MathUtils.lerp(
    ASCENT_LOOK_LOW,
    ASCENT_LOOK_HIGH,
    MathUtils.smootherstep(t, 0.1, 0.9),
  );
  out.lookAt.set(SUMMIT[0], height, SUMMIT[2]).applyAxisAngle(UP, angle);
  out.fov = FLIGHT_FOV;
  return out;
}
