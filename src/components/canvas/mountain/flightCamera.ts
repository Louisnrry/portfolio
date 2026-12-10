import { CatmullRomCurve3, MathUtils, Vector3 } from "three";

import { CLIMB, CLIMB_END, CLOUD_TOP, DESCENT, DROP, flightDistance, SUMMIT } from "@/lib/flight";

/**
 * Caméra de la descente en parapente : trajet de src/lib/flight.ts, du point de vue
 * d'ensemble jusque dans les nuages. Le trajet est dans le repère de l'objet ; la
 * montagne ne tourne plus pendant la descente, on le passe donc une fois dans le monde.
 */

const UP = new Vector3(0, 1, 0);
/** Distance du point regardé, devant la caméra, le long du trajet. */
const LOOK_AHEAD = 2.2;
/** Arrêt au sommet : on regarde la vallée, plongée du regard (radians, ~30°). */
const SUMMIT_PITCH = 0.55;
/** Roulis maximal dans les virages (radians) et gain sur la courbure. */
const ROLL_MAX = 0.3;
const ROLL_GAIN = 1.1;
/**
 * Champ vertical en vol (degrés) : on quitte le téléobjectif de la vue d'ensemble pour un
 * champ de première personne pendant la montée, puis il s'élargit avec la vitesse.
 */
const FLIGHT_FOV = 58;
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
  // Part de la longueur parcourue au sommet (point de contrôle n° CLIMB.length + 1)
  const lengths = curve.getLengths(2000);
  const length = lengths[lengths.length - 1];
  const index = Math.round(((CLIMB.length + 1) / (points.length - 1)) * 2000);
  cached = { angle, curve, length, summitAt: lengths[index] / length };
  return cached;
}

const tangentA = new Vector3();
const tangentB = new Vector3();
const summit = new Vector3();
const ahead = new Vector3();
const valley = new Vector3();
const view = new Vector3();

export type FlightPose = {
  position: Vector3;
  lookAt: Vector3;
  /** Roulis (radians), positif = penché à gauche. */
  roll: number;
  /** Champ vertical (degrés). */
  fov: number;
};

/** Point du trajet à une distance u (0 → 1), prolongé en ligne droite au-delà de la fin. */
function pointAt(c: Curve, u: number, out: Vector3) {
  if (u <= 1) return c.curve.getPointAt(u, out);
  c.curve.getPointAt(1, out);
  return out.addScaledVector(c.curve.getTangentAt(1, tangentA), (u - 1) * c.length);
}

/**
 * Pose de la caméra pour une progression f (0 → 1).
 * @param start   position de la vue d'ensemble (début du trajet)
 * @param target  point visé par la vue d'ensemble
 * @param time    secondes, pour le léger balancement sous la voile (0 = aucun)
 * @param baseFov champ vertical de la vue d'ensemble (degrés)
 */
export function flightPose(
  f: number,
  angle: number,
  start: Vector3,
  target: Vector3,
  time: number,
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

  // Roulis : la voile penche dans les virages (variation du cap sur ~1 unité)
  const du = 0.5 / c.length;
  c.curve
    .getTangentAt(MathUtils.clamp(u - du, 0, 1), tangentA)
    .setY(0)
    .normalize();
  c.curve
    .getTangentAt(MathUtils.clamp(u + du, 0, 1), tangentB)
    .setY(0)
    .normalize();
  const turn = Math.atan2(
    tangentA.x * tangentB.z - tangentA.z * tangentB.x,
    tangentA.dot(tangentB),
  );
  const flying = MathUtils.smoothstep(f, 0.04, 0.15);
  // À l'arrêt au sommet, plus de vitesse : la voile se remet à plat
  out.roll = MathUtils.clamp(-turn * ROLL_GAIN * 2, -ROLL_MAX, ROLL_MAX) * flying * (1 - lift);

  // Balancement sous la voile : très léger, surtout à l'arrêt au sommet
  if (time > 0) {
    const sway = flying * (0.6 + 0.4 * lift);
    out.position.y += Math.sin(time * 0.9) * 0.03 * sway;
    out.roll += Math.sin(time * 0.7 + 1.3) * 0.015 * sway;
  }

  out.fov =
    MathUtils.lerp(baseFov, FLIGHT_FOV, MathUtils.smoothstep(f, 0.02, CLIMB_END * 0.8)) +
    FOV_BOOST * Math.pow(MathUtils.smoothstep(f, DROP, 1), 1.5);
  return out;
}

/**
 * Entrée dans la mer de nuages (0 → 1) :
 * - wisps : des nappes passent devant l'objectif dès qu'on approche du dessus ;
 * - veil  : une fois sous le dessus, tout devient laiteux (on est dans le nuage).
 * Les deux finissent en page blanche à la fin de la descente.
 */
export function whiteoutAt(f: number, height: number, out: { wisps: number; veil: number }) {
  const descending = MathUtils.smoothstep(f, DROP, 1);
  const end = MathUtils.smoothstep(f, 0.96, 1);
  const wisps = MathUtils.smoothstep(-height, -(CLOUD_TOP + 0.6), -(CLOUD_TOP - 0.7));
  const veil = MathUtils.smoothstep(-height, -CLOUD_TOP, -(CLOUD_TOP - 0.8));
  out.wisps = Math.max(wisps * descending, end);
  out.veil = Math.max(veil * descending, end);
  return out;
}
