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
/** Hauteur du pic (sous SUMMIT, où la caméra s'arrête). */
const PEAK = 9.36;
/**
 * Le point visé glisse du pic vers la vallée à partir de là (progression f), jusqu'à
 * l'arrivée au sommet ; il finit à VIEW_DISTANCE du sommet, dans l'axe de la vallée.
 */
const TURN_FROM = 0.15;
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

type Curve = {
  angle: number;
  curve: CatmullRomCurve3;
  length: number;
  /** Part de la longueur au premier point contre la paroi, et au sommet. */
  wallAt: number;
  summitAt: number;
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
  cached = { angle, curve, length, wallAt: at(1), summitAt: at(CLIMB.length + 1) };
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
  const u = flightDistance(f, c.summitAt, c.wallAt);
  pointAt(c, u, out.position);

  // Regard. Montée : de la vue d'ensemble vers le pic, qu'il suit pendant la spirale le
  // long de la paroi. Le point visé glisse peu à peu du pic vers la vallée (au-delà du
  // pic, plus bas) : arrivé au sommet, on regarde la vallée, plongé de SUMMIT_PITCH, sans
  // virage final (viser le pic jusqu'à être dessus faisait tourner le regard d'un coup)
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
  out.lookAt.lerpVectors(target, look, MathUtils.smoothstep(f, 0, CLIMB_END * 0.35));

  // Départ : le regard replonge avec la pente, devant soi
  const toPath = MathUtils.smoothstep(f, DROP - 0.02, DROP + 0.08);
  if (toPath > 0) out.lookAt.lerp(pointAt(c, u + LOOK_AHEAD / c.length, ahead), toPath);
  return finish(f, baseFov, out);
}

/** Champ : téléobjectif → première personne pendant la montée, puis élargi par la vitesse. */
function finish(f: number, baseFov: number, out: FlightPose) {
  out.fov =
    MathUtils.lerp(baseFov, FLIGHT_FOV, MathUtils.smoothstep(f, 0.02, CLIMB_END * 0.8)) +
    FOV_BOOST * Math.pow(MathUtils.smoothstep(f, DROP, 1), 1.5);
  return out;
}
