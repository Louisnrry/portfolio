/**
 * Séquence d'arrivée sur l'accueil :
 * 1. les deux fleurs, collées, se dessinent (FlowerMesh) ;
 * 2. quand les deux ont fini, elles s'écartent (Hero) ;
 * 3. « Louis Nourry » s'écrit à l'encre entre elles (NameMesh).
 *
 * Ce module fait le lien entre le DOM (GSAP) et le canvas WebGL.
 */

/** Événements de la séquence. */
export const introEvents = new EventTarget();
export const FLOWER_DRAWN = "flower-drawn";
export const INTRO_RESET = "intro-reset";

/** Avancement de l'écriture du nom (0 → 1), animé par GSAP et lu par le shader du nom. */
export const nameReveal = { value: 0 };

export function notifyFlowerDrawn() {
  introEvents.dispatchEvent(new Event(FLOWER_DRAWN));
}
