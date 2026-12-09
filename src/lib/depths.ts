/**
 * État de la scène de la montagne (section Depths), partagé entre le DOM (GSAP)
 * et le canvas WebGL :
 * - shown  : la scène est à l'écran (de la fin de la plongée dans le « i » à la fin de Depths) ;
 * - reveal : 0 = montagne très sombre (arrivée dans le noir), 1 = rendu final.
 */
export const depthsScene = { shown: false, reveal: 0 };
