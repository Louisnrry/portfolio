/**
 * « Welcome to my world », écrit au loin dans le ciel à l'arrivée au sommet (descente en
 * parapente, section Depths). Même pinceau que les pages de compétences (`pageInk`) :
 * la texture porte l'encre (alpha) et le moment du passage du pinceau (rouge), de gauche
 * à droite. Couleur papier : le ciel est noir. À la fin de la descente, l'intérieur du
 * « o » où l'on plonge se remplit de papier (uFill), pour que la plongée finisse en page
 * blanche et non dans le noir du trou de la lettre.
 */

import { pageInk } from "./page";

export const welcomeVertexShader = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const welcomeFragmentShader = /* glsl */ `
precision highp float;

uniform sampler2D uText;
uniform float uReveal;
uniform float uOpacity;
uniform vec3 uColor;        // sRGB
uniform vec4 uO;            // « o » où l'on plonge : centre et rayons (uv)
uniform float uFill;        // remplissage de l'intérieur du « o » (0 → 1)

varying vec2 vUv;

${pageInk}

void main() {
  vec4 texel = texture2D(uText, vUv);
  float ink = pageInk(texel, vUv, uReveal);
  // Le « o » se remplit depuis son centre
  float r = length((vUv - uO.xy) / uO.zw);
  ink = max(ink, (1.0 - smoothstep(uFill * 0.95, uFill, r)) * step(0.001, uFill));
  ink *= uOpacity;
  if (ink < 0.004) discard;
  gl_FragColor = vec4(uColor, ink);
}
`;
