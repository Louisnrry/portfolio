import { waterSampling } from "./water";

/**
 * Shader de tracé de la fleur du hero : les traits se dessinent un par un.
 *
 * Chaque pixel du dessin a un « moment de tracé » lu dans une carte
 * (public/flower/growth.png, 16 bits, générée par scripts/flower/gen_growth_map.py) :
 * les traits y sont rangés les uns après les autres, chacun allant de son départ
 * à sa pointe. uProgress avance de 0 à 1 et « passe le pinceau » :
 * - bord du pinceau légèrement irrégulier (bruit fin, à l'échelle d'un seul trait) ;
 * - encre fraîche juste tracée : un peu plus diluée, puis elle sèche ;
 * - au passage du curseur, l'encre se fend comme dans l'eau (shaders/water.ts).
 */

export const flowerVertexShader = /* glsl */ `
uniform float uMirror;  // 1.0 : dessin retourné horizontalement
varying vec2 vUv;

void main() {
  vUv = vec2(mix(uv.x, 1.0 - uv.x, uMirror), uv.y);
  // Plan 1×1 étiré sur tout le viewport de la <View> : pas de caméra nécessaire
  gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
}
`;

export const flowerFragmentShader = /* glsl */ `
precision highp float;

uniform sampler2D uInk;      // dessin : alpha = quantité d'encre
uniform sampler2D uGrowth;   // moment de tracé, 16 bits (R = octet fort, G = octet faible)
uniform float uProgress;     // 0 → 1 : avancement du dessin
uniform float uAspect;       // largeur / hauteur du dessin
uniform float uMirror;       // 1.0 : dessin retourné (le déplacement de l'eau l'est aussi)
uniform vec3 uInkColor;

varying vec2 vUv;

// En part de la durée totale. Un trait dure en moyenne ~1/100 :
// le bord du pinceau reste à l'échelle d'un seul trait.
const float EDGE = 0.0025;   // largeur du bord du pinceau
const float JITTER = 0.004;  // irrégularité du bord
const float DRYING = 0.05;   // temps de séchage de l'encre fraîche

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
  vec4 water = waterAt();
  vec2 uv = waterUv(vUv, water, uMirror);

  vec3 g = texture2D(uGrowth, uv).rgb;
  float t = (g.r * 65280.0 + g.g * 255.0) / 65535.0;

  // Le front parcourt un peu plus que [0, 1] : tout est tracé et sec à la fin
  float front = mix(-EDGE - JITTER, 1.0 + DRYING, uProgress);

  vec2 p = vUv * vec2(uAspect, 1.0);
  float n = noise(p * 90.0) * 0.6 + noise(p * 230.0) * 0.4;
  float lead = front - t + (n - 0.5) * JITTER;
  float drawn = smoothstep(0.0, EDGE, lead);
  float wet = 1.0 - smoothstep(0.0, DRYING, lead);

  float ink = texture2D(uInk, uv).a * (1.0 - waterCut(water));
  float dilution = mix(1.0, 0.55 + 0.25 * n, wet) * waterThinning(water);

  float alpha = ink * drawn * dilution;
  if (alpha < 0.002) discard;
  gl_FragColor = vec4(uInkColor, alpha);
}
`;
