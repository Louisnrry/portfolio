/**
 * Design tokens partagés avec GSAP et les shaders.
 * Doivent rester identiques aux variables de src/app/globals.css (bloc @theme).
 */

export const colors = {
  paper: "#f4f1ea",
  ink: "#0b0b0c",
  ink90: "#1e1e20",
  ink60: "#5c5c60",
  ink45: "#8a8985",
  ink30: "#a9a8a4",
  ink10: "#dedbd3",
} as const;

/** Durées en secondes (unité de GSAP). */
export const durations = {
  fast: 0.3,
  base: 0.7,
  slow: 1.4,
  /** Dessin complet de la fleur du hero, trait par trait. */
  draw: 2.5,
  /** Écartement des deux fleurs, une fois dessinées. */
  part: 1.2,
  /** Écriture du nom à l'encre. */
  nameWrite: 1.4,
  /** Écriture d'une page de compétence (patch de neige de la montagne). */
  pageWrite: 1,
  /** Écriture de la page « Projets », dans le nuage. */
  projectsWrite: 1.2,
  /** Écriture du titre et de la première phrase d'« À propos », au sommet. */
  aboutWrite: 1.2,
  /** Écriture de chacune des phrases suivantes, quand elle entre à l'écran. */
  phraseWrite: 0.8,
} as const;

/** Courbes équivalentes à --ease-ink / --ease-drop, au format GSAP. */
export const eases = {
  ink: "expo.out",
  drop: "power3.inOut",
  /** Vitesse de pinceau constante : les rythmes sont dans la carte de tracé. */
  draw: "none",
} as const;

/**
 * Convertit une couleur hexadécimale en composantes 0..1, sans conversion
 * d'espace colorimétrique (les shaders écrivent directement en sRGB).
 */
export function hexToRgb01(hex: string): [number, number, number] {
  const value = parseInt(hex.replace("#", ""), 16);
  return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}
