/**
 * Descente en parapente (section Depths), après le parcours des compétences : depuis la
 * vue d'ensemble, la caméra monte jusqu'au sommet en le contournant par le nord, s'y
 * arrête un instant face à la vallée (« Welcome to my world » sort de la mer de nuages,
 * au loin, en lettres 3D), puis dévale le grand couloir de l'ouest à la première
 * personne, rase la mer de nuages jusqu'aux lettres et entre dans la neige de l'une
 * d'elles, qui devient la page blanche.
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
 * couloir, où le relief se fond déjà dans le noir, et s'étend jusqu'aux lettres.
 */
export const CLOUD_TOP = 2.6;

/** Longueur de scroll de la descente, en % de hauteur d'écran. */
export const FLIGHT_SCROLL = 1000;

/**
 * « Welcome to my world » en lettres 3D (Archivo Black), au bout de la vallée, posées
 * sur la mer de nuages, face au sommet. Repère des lettres : x le long de la ligne
 * (vers la droite vu du sommet), y vers le haut, z vers le sommet ; origine au milieu de
 * la ligne, sur la ligne de base, dans le plan de la face avant.
 */
export const WELCOME = {
  /** Distance horizontale depuis le sommet, dans l'axe de la vallée. */
  distance: 45,
  /**
   * Taille d'un em (unités) : les capitales font ~4 unités, la moitié de la montagne.
   * Réduite sur écran étroit (voir welcomeScale) pour que la phrase tienne vue du sommet.
   */
  em: 6,
  /** Largeur de la phrase (em, welcomeLetters.json). */
  width: 11.587,
  /**
   * Hauteur de la ligne de base au-dessus des nuages (em) : les lettres sont posées sur
   * la mer de nuages, seul le jambage du « y » y plonge (caché, on lirait « mv »).
   */
  lift: 0.12,
  /** Épaisseur des lettres (em). */
  depth: 0.35,
  /**
   * Point d'entrée, en em depuis l'origine : le jambage du milieu du « m » de « my »
   * (src/components/canvas/mountain/welcomeLetters.json, scripts/welcome/letters.mjs).
   */
  target: [1.3485, 0.3] as const,
  /** Distance à la face à la fin de la descente : elle remplit tout l'écran. */
  gap: 0.25,
};

export type WelcomeFrame = {
  /** Milieu de la ligne, sur la ligne de base, dans le plan de la face avant. */
  origin: Vec3;
  /** Direction de la ligne (vers la droite, vu du sommet). */
  right: Vec3;
  /** Normale de la face avant (vers le sommet). */
  normal: Vec3;
  /** Point d'entrée, sur la face avant du « m ». */
  target: Vec3;
  /** Fin du trajet, juste devant ce point. */
  end: Vec3;
};

/** Ligne de base des lettres pour une échelle donnée. */
export function welcomeBaseline(scale = 1) {
  return CLOUD_TOP + WELCOME.lift * WELCOME.em * scale;
}

/** Repère des lettres et point d'entrée, en coordonnées de l'objet, à l'échelle `scale`. */
export function welcomeFrame(scale = 1): WelcomeFrame {
  const exit = DESCENT[DESCENT.length - 1];
  let vx = exit[0] - SUMMIT[0];
  let vz = exit[2] - SUMMIT[2];
  const n = Math.hypot(vx, vz);
  vx /= n;
  vz /= n;
  const { distance, target, gap } = WELCOME;
  const em = WELCOME.em * scale;
  const baseline = welcomeBaseline(scale);
  const origin: Vec3 = [SUMMIT[0] + vx * distance, baseline, SUMMIT[2] + vz * distance];
  const right: Vec3 = [-vz, 0, vx];
  const normal: Vec3 = [-vx, 0, -vz];
  const t: Vec3 = [
    origin[0] + right[0] * target[0] * em,
    baseline + target[1] * em,
    origin[2] + right[2] * target[0] * em,
  ];
  const end: Vec3 = [t[0] + normal[0] * gap, t[1], t[2] + normal[2] * gap];
  return { origin, right, normal, target: t, end };
}

/**
 * Fin du trajet, après le couloir : on rase la mer de nuages jusqu'aux lettres, on se
 * place face au « m » et on fonce dans sa neige.
 */
export function approachPoints(scale = 1): Vec3[] {
  const exit = DESCENT[DESCENT.length - 1];
  const { target, normal, end } = welcomeFrame(scale);
  const along = (k: number, y: number): Vec3 => [
    exit[0] + (target[0] - exit[0]) * k,
    y,
    exit[2] + (target[2] - exit[2]) * k,
  ];
  return [
    along(0.35, 2.95),
    along(0.65, 3.3),
    [target[0] + normal[0] * 6, target[1], target[2] + normal[2] * 6],
    end,
  ];
}

/**
 * Découpage de la descente (progression f, 0 → 1) :
 * - 0 → CLIMB_END : montée jusqu'au sommet ;
 * - CLIMB_END → DROP : arrêt au sommet (on avance à peine, la vue s'ouvre) ;
 * - DROP → ENTRY : on dévale, de plus en plus vite, puis on rase les nuages ;
 * - ENTRY → 1 : on fonce dans la lettre, en ralentissant à l'approche (rapprochement
 *   perçu régulier, comme la plongée dans les compétences).
 */
export const CLIMB_END = 0.22;
export const DROP = 0.3;
export const ENTRY = 0.84;
/**
 * Arrêt au sommet : en y arrivant (en descendant le scroll, la première fois), le scroll
 * est bloqué le temps que « Welcome to my world » sorte des nuages, au loin.
 */
export const SUMMIT_HOLD = 0.245;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Part de l'arrêt au sommet dans la longueur du trajet après le sommet. */
const HOVER_SHARE = 0.02;
/** Accélération de la descente (exposant). */
const ACCEL = 1.7;

/**
 * Distance à la face au début de l'entrée : la vitesse en fin de descente est celle du
 * début de l'entrée (pas d'à-coup). `total` = distance à la face au début de la descente.
 */
function entryDistance(total: number, a: number) {
  const { gap } = WELCOME;
  const fall = (d: number) => ((total - d) * (a + ACCEL * (1 - a))) / (ENTRY - DROP);
  const dive = (d: number) => (d * Math.log(d / gap)) / (1 - ENTRY);
  let lo = gap * 1.01;
  let hi = total * 0.9;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (dive(mid) < fall(mid)) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

type Profile = { summitAt: number; length: number; a: number; entry: number };
let profile: Profile | null = null;

/** Réglage de la descente pour un trajet donné (gardé en cache). */
function profileFor(summitAt: number, length: number) {
  if (profile && profile.summitAt === summitAt && profile.length === length) return profile;
  const start = summitAt + (1 - summitAt) * HOVER_SHARE;
  const total = (1 - start) * length + WELCOME.gap;
  // Vitesse à la fin de l'arrêt, par unité de f (en longueur)
  const hover = (2 * (1 - summitAt) * HOVER_SHARE * length) / (DROP - CLIMB_END);
  let entry = total * 0.15;
  let a = 0;
  for (let i = 0; i < 4; i++) {
    a = clamp01((hover * (ENTRY - DROP)) / (total - entry));
    entry = entryDistance(total, a);
  }
  profile = { summitAt, length, a, entry };
  return profile;
}

/**
 * Position le long du trajet (0 → 1 de sa longueur) pour une progression f, sachant que
 * le sommet est à `summitAt` et que le trajet mesure `length`. La vitesse s'annule au
 * sommet, croît pendant la descente, puis décroît à l'approche de la lettre.
 */
export function flightDistance(f: number, summitAt: number, length: number) {
  const x = clamp01(f);
  if (x <= CLIMB_END) return summitAt * smooth(x / CLIMB_END);
  const rest = 1 - summitAt;
  if (x <= DROP) {
    // Arrêt : on glisse à peine, en partant et en repartant sans à-coup
    const t = (x - CLIMB_END) / (DROP - CLIMB_END);
    return summitAt + rest * HOVER_SHARE * t * t;
  }
  const { a, entry } = profileFor(summitAt, length);
  const { gap } = WELCOME;
  const start = summitAt + rest * HOVER_SHARE;
  const total = (1 - start) * length + gap;
  if (x <= ENTRY) {
    const t = (x - DROP) / (ENTRY - DROP);
    const eased = a * t + (1 - a) * Math.pow(t, ACCEL);
    return start + ((total - entry) * eased) / length;
  }
  // Entrée : la distance à la face décroît exponentiellement jusqu'à `gap`
  const t = (x - ENTRY) / (1 - ENTRY);
  const d = entry * Math.pow(gap / entry, t);
  return 1 - (d - gap) / length;
}

/** Distance de la caméra à la face de la lettre, pour une position u le long du trajet. */
export function distanceToLetter(u: number, length: number) {
  return (1 - u) * length + WELCOME.gap;
}
