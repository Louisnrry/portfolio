/**
 * Blocage temporaire du scroll, demandé par une section et appliqué par SmoothScroll (Lenis).
 * Utilisé par l'accueil (on ne peut pas scroller tant que le nom n'est pas écrit, retour
 * en haut). Le blocage peut aussi se faire sur place (toTop: false) : c'est le frein
 * (brakeScroll) de l'arrivée sur chaque page blanche des compétences.
 * L'état est gardé ici car la section peut le demander avant que Lenis n'existe.
 */
let locked = false;
let toTop = true;
let at: number | null = null;
const listeners = new Set<() => void>();

/**
 * @param options.toTop au blocage, revenir en haut de la page (par défaut) ; sinon le
 * scroll s'arrête là où il est, ou à `at`.
 * @param options.at position de scroll (px) où s'arrêter, si toTop vaut false.
 */
export function setScrollLocked(
  value: boolean,
  options: { toTop?: boolean; at?: number | null } = {},
) {
  if (locked === value) return;
  locked = value;
  toTop = options.toTop ?? true;
  at = options.at ?? null;
  listeners.forEach((listener) => listener());
}

export function isScrollLocked() {
  return locked;
}

/** Le blocage en cours ramène-t-il en haut de la page ? */
export function isScrollLockToTop() {
  return toTop;
}

/** Position de scroll où le blocage en cours s'arrête (null = sur place ou en haut). */
export function scrollLockAt() {
  return at;
}

export function onScrollLockChange(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Frein (brakeScroll) : durée du blocage visible (ms). */
const BRAKE_HOLD = 150;
/** Silence de la molette (ms) au-delà duquel un nouveau geste commence. */
const BRAKE_QUIET = 80;
/** Durée maximale pendant laquelle la fin de l'élan est ignorée (ms). */
const BRAKE_MAX = 1500;
/** Un événement plus fort que le précédent de ce facteur : nouveau geste, pas l'inertie. */
const BRAKE_RISE = 1.5;

/** Fin d'élan à ignorer : instant limite, dernier événement de molette et sa force. */
let swallowUntil = 0;
let lastWheel = 0;
let lastDelta = 0;

/**
 * Coupe l'élan du scroll et le cale sur `y` (px) : un gros coup de molette ou de trackpad
 * s'arrête là et il faut scroller à nouveau pour repartir. Le scroll est bloqué
 * BRAKE_HOLD, puis la fin de l'élan du même geste (inertie du trackpad, qui décroît sans
 * pause) est ignorée par swallowWheel ; un nouveau geste repart aussitôt. Sans effet si
 * un autre blocage est déjà en cours.
 * @returns une fonction qui relâche le frein tout de suite.
 */
export function brakeScroll(y: number) {
  if (locked) return () => {};
  setScrollLocked(true, { toTop: false, at: y });
  const now = performance.now();
  swallowUntil = now + BRAKE_MAX;
  lastWheel = now;
  lastDelta = Infinity;
  let released = false;
  const timer = window.setTimeout(() => {
    released = true;
    setScrollLocked(false);
  }, BRAKE_HOLD);
  return () => {
    swallowUntil = 0;
    window.clearTimeout(timer);
    if (!released) setScrollLocked(false);
    released = true;
  };
}

/**
 * À appeler pour chaque événement de molette (SmoothScroll, option virtualScroll de
 * Lenis) : true si l'événement est la fin de l'élan coupé par brakeScroll et doit être
 * ignoré.
 */
export function swallowWheel(delta: number) {
  const now = performance.now();
  if (now > swallowUntil) return false;
  const magnitude = Math.abs(delta);
  const newGesture = now - lastWheel > BRAKE_QUIET || magnitude > lastDelta * BRAKE_RISE;
  lastWheel = now;
  lastDelta = magnitude;
  if (newGesture && !locked) {
    swallowUntil = 0;
    return false;
  }
  return true;
}
