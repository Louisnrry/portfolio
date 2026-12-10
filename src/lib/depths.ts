import { PATCHES } from "./skillsTour";

/**
 * État de la scène de la montagne, partagé entre le DOM (GSAP) et le canvas WebGL.
 *
 * La montagne apparaît pendant la plongée dans le point du « i » (Hero) : toute petite,
 * dans le point, assombrie, et elle grandit avec lui. Une fois dans le noir, elle
 * s'éclaire ; dans la section Depths, elle occupe tout l'écran.
 *
 * - inDepths : la section Depths est à l'écran (écrit par Depths) ;
 * - le reste est recalculé à chaque image par MountainView, lu par les shaders :
 *   - visible : 0..1, apparition dans le point ;
 *   - light   : éclairage, de DIM (dans le point) à 1 (dans le noir) ;
 *   - frame   : cadre de la scène en coordonnées normalisées (centre x, y et échelle) ;
 *   - clip    : disque du point en px CSS, origine en bas à gauche (x, y, rayon, 1 = actif).
 * - tour : parcours des compétences (src/lib/skillsTour.ts), écrit par Depths au scroll :
 *   - s       : position dans le parcours (0 → TOUR_LENGTH) ;
 *   - active, dive, turn… : état calculé par tourState(s) ;
 *   - reveal  : écriture du texte de chaque page (0 → 1). Une page écrite le reste :
 *     son texte reste sur la neige, même si l'on remonte.
 * - flight : descente en parapente (src/lib/flight.ts), après le parcours :
 *   - f        : progression, écrite par Depths au scroll (0 → 1) ;
 *   - fill, paper : plongée dans le « o » du message (son intérieur se remplit de papier,
 *     puis l'écran devient la page blanche), calculées par MountainView ;
 *   - angle    : rotation de la montagne pendant la descente, écrite par MountainView ;
 *   - welcome  : écriture de « Welcome to my world » au sommet (0 → 1), une fois pour
 *     toutes, lancée par Depths.
 * - fov : champ vertical de base de la caméra (sans l'élargissement de la vitesse), lu
 *   par les projecteurs des pages.
 */
export const depthsScene = {
  inDepths: false,
  visible: 0,
  light: 0,
  fov: 27,
  frame: { x: 0, y: 0, scale: 1 },
  clip: { x: 0, y: 0, radius: 0, on: 0 },
  tour: {
    s: 0,
    active: -1,
    dive: 0,
    turnFrom: -1,
    turnTo: 0,
    turnT: 0,
    reveal: PATCHES.map(() => ({ value: 0, started: false })),
  },
  flight: { f: 0, fill: 0, paper: 0, angle: 0, welcome: { value: 0, started: false } },
};
