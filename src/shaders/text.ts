import { waterSampling } from "./water";

/**
 * Texte HTML fendu par le curseur (pages « Projets », « À propos » et page d'un projet).
 *
 * Le texte reste du HTML, sous le canvas. Là où l'eau bouge, et seulement là, on le
 * recouvre de papier et on redessine son encre, déplacée et fendue. Ailleurs : rien.
 */

export const textVertexShader = /* glsl */ `
uniform vec4 uRect;          // zone du texte à l'écran (px CSS, origine en haut à gauche)
uniform vec2 uWindow;        // taille de la fenêtre (px CSS)

varying vec2 vUv;

void main() {
  vUv = uv;
  vec2 px = uRect.xy + vec2(uv.x, 1.0 - uv.y) * uRect.zw;
  vec2 ndc = px / uWindow * 2.0 - 1.0;
  gl_Position = vec4(ndc.x, -ndc.y, 0.0, 1.0);
}
`;

export const textFragmentShader = /* glsl */ `
precision highp float;

uniform sampler2D uText;     // texte rendu en 2D (couleur prémultipliée)
uniform vec3 uPaper;
uniform float uOpacity;      // opacité du texte dans la page
uniform float uFine;         // 0 : grand titre, 1 : petit texte (fente fine)

varying vec2 vUv;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

${waterSampling}

void main() {
  vec4 water = waterFor(waterAt(), uFine);
  float cut = waterCut(water);
  // Eau calme : on laisse voir le texte HTML
  float stirred = max(smoothstep(0.1, 0.5, length(water.rg)), cut);
  if (stirred < 0.002) discard;

  vec4 ink = texture2D(uText, waterUv(vUv, water, 0.0)) * (1.0 - cut) * uOpacity;

  // Emprise du texte HTML à recouvrir, élargie d'un pixel pour ne laisser aucun contour
  vec2 px = 1.0 / uViewPx;
  float under = texture2D(uText, vUv).a;
  under = max(under, texture2D(uText, vUv + vec2(px.x, 0.0)).a);
  under = max(under, texture2D(uText, vUv - vec2(px.x, 0.0)).a);
  under = max(under, texture2D(uText, vUv + vec2(0.0, px.y)).a);
  under = max(under, texture2D(uText, vUv - vec2(0.0, px.y)).a);

  float alpha = max(min(1.0, under * 2.0), ink.a) * stirred;
  if (alpha < 0.002) discard;
  // L'encre et le papier se mélangent ici : sur la page, le résultat est opaque
  gl_FragColor = vec4(uPaper * (1.0 - ink.a) + ink.rgb, alpha);
}
`;
