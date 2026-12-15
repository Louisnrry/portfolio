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
export const FLIGHT_SCROLL = 960;

/**
 * Découpage de la descente (progression f, 0 → 1) :
 * - 0 → CLIMB_END : montée jusqu'au sommet ;
 * - CLIMB_END → DROP : arrêt au sommet (on avance à peine, la vue s'ouvre) ;
 * - DROP → 1 : on dévale, de plus en plus vite, on rase les nuages puis on pique dedans.
 */
export const CLIMB_END = 0.46;
export const DROP = 0.49;

/**
 * Progression où la page « Projets » s'écrit : la caméra est assez enfoncée dans la couche
 * pour que l'écran soit tout blanc, même entrée par un trou (cloudEntry, src/lib/clouds.ts).
 */
export const PAGE_AT = 0.985;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** Part de l'arrêt au sommet dans la longueur du trajet après le sommet. */
const HOVER_SHARE = 0.015;

/**
 * Position le long du trajet (0 → 1 de sa longueur) pour une progression f, sachant que
 * le sommet est à `summitAt`. Montée à vitesse constante : son allure réelle (départ et
 * arrivée en douceur, lenteur là où le regard tourne) est réglée par flightCamera.ts, qui
 * mesure aussi la rotation du regard. La vitesse s'annule au sommet et croît pendant la
 * descente.
 */
export function flightDistance(f: number, summitAt: number) {
  const x = clamp01(f);
  if (x <= CLIMB_END) return (summitAt * x) / CLIMB_END;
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
 * Remontée, après la page « Projets » : pendant que l'écran est blanc, la caméra passe au
 * fond de la vallée et la couche de nuages près du sommet, où elle sert de plafond. La brume
 * se dissipe, puis la caméra avance vers la paroi et remonte le couloir de la descente en
 * sens inverse. Elle ne descend jamais : la hauteur des points ne fait que croître. Elle
 * rentre dans le nuage au sommet : page blanche.
 */
export const ASCENT: readonly Vec3[] = [
  // Au fond de la vallée, avec du recul : la montagne entière se dresse devant
  [-13.5, 1.0, 0.0],
  [-11.5, 1.35, 0.0],
  [-9.6, 1.85, 0.06],
  // Le couloir de la descente (DESCENT), à l'envers
  [-7.25, 2.45, 0.25],
  [-4.85, 3.2, 0.15],
  [-3.65, 4.0, 0.45],
  [-2.5, 5.35, 0.6],
  [-1.5, 6.8, 0.05],
  [-0.95, 8.4, -0.55],
  [-0.85, 8.75, -0.65],
];

/** Dessus de la couche pendant la remontée : elle cache le sommet (9,36). */
export const CEILING_TOP = 8.6;

/** Longueur de scroll de la remontée, en % de hauteur d'écran. */
export const ASCENT_SCROLL = 400;

/** Début de la remontée (progression a, 0 → 1) : le texte « Projets » s'en va, sur papier. */
export const ASCENT_LEAVE = 0.1;

/** Progression où la brume du départ est entièrement dissipée. */
export const ASCENT_CLEAR = 0.36;

/** Progression où l'écran est blanc à coup sûr : la dernière page blanche, au sommet. */
export const ASCENT_PAGE_AT = 0.97;

/** Vitesse de l'approche dans la vallée, par rapport à celle de la remontée le long de la paroi. */
const APPROACH_SPEED = 1.5;
const SLOW_FROM = 0.2;
const SLOW_TO = 0.5;

/**
 * Position le long de ASCENT (0 → 1 de sa longueur) pour une progression t (0 → 1) : on
 * avance vers la paroi, puis on ralentit en douceur jusqu'à une allure régulière.
 */
export function ascentDistance(t: number) {
  const travelled = (x: number) => {
    const k = clamp01((x - SLOW_FROM) / (SLOW_TO - SLOW_FROM));
    // Intégrale d'un smoothstep : le ralentissement cumulé
    const slowed = (SLOW_TO - SLOW_FROM) * (k ** 3 - k ** 4 / 2) + Math.max(0, x - SLOW_TO);
    return APPROACH_SPEED * x - (APPROACH_SPEED - 1) * slowed;
  };
  return travelled(clamp01(t)) / travelled(1);
}
