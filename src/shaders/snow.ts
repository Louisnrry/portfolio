/**
 * Flocons autour de la montagne (section Depths) : tout le mouvement est calculé
 * ici, dans le shader, à partir de valeurs aléatoires fixées une fois pour toutes
 * (aucun système de particules : la position d'un flocon ne dépend que du temps).
 *
 * - Chute lente, en boucle dans une boîte autour de la montagne, avec un balancement.
 * - Vent du curseur (niveau Complet) : en coordonnées d'écran, les flocons proches
 *   du curseur sont poussés dans le sens du geste, puis reprennent leur chute.
 * - Les flocons cachés par la montagne restent cachés (test de profondeur).
 */

import { frameFragment, frameVertex } from "./frame";

export const snowVertexShader = /* glsl */ `
attribute vec4 aSeed;        // xyz : position de départ (0..1 dans la boîte), w : taille 0..1

uniform float uTime;
uniform vec3 uBoxMin;
uniform vec3 uBoxSize;
uniform float uPixelRatio;
uniform vec2 uViewPx;        // taille de la vue (px CSS)
uniform vec2 uMouse;         // curseur dans la vue (px CSS, origine en bas à gauche)
uniform vec2 uWind;          // vent du curseur (px), retombe à 0 quand il s'arrête

varying float vAlpha;
varying float vSoft;

${frameVertex}

void main() {
  vec4 seed = aSeed;
  float speed = mix(0.35, 0.8, fract(seed.w * 7.31));
  float phase = seed.x * 31.0 + seed.z * 17.0;

  vec3 p = uBoxMin + seed.xyz * uBoxSize;
  // Chute en boucle : le flocon réapparaît en haut de la boîte
  p.y = uBoxMin.y + mod(p.y - uBoxMin.y - uTime * speed, uBoxSize.y);
  // Balancement léger, chacun à son rythme
  p.x += sin(uTime * 0.6 + phase) * 0.35;
  p.z += cos(uTime * 0.45 + phase * 1.3) * 0.25;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vec4 clip = projectionMatrix * mv;

  // Vent : poussée en px d'écran, forte près du curseur, nulle au-delà de ~220 px
  vec2 px = (clip.xy / clip.w * 0.5 + 0.5) * uViewPx;
  float d = length(px - uMouse);
  float near = exp(-(d * d) / (220.0 * 220.0));
  vec2 push = uWind * near;
  clip.xy += push / uViewPx * 2.0 * clip.w;

  gl_Position = framed(clip);

  float depth = -mv.z;
  float size = mix(1.6, 4.2, seed.w);
  gl_PointSize = size * uPixelRatio * clamp(30.0 / depth, 0.6, 2.2) * max(uFrame.z, 0.35);

  // Fondu en haut et en bas de la boîte pour ne jamais voir un flocon apparaître d'un coup
  float h = (p.y - uBoxMin.y) / uBoxSize.y;
  float edges = smoothstep(0.0, 0.12, h) * smoothstep(1.0, 0.85, h);
  vAlpha = mix(0.25, 0.6, seed.w) * edges;
  // Les flocons proches de la caméra sont plus flous
  vSoft = smoothstep(26.0, 12.0, depth);
}
`;

export const snowFragmentShader = /* glsl */ `
precision highp float;

uniform vec3 uColor;     // sRGB
uniform float uOpacity;  // apparition de la scène

varying float vAlpha;
varying float vSoft;

${frameFragment}

void main() {
  if (insideDot() < 0.5) discard;
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float edge = mix(0.55, 0.05, vSoft);
  float disc = 1.0 - smoothstep(edge, 1.0, r);
  float alpha = disc * vAlpha * uOpacity;
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(uColor, alpha);
}
`;
