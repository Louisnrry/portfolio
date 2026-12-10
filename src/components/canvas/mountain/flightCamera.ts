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
const view = new Vector3();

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

  // Regard : d'abord la vue d'ensemble, puis le sommet pendant la montée, puis devant soi
  summit.set(...SUMMIT).applyAxisAngle(UP, angle);
  pointAt(c, u + LOOK_AHEAD / c.length, ahead);
  const toSummit = MathUtils.smoothstep(f, 0, CLIMB_END * 0.35);
  const toPath = MathUtils.smoothstep(u, c.summitAt * 0.86, c.summitAt * 0.99);
  out.lookAt.lerpVectors(target, summit, toSummit).lerp(ahead, toPath);
  // Au sommet, on regarde la vallée (vers la sortie du couloir), puis le regard
  // replonge avec la pente
  const lift =
    MathUtils.smoothstep(f, CLIMB_END * 0.85, CLIMB_END) *
    (1 - MathUtils.smoothstep(f, DROP - 0.02, DROP + 0.08));
  if (lift > 0) {
    valley
      .set(...DESCENT[DESCENT.length - 1])
      .applyAxisAngle(UP, angle)
      .sub(out.position);
    valley.setY(0).normalize();
    view.copy(out.position).addScaledVector(valley, 4);
    view.y -= 4 * Math.tan(SUMMIT_PITCH);
    out.lookAt.lerp(view, lift);
  }

  out.fov =
    MathUtils.lerp(baseFov, FLIGHT_FOV, MathUtils.smoothstep(f, 0.02, CLIMB_END * 0.8)) +
    FOV_BOOST * Math.pow(MathUtils.smoothstep(f, DROP, 1), 1.5);
  return out;
}

/**
 * Entrée dans les nuages (0 → 1), à la fin de la descente : la caméra rase le dessus de
 * la mer de nuages, puis le papier se referme sur l'écran.
 */
export const WHITEOUT_FROM = 0.8;
export const WHITEOUT_TO = 0.98;

export function whiteoutAt(f: number) {
  return MathUtils.smoothstep(f, WHITEOUT_FROM, WHITEOUT_TO);
}

/** « Welcome to my world » : au loin dans le ciel, face au sommet, vers la vallée. */
const WELCOME_DISTANCE = 30;
/** Hauteur du texte vue du sommet : un peu sous l'horizontale, au-dessus des nuages (radians). */
const WELCOME_ELEVATION = -0.12;
/** Largeur angulaire voulue (radians, ~40°), réduite sur écran étroit. */
const WELCOME_WIDTH = 0.7;

const summitAt = new Vector3();

/**
 * Place le texte du sommet (monde) : position, point vers lequel tourner sa face, largeur.
 * Le texte est parallèle au plan de l'image vue du sommet (et non tourné vers le sommet) :
 * sinon, avec le grand champ, la perspective penche les lettres sur les côtés.
 * @param screenAspect largeur / hauteur de la vue
 */
export function welcomePlacement(
  angle: number,
  screenAspect: number,
  out: { position: Vector3; facing: Vector3; width: number },
) {
  summitAt.set(...SUMMIT).applyAxisAngle(UP, angle);
  valley
    .set(...DESCENT[DESCENT.length - 1])
    .applyAxisAngle(UP, angle)
    .sub(summitAt)
    .setY(0)
    .normalize();
  out.position
    .copy(summitAt)
    .addScaledVector(valley, WELCOME_DISTANCE * Math.cos(WELCOME_ELEVATION))
    .addScaledVector(UP, WELCOME_DISTANCE * Math.sin(WELCOME_ELEVATION));
  // Regard au sommet : vers la vallée, plongé de SUMMIT_PITCH ; la face du texte lui est opposée
  out.facing
    .copy(out.position)
    .addScaledVector(valley, -Math.cos(SUMMIT_PITCH))
    .addScaledVector(UP, Math.sin(SUMMIT_PITCH));
  // Champ horizontal au sommet (le champ vertical y vaut FLIGHT_FOV)
  const halfH = Math.atan(Math.tan(MathUtils.degToRad(FLIGHT_FOV / 2)) * screenAspect);
  const angular = Math.min(WELCOME_WIDTH, 2 * halfH * 0.85);
  out.width = 2 * WELCOME_DISTANCE * Math.tan(angular / 2);
  return out;
}
