/**
 * Descente en parapente (section Depths), après le parcours des compétences : depuis la
 * vue d'ensemble, la caméra monte jusqu'au sommet en le contournant par le nord, s'y
 * arrête un instant face à la vallée, puis dévale le grand couloir de l'ouest à la
 * première personne, rase la mer de nuages qui remplit le bas de la vallée, puis pique
 * dedans : en traversant sa surface, l'écran devient la page blanche.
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
  [-4.35, 8.3, -0.31],
  [-3.58, 8.8, -2.72],
  [-1.65, 9.3, -4.13],
  [0.57, 9.8, -3.96],
  [1.7, 10.3, -2.71],
  [1.73, 10.6, -1.71],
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
  // Puis on pique dans la mer de nuages : l'écran devient blanc en traversant sa surface
  [-10.9, 2.66, 0.0],
  [-12.0, 2.2, -0.05],
  [-12.8, 1.55, -0.1],
];

/**
 * Dessus de la mer de nuages (hauteur, coordonnées de l'objet) : elle remplit le bas du
 * couloir, où le relief se fond déjà dans le noir.
 */
export const CLOUD_TOP = 2.6;

/** Longueur de scroll de la descente, en % de hauteur d'écran. */
export const FLIGHT_SCROLL = 1000;

/**
 * Découpage de la descente (progression f, 0 → 1) :
 * - 0 → CLIMB_END : montée jusqu'au sommet ;
 * - CLIMB_END → DROP : arrêt au sommet (on avance à peine, la vue s'ouvre) ;
 * - DROP → 1 : on dévale, de plus en plus vite, on rase les nuages puis on pique dedans.
 */
export const CLIMB_END = 0.45;
export const DROP = 0.51;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/**
 * Montée : part du temps passée à rejoindre la paroi depuis la vue d'ensemble (une
 * longue ligne droite, parcourue vite) ; le reste est pour la spirale le long de la
 * paroi, parcourue lentement (de près, la montagne défile vite).
 */
const APPROACH_TIME = 0.3;

/** Courbe de Hermite cubique entre (0, p0, pente m0) et (1, p1, pente m1). */
function hermite(t: number, p0: number, p1: number, m0: number, m1: number) {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * p1 + (t3 - t2) * m1
  );
}

/**
 * Montée : part de la longueur jusqu'au sommet (0 → 1) pour un temps s (0 → 1). La
 * vitesse part de 0, est grande sur l'approche, ralentit en douceur avant la paroi,
 * reste douce pendant la spirale et s'annule au sommet. `share` = part de la longueur
 * faite pendant l'approche (jusqu'au premier point de CLIMB).
 */
function climbAt(s: number, share: number) {
  const x = clamp01(s);
  // Vitesse en arrivant contre la paroi : la vitesse moyenne de la spirale
  const wall = (1.5 * (1 - share)) / (1 - APPROACH_TIME);
  if (x <= APPROACH_TIME) return hermite(x / APPROACH_TIME, 0, share, 0, wall * APPROACH_TIME);
  return hermite(
    (x - APPROACH_TIME) / (1 - APPROACH_TIME),
    share,
    1,
    wall * (1 - APPROACH_TIME),
    0,
  );
}

/** Part de l'arrêt au sommet dans la longueur du trajet après le sommet. */
const HOVER_SHARE = 0.03;

/**
 * Position le long du trajet (0 → 1 de sa longueur) pour une progression f, sachant que
 * le sommet est à `summitAt` et l'arrivée contre la paroi (premier point de CLIMB) à
 * `wallAt`. La vitesse s'annule au sommet et croît pendant la descente.
 */
export function flightDistance(f: number, summitAt: number, wallAt: number) {
  const x = clamp01(f);
  if (x <= CLIMB_END) return summitAt * climbAt(x / CLIMB_END, wallAt / summitAt);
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
