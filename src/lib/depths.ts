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
 */
export const depthsScene = {
  inDepths: false,
  visible: 0,
  light: 0,
  frame: { x: 0, y: 0, scale: 1 },
  clip: { x: 0, y: 0, radius: 0, on: 0 },
};
