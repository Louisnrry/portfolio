/**
 * Parcours des compétences sur la montagne (section Depths) : au scroll, la caméra
 * plonge dans un patch de neige jusqu'à une page blanche, en ressort, la montagne
 * tourne vers une autre face, et la caméra replonge dans le patch suivant.
 *
 * Module sans dépendance (lu par le DOM et par le canvas).
 */

type Vec3 = readonly [number, number, number];

export type Patch = {
  /** Centre du patch de neige, en coordonnées de l'objet (Y vers le haut). */
  point: Vec3;
  /** Direction de la caméra depuis le patch (normale adoucie, jamais verticale). */
  dir: Vec3;
  /** Distance caméra → patch quand la page remplit l'écran : fixe la taille de la page sur la neige. */
  distance: number;
};

/**
 * Les 5 patchs, dans l'ordre du parcours (la montagne tourne toujours dans le même sens).
 * Trouvés sur le GLB : grandes zones de neige, peu courbées, dégagées vers la caméra.
 */
export const PATCHES: readonly Patch[] = [
  { point: [1.03, 5.29, 3.27], dir: [0.08, 0.62, 0.78], distance: 3.8 },
  { point: [1.42, 5.49, -0.69], dir: [0.79, 0.59, 0.16], distance: 5.2 },
  { point: [3.27, 4.13, -5.18], dir: [0.4, 0.79, -0.47], distance: 4.6 },
  { point: [-0.33, 5.76, -2.95], dir: [-0.15, 0.59, -0.79], distance: 5.2 },
  { point: [-0.41, 4.98, 0.78], dir: [-0.72, 0.58, 0.37], distance: 4.6 },
];

/**
 * Découpage d'une étape (1 unité de parcours par patch) :
 * - 0 → LEAVE : on ressort du patch précédent jusqu'à la vue d'ensemble ;
 * - TURN_FROM → TURN_TO : la montagne tourne vers la face suivante ;
 * - LEAVE → ARRIVE : on plonge dans le patch ;
 * - ARRIVE → 1 : page blanche, le texte s'écrit.
 */
const LEAVE = 0.3;
const TURN_FROM = 0.1;
const TURN_TO = 0.5;
const ARRIVE = 0.8;
/** Après le dernier patch : retour à la vue d'ensemble. */
const OUTRO = 0.3;

/** Longueur du parcours, en unités (une par patch, plus la sortie finale). */
export const TOUR_LENGTH = PATCHES.length + OUTRO + 0.1;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export type TourState = {
  /** Patch dans lequel on plonge (ou dont on ressort), -1 = aucun. */
  active: number;
  /** 0 = vue d'ensemble, 1 = page blanche (caméra exactement sur la pose du patch). */
  dive: number;
  /** Rotation de la montagne : de la face `turnFrom` (-1 = rotation libre) à `turnTo`. */
  turnFrom: number;
  turnTo: number;
  turnT: number;
};

/** État du parcours pour une position s (0 → TOUR_LENGTH). */
export function tourState(s: number): TourState {
  const n = PATCHES.length;
  const k = Math.max(0, Math.min(Math.floor(s), n));
  const f = Math.max(0, s) - k;

  if (k >= n) {
    return {
      active: n - 1,
      dive: 1 - clamp01(f / OUTRO),
      turnFrom: n - 1,
      turnTo: n - 1,
      turnT: 1,
    };
  }
  const turn = { turnFrom: k - 1, turnTo: k, turnT: smoothstep(TURN_FROM, TURN_TO, f) };
  if (f < LEAVE) return { active: k - 1, dive: k > 0 ? 1 - f / LEAVE : 0, ...turn };
  return { active: k, dive: clamp01((f - LEAVE) / (ARRIVE - LEAVE)), ...turn };
}
