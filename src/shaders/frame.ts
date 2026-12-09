/**
 * Cadre de la scène (commun à la montagne et aux flocons) : pendant la plongée, toute
 * la scène est réduite et centrée sur le point du « i », puis découpée par son disque.
 */
export const frameVertex = /* glsl */ `
uniform vec3 uFrame;         // centre (coordonnées normalisées) et échelle du cadre

vec4 framed(vec4 clip) {
  clip.xy = clip.xy * uFrame.z + uFrame.xy * clip.w;
  return clip;
}
`;

export const frameFragment = /* glsl */ `
uniform vec4 uClip;          // disque du point : centre, rayon (px CSS), actif
uniform float uPixelRatio;

// 1 dans le disque du point (ou hors plongée), 0 au-delà, bord adouci sur quelques px
float insideDot() {
  if (uClip.w < 0.5) return 1.0;
  float d = length(gl_FragCoord.xy / uPixelRatio - uClip.xy);
  return 1.0 - smoothstep(uClip.z - 6.0, uClip.z, d);
}
`;
