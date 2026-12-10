/**
 * Descente en parapente (section Depths), après le parcours des compétences, **tout droit** :
 * depuis la vue d'ensemble, la caméra monte en ligne droite jusqu'au-dessus du sommet,
 * s'y arrête (« Welcome to my world » s'écrit au loin, droit devant), puis bascule et
 * dévale la face d'en face dans la même direction, file au-dessus de la mer de nuages
 * vers le message et plonge dans le « o » de « to » (le plus proche du centre), qui devient la page blanche.
 * Vu du dessus, tout le trajet est une seule ligne droite : la caméra ne vire jamais.
 *
 * Module sans dépendance (lu par le DOM, le canvas et scripts/mountain/flight-path.mjs).
 */

type Vec3 = readonly [number, number, number];

/** Au-dessus du sommet (9,36), coordonnées de l'objet (Y vers le haut) : l'arrêt. */
export const SUMMIT: Vec3 = [-0.09, 10.15, -1.56];

/**
 * Descente, dans le prolongement de la montée : [distance horizontale depuis le sommet,
 * hauteur]. La direction est celle de la vue d'ensemble vers le sommet (calculée à
 * l'exécution). Hauteurs : relief relevé le long de cette ligne sur le GLB (bande de
 * ±0,8), plus ~1,1 unité de marge (voir scripts/mountain/flight-path.mjs). Au-delà du pied
 * de la montagne (~9 unités), on file au-dessus de la mer de nuages jusqu'au message.
 */
export const DESCENT_PROFILE: readonly (readonly [number, number])[] = [
  [1, 9.0],
  [2, 7.85],
  [3, 6.9],
  [4, 6.05],
  [5, 5.25],
  [6, 4.6],
  [7, 4.25],
  [8, 4.05],
  [10, 3.95],
  [16, 4.05],
  [24, 4.15],
];

/**
 * « Welcome to my world » : panneau vertical face au trajet, à WELCOME_DISTANCE du sommet,
 * le centre du « o » visé (le plus proche du centre de la phrase) à la hauteur WELCOME_O_HEIGHT. Le trajet finit dans ce
 * « o » et le traverse un peu (WELCOME_THROUGH).
 */
export const WELCOME_DISTANCE = 34;
export const WELCOME_O_HEIGHT = 4.2;
export const WELCOME_THROUGH = 1.5;
/** Largeur du message vu du sommet, en part de la largeur de l'écran. */
export const WELCOME_SCREEN_WIDTH = 0.8;

/**
 * Dessus de la mer de nuages (hauteur, coordonnées de l'objet) : elle remplit le bas du
 * couloir, où le relief se fond déjà dans le noir.
 */
export const CLOUD_TOP = 2.6;

/** Longueur de scroll de la descente, en % de hauteur d'écran. */
export const FLIGHT_SCROLL = 700;

/**
 * Découpage de la descente (progression f, 0 → 1) :
 * - 0 → CLIMB_END : montée jusqu'au sommet ;
 * - CLIMB_END → DROP : arrêt au sommet (on avance à peine, la vue s'ouvre) ;
 * - DROP → 1 : on dévale, de plus en plus vite, jusque dans le « o » du message.
 */
export const CLIMB_END = 0.3;
export const DROP = 0.4;
/**
 * Arrêt au sommet : en y arrivant (en descendant le scroll, la première fois), le scroll
 * est bloqué le temps d'écrire « Welcome to my world » au loin.
 */
export const SUMMIT_HOLD = 0.33;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Part de l'arrêt au sommet dans la longueur du trajet après le sommet. */
const HOVER_SHARE = 0.008;

/**
 * Position le long du trajet (0 → 1 de sa longueur) pour une progression f, sachant que
 * le sommet est à `summitAt`. La vitesse s'annule au sommet et croît pendant la descente.
 */
export function flightDistance(f: number, summitAt: number) {
  const x = clamp01(f);
  if (x <= CLIMB_END) return summitAt * smooth(x / CLIMB_END);
  const rest = 1 - summitAt;
  if (x <= DROP) {
    // Arrêt : on glisse à peine, en partant et en repartant sans à-coup
    const t = (x - CLIMB_END) / (DROP - CLIMB_END);
    return summitAt + rest * HOVER_SHARE * t * t;
  }
  // Descente : vitesse continue avec la fin de l'arrêt, puis accélération
  const t = (x - DROP) / (1 - DROP);
  const a = clamp01((2 * HOVER_SHARE * (1 - DROP)) / ((DROP - CLIMB_END) * (1 - HOVER_SHARE)));
  const eased = a * t + (1 - a) * Math.pow(t, 1.7);
  return summitAt + rest * (HOVER_SHARE + (1 - HOVER_SHARE) * eased);
}

/**
 * Points du trajet dans un repère quelconque (objet ou monde) : départ (vue d'ensemble),
 * sommet, descente, centre du « o » et fin (au-delà du « o »). La direction est celle du
 * départ vers le sommet, à l'horizontale ; tout le trajet reste sur cette ligne.
 */
export function flightPoints(start: Vec3, summit: Vec3) {
  const dx = summit[0] - start[0];
  const dz = summit[2] - start[2];
  const len = Math.hypot(dx, dz) || 1;
  const dir: Vec3 = [dx / len, 0, dz / len];
  const at = (t: number, y: number): Vec3 => [summit[0] + dir[0] * t, y, summit[2] + dir[2] * t];
  const descent = DESCENT_PROFILE.map(([t, y]) => at(t, y));
  const o = at(WELCOME_DISTANCE, WELCOME_O_HEIGHT);
  const end = at(WELCOME_DISTANCE + WELCOME_THROUGH, WELCOME_O_HEIGHT);
  return { dir, descent, o, end };
}
