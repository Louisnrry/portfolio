/**
 * Blocage temporaire du scroll, demandé par une section et appliqué par SmoothScroll (Lenis).
 * Utilisé par l'accueil (on ne peut pas scroller tant que le nom n'est pas écrit, retour
 * en haut) et par la descente en parapente (arrêt au sommet le temps d'écrire
 * « Welcome to my world », sur place).
 * L'état est gardé ici car la section peut le demander avant que Lenis n'existe.
 */
let locked = false;
let toTop = true;
const listeners = new Set<() => void>();

/**
 * @param options.toTop au blocage, revenir en haut de la page (par défaut) ; sinon le
 * scroll s'arrête là où il est.
 */
export function setScrollLocked(value: boolean, options: { toTop?: boolean } = {}) {
  if (locked === value) return;
  locked = value;
  toTop = options.toTop ?? true;
  listeners.forEach((listener) => listener());
}

export function isScrollLocked() {
  return locked;
}

/** Le blocage en cours ramène-t-il en haut de la page ? */
export function isScrollLockToTop() {
  return toTop;
}

export function onScrollLockChange(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
