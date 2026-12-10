import { CatmullRomCurve3, MathUtils, Vector3 } from "three";

import {
  approachPoints,
  CLIMB,
  CLIMB_END,
  DESCENT,
  distanceToLetter,
  DROP,
  ENTRY,
  flightDistance,
  SUMMIT,
  WELCOME,
  welcomeFrame,
} from "@/lib/flight";

/**
 * Caméra de la descente en parapente : trajet de src/lib/flight.ts, du point de vue
 * d'ensemble jusque dans la neige d'une lettre de « Welcome to my world ». Le trajet est
 * dans le repère de l'objet ; la montagne ne tourne plus pendant la descente, on le passe
 * donc une fois dans le monde.
 *
 * La caméra ne tangue pas : ni roulis, ni balancement. Elle suit le trajet, l'horizon
 * reste droit ; seul le regard change de direction, en douceur.
 */

const UP = new Vector3(0, 1, 0);
/** Distance du point regardé, devant la caméra, le long du trajet. */
const LOOK_AHEAD = 2.2;
/**
 * Arrêt au sommet : on regarde vers les lettres, plongée du regard (radians, ~20°) : elles
 * sont dans le haut de l'écran, au-dessus de la mer de nuages.
 */
const SUMMIT_PITCH = 0.36;
/**
 * Finesse de la table longueur → paramètre de la courbe. Avec la valeur par défaut de
 * three (200 segments), la vitesse change par paliers : à-coups.
 */
const ARC_DIVISIONS = 12000;
/**
 * Champ vertical en vol (degrés) : on quitte le téléobjectif de la vue d'ensemble pour un
 * champ de première personne pendant la montée, puis il s'élargit avec la vitesse.
 */
export const FLIGHT_FOV = 58;
const FOV_BOOST = 12;
/** Entrée dans la lettre : la neige blanchit jusqu'au papier entre ces distances à la face. */
const WHITEN_FAR = 3;
const WHITEN_NEAR = 0.45;

/** Part de la largeur de l'écran prise au plus par la phrase, vue du sommet. */
const WELCOME_FIT = 0.85;

/**
 * Échelle des lettres pour un format d'écran (largeur / hauteur) : la phrase tient dans
 * l'écran vu du sommet (champ FLIGHT_FOV), sans dépasser sa taille nominale.
 */
export function welcomeScale(aspect: number) {
  const halfH = Math.atan(Math.tan(MathUtils.degToRad(FLIGHT_FOV / 2)) * aspect);
  const fits = 2 * WELCOME.distance * Math.tan(halfH * WELCOME_FIT);
  return Math.min(1, fits / (WELCOME.width * WELCOME.em));
}

type Curve = {
  angle: number;
  scale: number;
  curve: CatmullRomCurve3;
  length: number;
  summitAt: number;
};
let cached: Curve | null = null;

/**
 * Trajet dans le monde pour une rotation de la montagne `angle` et une échelle des
 * lettres `scale` (recalculé si l'une change).
 */
function curveFor(angle: number, scale: number, start: Vector3) {
  if (cached && Math.abs(cached.angle - angle) < 1e-6 && Math.abs(cached.scale - scale) < 1e-4)
    return cached;
  const toWorld = (p: readonly [number, number, number]) =>
    new Vector3(...p).applyAxisAngle(UP, angle);
  const points = [
    start.clone(),
    ...CLIMB.map(toWorld),
    toWorld(SUMMIT),
    ...DESCENT.map(toWorld),
    ...approachPoints(scale).map(toWorld),
  ];
  const curve = new CatmullRomCurve3(points, false, "centripetal");
  curve.arcLengthDivisions = ARC_DIVISIONS;
  // Part de la longueur parcourue au sommet (point de contrôle n° CLIMB.length + 1)
  const lengths = curve.getLengths();
  const length = lengths[lengths.length - 1];
  const index = Math.round(((CLIMB.length + 1) / (points.length - 1)) * ARC_DIVISIONS);
  cached = { angle, scale, curve, length, summitAt: lengths[index] / length };
  return cached;
}

const tangent = new Vector3();
const summit = new Vector3();
const ahead = new Vector3();
const letters = new Vector3();
const view = new Vector3();

export type FlightPose = {
  position: Vector3;
  lookAt: Vector3;
  /** Champ vertical (degrés). */
  fov: number;
  /** Entrée dans la lettre : 0 → 1 (neige devenue papier). */
  whiten: number;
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
 * @param scale   échelle des lettres (welcomeScale)
 */
export function flightPose(
  f: number,
  angle: number,
  scale: number,
  start: Vector3,
  target: Vector3,
  baseFov: number,
  out: FlightPose,
) {
  const c = curveFor(angle, scale, start);
  const u = flightDistance(f, c.summitAt, c.length);
  pointAt(c, u, out.position);

  // Regard : d'abord la vue d'ensemble, puis le sommet pendant la montée, puis devant soi
  summit.set(...SUMMIT).applyAxisAngle(UP, angle);
  pointAt(c, u + LOOK_AHEAD / c.length, ahead);
  const toSummit = MathUtils.smoothstep(f, 0, CLIMB_END * 0.35);
  const toPath = MathUtils.smoothstep(u, c.summitAt * 0.86, c.summitAt * 0.99);
  out.lookAt.lerpVectors(target, summit, toSummit).lerp(ahead, toPath);
  // Au sommet, on regarde vers les lettres, au loin, puis le regard replonge avec la pente
  const lift =
    MathUtils.smoothstep(f, CLIMB_END * 0.85, CLIMB_END) *
    (1 - MathUtils.smoothstep(f, DROP - 0.02, DROP + 0.07));
  if (lift > 0) {
    letters
      .set(...welcomeFrame(scale).origin)
      .applyAxisAngle(UP, angle)
      .sub(out.position);
    letters.setY(0).normalize();
    view.copy(out.position).addScaledVector(letters, 4);
    view.y -= 4 * Math.tan(SUMMIT_PITCH);
    out.lookAt.lerp(view, lift);
  }

  out.fov =
    MathUtils.lerp(baseFov, FLIGHT_FOV, MathUtils.smoothstep(f, 0.02, CLIMB_END * 0.8)) +
    FOV_BOOST * Math.pow(MathUtils.smoothstep(f, DROP, ENTRY), 1.5);
  out.whiten = 1 - MathUtils.smoothstep(distanceToLetter(u, c.length), WHITEN_NEAR, WHITEN_FAR);
  return out;
}
