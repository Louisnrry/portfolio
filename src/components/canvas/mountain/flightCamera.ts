import { CatmullRomCurve3, MathUtils, Vector3 } from "three";

import {
  CLIMB_END,
  DROP,
  flightDistance,
  flightPoints,
  SUMMIT,
  WELCOME_DISTANCE,
  WELCOME_SCREEN_WIDTH,
} from "@/lib/flight";

/**
 * Caméra de la descente en parapente (src/lib/flight.ts) : une ligne droite de la vue
 * d'ensemble jusqu'au-dessus du sommet, puis une courbe dans le même plan vertical (même
 * direction, vue du dessus) jusque dans le « o » de « Welcome to my world ».
 *
 * La caméra ne vire pas, ne tangue pas, ne se balance pas : seul le regard monte ou
 * descend, en douceur. Le trajet est dans le repère de l'objet ; la montagne ne tourne
 * plus pendant la descente, on le passe donc une fois dans le monde.
 */

const UP = new Vector3(0, 1, 0);
/**
 * Regard : droit devant, vers un point au-delà du message (sur la ligne du trajet), pour
 * qu'il reste dans l'image. Pendant la partie raide de la descente, il plonge un peu plus
 * (BOW, radians) vers la pente, sans jamais perdre le message de vue.
 */
const GAZE_BEYOND = 20;
const BOW = 0.28;
/**
 * Champ vertical en vol (degrés) : on quitte le téléobjectif de la vue d'ensemble pour un
 * champ de première personne pendant la montée, puis il s'élargit avec la vitesse.
 */
export const FLIGHT_FOV = 58;
const FOV_BOOST = 12;
/** Finesse de la table longueur → paramètre de la courbe (200 par défaut : à-coups). */
const ARC_DIVISIONS = 8000;

type Path = {
  angle: number;
  start: Vector3;
  summit: Vector3;
  climb: number;
  descent: CatmullRomCurve3;
  length: number;
  summitAt: number;
  dir: Vector3;
  o: Vector3;
  gaze: Vector3;
};
let cached: Path | null = null;

const v = (p: readonly number[]) => new Vector3(p[0], p[1], p[2]);

/** Trajet dans le monde pour une rotation de la montagne `angle` (recalculé s'il change). */
function pathFor(angle: number, start: Vector3) {
  if (cached && Math.abs(cached.angle - angle) < 1e-6 && cached.start.equals(start)) return cached;
  const summit = v(SUMMIT).applyAxisAngle(UP, angle);
  const points = flightPoints(start.toArray(), summit.toArray());
  const descent = new CatmullRomCurve3(
    [summit, ...points.descent.map(v), v(points.o), v(points.end)],
    false,
    "centripetal",
  );
  descent.arcLengthDivisions = ARC_DIVISIONS;
  const climb = start.distanceTo(summit);
  const length = climb + descent.getLength();
  const dir = v(points.dir);
  const o = v(points.o);
  cached = {
    angle,
    start: start.clone(),
    summit,
    climb,
    descent,
    length,
    summitAt: climb / length,
    dir,
    o,
    gaze: o.clone().addScaledVector(dir, GAZE_BEYOND),
  };
  return cached;
}

/** Point à la distance s (unités) le long du trajet : ligne droite, puis courbe. */
function pointAt(p: Path, s: number, out: Vector3) {
  if (s <= p.climb) return out.lerpVectors(p.start, p.summit, s / p.climb);
  return p.descent.getPointAt(Math.min(1, (s - p.climb) / (p.length - p.climb)), out);
}

const ahead = new Vector3();

export type FlightPose = {
  position: Vector3;
  lookAt: Vector3;
  /** Champ vertical (degrés). */
  fov: number;
  /** Distance au panneau du message, le long du trajet (négatif = traversé). */
  toWelcome: number;
};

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
  const p = pathFor(angle, start);
  const s = flightDistance(f, p.summitAt) * p.length;
  pointAt(p, s, out.position);

  // Regard droit devant, vers le message ; il plonge un peu dans la partie raide
  const horizontal = Math.hypot(p.gaze.x - out.position.x, p.gaze.z - out.position.z);
  const bow =
    BOW * MathUtils.smoothstep(f, DROP, DROP + 0.12) * (1 - MathUtils.smoothstep(f, 0.6, 0.78));
  const pitch = Math.atan2(p.gaze.y - out.position.y, horizontal) - bow;
  ahead
    .copy(out.position)
    .addScaledVector(p.dir, Math.cos(pitch) * 10)
    .addScaledVector(UP, Math.sin(pitch) * 10);
  // Au départ, on quitte en douceur le point visé par la vue d'ensemble
  out.lookAt.lerpVectors(target, ahead, MathUtils.smoothstep(f, 0, CLIMB_END * 0.6));

  out.fov =
    MathUtils.lerp(baseFov, FLIGHT_FOV, MathUtils.smoothstep(f, 0.02, CLIMB_END * 0.8)) +
    FOV_BOOST * Math.pow(MathUtils.smoothstep(f, DROP, 1), 1.5);
  out.toWelcome = p.o.clone().sub(out.position).dot(p.dir);
  return out;
}

/**
 * Plongée dans le « o » : fill = l'intérieur du « o » se remplit de papier à l'approche ;
 * paper = l'écran devient la page blanche juste avant de traverser le panneau.
 */
export function plungeAt(toWelcome: number, out: { fill: number; paper: number }) {
  out.fill = MathUtils.smoothstep(-toWelcome, -12, -3);
  out.paper = MathUtils.smoothstep(-toWelcome, -1.2, -0.25);
  return out;
}

const right = new Vector3();

/**
 * Place le panneau du message (monde) : le centre du « o » (uv `o`) tombe sur le point
 * du trajet ; le panneau est vertical, face au trajet ; largeur = WELCOME_SCREEN_WIDTH de
 * l'écran vu du sommet.
 */
export function welcomePlacement(
  angle: number,
  start: Vector3,
  screenAspect: number,
  textAspect: number,
  o: { x: number; y: number },
  out: { position: Vector3; facing: Vector3; width: number; height: number },
) {
  const p = pathFor(angle, start);
  const halfH = Math.atan(Math.tan(MathUtils.degToRad(FLIGHT_FOV / 2)) * screenAspect);
  out.width = WELCOME_SCREEN_WIDTH * 2 * WELCOME_DISTANCE * Math.tan(halfH);
  out.height = out.width / textAspect;
  right.crossVectors(p.dir, UP).normalize();
  out.position
    .copy(p.o)
    .addScaledVector(right, (0.5 - o.x) * out.width)
    .addScaledVector(UP, (0.5 - o.y) * out.height);
  out.facing.copy(out.position).sub(p.dir);
  return out;
}
