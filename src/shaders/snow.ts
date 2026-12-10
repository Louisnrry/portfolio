/**
 * Flocons autour de la montagne (section Depths) : tout le mouvement est calculé
 * ici, dans le shader, à partir de valeurs aléatoires fixées une fois pour toutes
 * (aucun système de particules : la position d'un flocon ne dépend que du temps).
 *
 * - Chute lente, en boucle dans une boîte autour de la montagne, avec un balancement.
 * - Vent du curseur (niveau Complet) : en coordonnées d'écran, les flocons proches
 *   du curseur sont poussés dans le sens du geste, puis reprennent leur chute.
 * - Les flocons cachés par la montagne restent cachés (test de profondeur).
 * - Descente en parapente (uFollow) : la boîte suit la caméra (les flocons y sont
 *   ramenés par modulo) et chaque flocon s'étire en traînée selon son déplacement à
 *   l'écran depuis l'image précédente (uPrevViewProjection).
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
uniform float uFollow;       // 1 = la boîte suit la caméra (descente)
uniform vec3 uCamera;        // position de la caméra
uniform mat4 uPrevViewProjection;
uniform float uStreak;       // pose des traînées / durée de l'image (0 = sans traînée)

varying float vAlpha;
varying float vSoft;
varying vec2 vStreak;        // demi-traînée, en px (repère du sprite, y vers le bas)
varying float vRadius;       // rayon du flocon, en px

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

  // Descente : boîte centrée sur la caméra, les flocons y reviennent par modulo
  float around = 1.0;
  if (uFollow > 0.5) {
    vec3 origin = uCamera - uBoxSize * 0.5;
    p = origin + mod(p - uBoxMin - origin, uBoxSize);
    // Fondu au bord de la boîte (aucun flocon qui surgit) et tout près de l'objectif
    float d = length(p - uCamera);
    around = smoothstep(uBoxSize.x * 0.5, uBoxSize.x * 0.32, d) * smoothstep(0.15, 0.45, d);
  }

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
  // Autour de la caméra (descente), les flocons sont tout proches : plus gros
  float closeness = uFollow > 0.5 ? clamp(6.0 / depth, 1.0, 4.0) : clamp(30.0 / depth, 0.6, 2.2);
  float diameter = size * uPixelRatio * closeness * max(uFrame.z, 0.35);

  // Traînée : déplacement à l'écran depuis l'image précédente (px réels)
  vec2 streak = vec2(0.0);
  if (uStreak > 0.0) {
    vec4 prev = uPrevViewProjection * modelMatrix * vec4(p, 1.0);
    if (prev.w > 0.05) {
      vec2 move = (clip.xy / clip.w - prev.xy / prev.w) * 0.5 * uViewPx * uPixelRatio;
      streak = move * uStreak;
      float len = length(streak);
      if (len > 80.0 * uPixelRatio) streak *= 80.0 * uPixelRatio / len;
    }
  }
  vRadius = diameter * 0.5;
  vStreak = vec2(streak.x, -streak.y) * 0.5;
  gl_PointSize = diameter + length(streak);

  // Fondu en haut et en bas de la boîte pour ne jamais voir un flocon apparaître d'un coup
  float h = (p.y - uBoxMin.y) / uBoxSize.y;
  float edges = smoothstep(0.0, 0.12, h) * smoothstep(1.0, 0.85, h);
  if (uFollow > 0.5) edges = around;
  // Une traînée étale la même encre sur plus de surface : elle pâlit
  float spread = diameter / (diameter + length(streak));
  vAlpha = mix(0.25, 0.6, seed.w) * edges * mix(1.0, spread, 0.6);
  // Les flocons proches de la caméra sont plus flous (descente : seulement les tout proches)
  vSoft = uFollow > 0.5 ? smoothstep(2.5, 0.8, depth) : smoothstep(26.0, 12.0, depth);
  if (uFollow > 0.5) vAlpha = min(1.0, vAlpha * 1.7);
}
`;

export const snowFragmentShader = /* glsl */ `
precision highp float;

uniform vec3 uColor;     // sRGB
uniform float uOpacity;  // apparition de la scène

varying float vAlpha;
varying float vSoft;
varying vec2 vStreak;
varying float vRadius;

${frameFragment}

void main() {
  if (insideDot() < 0.5) discard;
  // Distance au segment de la traînée (un simple disque sans traînée), en rayons
  float sprite = 2.0 * (vRadius + length(vStreak));
  vec2 q = (gl_PointCoord - 0.5) * sprite;
  float h = clamp(dot(q + vStreak, vStreak) / max(dot(vStreak, vStreak), 1e-4), 0.0, 2.0) - 1.0;
  float r = length(q - vStreak * h) / max(vRadius, 0.5);
  float edge = mix(0.55, 0.05, vSoft);
  float disc = 1.0 - smoothstep(edge, 1.0, r);
  float alpha = disc * vAlpha * uOpacity;
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(uColor, alpha);
}
`;
