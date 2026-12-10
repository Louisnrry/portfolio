/**
 * Descente en parapente (section Depths), après le parcours des compétences : depuis la
 * vue d'ensemble, la caméra monte jusqu'au sommet en le contournant par le nord, s'y
 * arrête un instant face à la vallée, puis dévale le grand couloir de l'ouest à la
 * première personne, rase la mer de nuages qui remplit le bas de la vallée, et le papier
 * se referme sur l'écran.
 *
 * Module sans dépendance (lu par le DOM, le canvas et scripts/mountain/flight-path.mjs).
 */

type Vec3 = readonly [number, number, number];

/**
 * Points de passage, en coordonnées de l'objet (Y vers le haut), après la vue d'ensemble
 * (premier point, calculé à l'exécution). Le couloir de descente suit le fond de vallée
 * trouvé sur le GLB (plus grande pente d'une carte des hauteurs lissée, voir
 * scripts/mountain/flight-path.mjs), à distance moyenne du relief.
 */
export const CLIMB: readonly Vec3[] = [
  [-15, 10.5, 2],
  [-6, 11.6, -5.2],
  [1.4, 11.4, -4.4],
  [1.9, 10.7, -1.6],
];

/** Au-dessus du sommet (9,36), face à la vallée : l'arrêt avant la descente. */
export const SUMMIT: Vec3 = [-0.1, 10.15, -1.45];

export const DESCENT: readonly Vec3[] = [
  [-0.75, 9.2, -0.75],
  [-1.55, 6.9, 0.05],
  [-2.5, 5.2, 0.6],
  [-3.65, 3.9, 0.45],
  [-4.85, 3.25, 0.15],
  [-6.05, 3.05, 0.1],
  // Le bas du couloir est sous la mer de nuages : on en rase le dessus
  [-7.25, 2.92, 0.25],
  [-8.5, 2.82, 0.18],
  [-9.7, 2.76, 0.06],
  [-11.2, 2.72, 0.0],
];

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
 * - DROP → 1 : on dévale, de plus en plus vite, jusqu'à raser les nuages.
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
const HOVER_SHARE = 0.03;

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
