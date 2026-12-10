import { CatmullRomCurve3, MathUtils, Vector3 } from "three";

import { CLIMB, CLIMB_END, DESCENT, DROP, flightDistance, SUMMIT } from "@/lib/flight";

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
const LOOK_AHEAD = 2.2;
/** Arrêt au sommet : on regarde la vallée, plongée du regard (radians, ~30°). */
const SUMMIT_PITCH = 0.55;
/**
 * Virage du regard à l'arrivée au sommet (progression f) : du sommet vers la vallée,
 * étalé sur ~2 écrans de scroll, jusqu'au début de l'arrêt au sommet.
 */
const TURN_FROM = 0.06;
const TURN_TO = 0.36;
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

type Curve = { angle: number; curve: CatmullRomCurve3; length: number; summitAt: number };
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
  const index = Math.round(((CLIMB.length + 1) / (points.length - 1)) * ARC_DIVISIONS);
  cached = { angle, curve, length, summitAt: lengths[index] / length };
  return cached;
}

const tangent = new Vector3();
const summit = new Vector3();
const ahead = new Vector3();
const valley = new Vector3();
const look = new Vector3();
const turnFrom = new Vector3();
const TAU = Math.PI * 2;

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
  const u = flightDistance(f, c.summitAt);
  pointAt(c, u, out.position);

  // Regard. 1. Montée : de la vue d'ensemble vers le sommet
  if (f <= TURN_FROM) {
    climbLook(f, angle, target, out.lookAt);
    return finish(f, baseFov, out);
  }

  // 2. Arrivée au sommet : le regard tourne, à vitesse régulière, de la direction du
  //    sommet (figée en début de virage) vers la vallée. On ne vise plus le sommet de
  //    près : la caméra y arrive, sa direction tournait d'un coup (~500° par écran)
  pointAt(c, flightDistance(TURN_FROM, c.summitAt), turnFrom);
  climbLook(TURN_FROM, angle, target, look);
  look.sub(turnFrom);
  const fromYaw = Math.atan2(look.x, look.z);
  const fromPitch = Math.atan2(look.y, Math.hypot(look.x, look.z));
  // Direction de la vallée vue du sommet (fixe : elle ne tourne pas avec la caméra)
  summit.set(...SUMMIT).applyAxisAngle(UP, angle);
  valley
    .set(...DESCENT[DESCENT.length - 1])
    .applyAxisAngle(UP, angle)
    .sub(summit);
  const valleyYaw = Math.atan2(valley.x, valley.z);
  // La montée contourne le sommet par le nord : le regard tourne dans le sens des
  // aiguilles d'une montre (lacet décroissant), on garde ce sens jusqu'à la vallée
  let turn = valleyYaw - fromYaw;
  turn = turn - TAU * Math.ceil(turn / TAU);
  const t = MathUtils.smootherstep(f, TURN_FROM, TURN_TO);
  let yaw = fromYaw + turn * t;
  let pitch = MathUtils.lerp(fromPitch, -SUMMIT_PITCH, t);

  // 3. Départ : le regard replonge avec la pente, devant soi
  const toPath = MathUtils.smoothstep(f, DROP - 0.02, DROP + 0.08);
  if (toPath > 0) {
    const u = flightDistance(f, c.summitAt);
    pointAt(c, u + LOOK_AHEAD / c.length, ahead).sub(out.position);
    const aheadYaw = Math.atan2(ahead.x, ahead.z);
    const aheadPitch = Math.atan2(ahead.y, Math.hypot(ahead.x, ahead.z));
    let d = aheadYaw - yaw;
    d -= TAU * Math.round(d / TAU);
    yaw += d * toPath;
    pitch = MathUtils.lerp(pitch, aheadPitch, toPath);
  }
  out.lookAt
    .set(Math.cos(pitch) * Math.sin(yaw), Math.sin(pitch), Math.cos(pitch) * Math.cos(yaw))
    .add(out.position);
  return finish(f, baseFov, out);
}

/** Montée : regard de la vue d'ensemble vers le sommet (point visé). */
function climbLook(f: number, angle: number, target: Vector3, out: Vector3) {
  summit.set(...SUMMIT).applyAxisAngle(UP, angle);
  out.lerpVectors(target, summit, MathUtils.smoothstep(f, 0, CLIMB_END * 0.35));
  return out;
}

/** Champ : téléobjectif → première personne pendant la montée, puis élargi par la vitesse. */
function finish(f: number, baseFov: number, out: FlightPose) {
  out.fov =
    MathUtils.lerp(baseFov, FLIGHT_FOV, MathUtils.smoothstep(f, 0.02, CLIMB_END * 0.8)) +
    FOV_BOOST * Math.pow(MathUtils.smoothstep(f, DROP, 1), 1.5);
  return out;
}
