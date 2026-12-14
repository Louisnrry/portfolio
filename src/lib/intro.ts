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

/**
 * Plongée dans le point du « i » au scroll (Hero) : progress 0 = accueil, 1 = écran noir.
 * swapped : le zoom est visible, le nom WebGL s'efface au profit du <h1> HTML, net à tous les zooms.
 * dotX, dotY, dotRadius : le point du « i » à l'écran (px CSS, origine en haut à gauche),
 * où la montagne apparaît pendant la plongée (MountainView).
 */
export const heroZoom = { progress: 0, swapped: false, dotX: 0, dotY: 0, dotRadius: 0 };

/**
 * Avancement de la plongée (heroZoom.progress) où le point couvre tout l'écran. La suite
 * ne fait que verrouiller un noir parfait : elle est courte, pour ne pas laisser de scroll
 * sans mouvement avant la montagne.
 */
export const ZOOM_COVER = 0.96;
/** Avancement où le noir est verrouillé (fondu du calque noir terminé) : on est entré. */
export const ZOOM_BLACK = 0.99;
