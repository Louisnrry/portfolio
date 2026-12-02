/**
 * Shader du nom « Louis Nourry » écrit à l'encre.
 *
 * - Écriture : le nom apparaît de gauche à droite, avec un front irrégulier ;
 *   l'encre fraîche est diluée puis sèche (même langage que la fleur).
 * - Survol : la simulation de fluide (shaders/fluid.ts) déplace l'encre, l'étale
 *   et la dilue là où le curseur est passé ; elle se repose ensuite.
 */

export const nameVertexShader = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
}
`;

export const nameFragmentShader = /* glsl */ `
precision highp float;

uniform sampler2D uText;     // texte rendu en 2D : alpha = encre
uniform sampler2D uFluid;    // état du fluide (rg : vitesse, b : densité)
uniform float uFluidOn;      // 0 sans interaction (niveau Allégé)
uniform float uReveal;       // 0 → 1 : écriture du nom
uniform float uAspect;       // largeur / hauteur de la zone
uniform vec2 uTexel;         // taille d'un pixel du texte en UV
uniform vec3 uInkColor;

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

void main() {
  vec2 p = vUv * vec2(uAspect, 1.0);

  // 1. Fluide : déplacement de l'encre, plus un frisson de bruit là où elle est remuée
  vec4 fluid = texture2D(uFluid, vUv) * uFluidOn;
  float stir = fluid.z;
  vec2 uv = vUv - fluid.xy * 0.045;
  uv += (vec2(noise(p * 24.0 + fluid.xy * 4.0), noise(p * 24.0 + 7.3)) - 0.5) * 0.015 * stir;

  // 2. Encre remuée : elle s'étale (flou) et se dilue
  float ink = texture2D(uText, uv).a;
  vec2 r = uTexel * (1.0 + 3.0 * stir);
  float spread = 0.25 * (
    texture2D(uText, uv + vec2(r.x, 0.0)).a +
    texture2D(uText, uv - vec2(r.x, 0.0)).a +
    texture2D(uText, uv + vec2(0.0, r.y)).a +
    texture2D(uText, uv - vec2(0.0, r.y)).a
  );
  ink = mix(ink, max(ink, spread * 0.9), stir * 0.7);

  // 3. Écriture de gauche à droite, front irrégulier
  float order = vUv.x * 0.88 + noise(p * 6.0) * 0.12;
  float lead = mix(-0.05, 1.3, uReveal) - order;
  float written = smoothstep(0.0, 0.035, lead);
  float wet = 1.0 - smoothstep(0.0, 0.3, lead);

  // 4. Matière : grain léger, encre fraîche ou remuée plus claire
  float grain = 0.9 + 0.1 * noise(p * 160.0);
  float dilution = mix(1.0, 0.55, wet) * mix(1.0, 0.75, stir) * grain;

  float alpha = ink * written * dilution;
  if (alpha < 0.002) discard;
  gl_FragColor = vec4(uInkColor, alpha);
}
`;
