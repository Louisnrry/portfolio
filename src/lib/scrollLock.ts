/**
 * Blocage temporaire du scroll, demandé par une section et appliqué par SmoothScroll (Lenis).
 * Utilisé par l'accueil : on ne peut pas scroller tant que le nom n'est pas écrit.
 * L'état est gardé ici car la section peut le demander avant que Lenis n'existe.
 */
let locked = false;
const listeners = new Set<() => void>();

export function setScrollLocked(value: boolean) {
  if (locked === value) return;
  locked = value;
  listeners.forEach((listener) => listener());
}

export function isScrollLocked() {
  return locked;
}

export function onScrollLockChange(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
