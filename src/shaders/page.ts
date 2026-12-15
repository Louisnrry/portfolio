import { waterSampling } from "./water";

/**
 * Pages des compétences (section Depths) : texte écrit à l'encre sur un patch de neige.
 *
 * La texture d'une page est le texte rendu en 2D à la taille de l'écran :
 * - a : encre (bords des lettres anticrénelés) ;
 * - r : moment où le pinceau passe (0 → 1), dans l'ordre de lecture.
 *
 * `pageInk` est commun à la page plein écran (ci-dessous) et au texte projeté sur la
 * montagne (shaders/mountain.ts) : les deux se superposent au pixel près.
 */

export const pageInk = /* glsl */ `
float pageHash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float pageNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(pageHash(i), pageHash(i + vec2(1.0, 0.0)), u.x),
    mix(pageHash(i + vec2(0.0, 1.0)), pageHash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

// Encre déjà écrite : le pinceau avance dans l'ordre de lecture, front irrégulier
float pageInk(vec4 texel, vec2 uv, float reveal) {
  float lead = reveal * 1.08 - texel.r - pageNoise(uv * vec2(160.0, 90.0)) * 0.04;
  return texel.a * smoothstep(0.0, 0.015, lead);
}

vec3 pageToSrgb(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
`;

export const pageVertexShader = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
}
`;

/** Page plein écran : prend le relais de la montagne quand la caméra est sur le patch. */
export const pageFragmentShader = /* glsl */ `
precision highp float;

uniform sampler2D uPage;
uniform float uReveal;
uniform float uOpacity;
uniform vec3 uPaper;         // linéaire
uniform vec3 uInk;           // linéaire
uniform vec4 uBold[2];       // titre et dessin (uv) : fente large, fine ailleurs

varying vec2 vUv;

${pageInk}

// Bruit attendu par waterSampling
float noise(vec2 p) { return pageNoise(p); }

${waterSampling}

float inZone(vec4 zone) {
  vec2 inside = step(zone.xy, vUv) * step(vUv, zone.zw);
  return inside.x * inside.y;
}

void main() {
  // Le curseur fend le texte et le dessin comme le nom (shaders/water.ts)
  float fine = 1.0 - max(inZone(uBold[0]), inZone(uBold[1]));
  vec4 water = waterFor(waterAt(), fine);
  vec2 uv = waterUv(vUv, water, 0.0);
  float ink = pageInk(texture2D(uPage, uv), uv, uReveal) * (1.0 - waterCut(water));
  // Même mélange (en linéaire) que sur la montagne : le relais est invisible
  gl_FragColor = vec4(pageToSrgb(mix(uPaper, uInk, ink)), uOpacity);
}
`;
