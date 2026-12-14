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

/** Frein (brakeScroll) : durée minimale, silence qui le relâche, durée maximale (ms). */
const BRAKE_MIN = 300;
const BRAKE_QUIET = 150;
const BRAKE_MAX = 1200;

/**
 * Coupe l'élan du scroll et le cale sur `y` (px) : un gros coup de molette ou de trackpad
 * s'arrête là et il faut scroller à nouveau pour repartir. Bloqué au moins BRAKE_MIN, puis relâché
 * dès que la molette se tait BRAKE_QUIET (l'inertie du trackpad est finie), au plus tard
 * après BRAKE_MAX. Sans effet si un autre blocage est déjà en cours.
 * @returns une fonction qui relâche le frein tout de suite.
 */
export function brakeScroll(y: number) {
  if (locked) return () => {};
  setScrollLocked(true, { toTop: false, at: y });
  const start = performance.now();
  let last = start;
  let timer = 0;
  let released = false;
  const onInput = () => {
    last = performance.now();
  };
  const release = () => {
    if (released) return;
    released = true;
    window.clearTimeout(timer);
    window.removeEventListener("wheel", onInput);
    window.removeEventListener("touchmove", onInput);
    setScrollLocked(false);
  };
  const check = () => {
    const now = performance.now();
    if (now - start >= BRAKE_MAX || (now - start >= BRAKE_MIN && now - last >= BRAKE_QUIET)) {
      release();
    } else {
      timer = window.setTimeout(check, 50);
    }
  };
  window.addEventListener("wheel", onInput, { passive: true });
  window.addEventListener("touchmove", onInput, { passive: true });
  timer = window.setTimeout(check, BRAKE_MIN);
  return release;
}
