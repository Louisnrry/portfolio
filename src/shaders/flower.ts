/**
 * Shader de floraison de la fleur du hero.
 *
 * Principe : chaque pixel du dessin a un « temps d'apparition » lu dans une carte
 * de croissance (public/flower/growth.png, générée par scripts/flower/gen_growth_map.py).
 * Un front d'encre avance de 0 à 1 : les tiges se tracent d'abord, puis chaque
 * fleur éclot depuis son cœur.
 * - bruit sur le front → l'encre bave au lieu d'avoir un bord net ;
 * - encre « fraîche » juste derrière le front → plus diluée et légèrement étalée, puis elle sèche ;
 * - autour de chaque fleur, les coordonnées sont tournées et dilatées pendant
 *   l'éclosion → la fleur s'ouvre au lieu d'être simplement dévoilée.
 */

export const FLOWER_COUNT = 3;

export const flowerVertexShader = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  // Plan 1×1 étiré sur tout le viewport de la <View> : pas de caméra nécessaire
  gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
}
`;

export const flowerFragmentShader = /* glsl */ `
precision highp float;

#define FLOWER_COUNT ${FLOWER_COUNT}

uniform sampler2D uInk;      // dessin : alpha = quantité d'encre
uniform sampler2D uGrowth;   // temps d'apparition (0..1)
uniform float uProgress;     // 0 → 1 : avancement de la floraison
uniform float uTime;         // secondes, pour faire vivre le bruit
uniform float uAspect;       // largeur / hauteur du dessin
uniform vec2 uTexel;         // taille d'un pixel du dessin en UV
uniform vec3 uInkColor;
uniform vec4 uFlowers[FLOWER_COUNT]; // xy : cœur (UV), z : rayon (part de la hauteur), w : début
uniform float uFlowerDuration;
uniform float uOctaves;      // 4 en niveau Complet, 2 en Allégé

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

float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uOctaves) break;
    value += amplitude * noise(p);
    p *= 2.03;
    amplitude *= 0.5;
  }
  return value / (1.0 - pow(0.5, uOctaves));
}

mat2 rotate(float a) {
  float s = sin(a);
  float c = cos(a);
  return mat2(c, -s, s, c);
}

void main() {
  // Le front parcourt [-0.05, 1.25] : tout est révélé et sec quand uProgress = 1
  float front = mix(-0.05, 1.25, uProgress);
  vec2 aspect = vec2(uAspect, 1.0);

  // 1. Éclosion : autour de chaque cœur, on échantillonne plus loin (fleur plus petite)
  //    et légèrement tourné, puis on relâche vers la position finale.
  vec2 uv = vUv;
  for (int i = 0; i < FLOWER_COUNT; i++) {
    vec4 flower = uFlowers[i];
    vec2 d = (vUv - flower.xy) * aspect;
    float influence = smoothstep(flower.z, flower.z * 0.5, length(d));
    float local = clamp((front - flower.w) / uFlowerDuration, 0.0, 1.0);
    float open = 1.0 - pow(1.0 - local, 3.0);
    float direction = mod(float(i), 2.0) * 2.0 - 1.0;
    vec2 unfolded = rotate((1.0 - open) * 0.4 * direction) * d * mix(1.5, 1.0, open);
    uv += (flower.xy + unfolded / aspect - vUv) * influence;
  }

  // 2. Front d'encre bruité
  float t = texture2D(uGrowth, uv).r;
  vec2 np = uv * aspect * 7.0;
  float n = fbm(np + vec2(0.0, uTime * 0.04));
  float lead = front - (t + (n - 0.5) * 0.08);
  float revealed = smoothstep(0.0, 0.025, lead);
  float wet = 1.0 - smoothstep(0.0, 0.14, lead);

  // 3. Encre fraîche : un peu étalée (flou léger) et plus diluée, puis elle sèche
  float ink = texture2D(uInk, uv).a;
  vec2 spread = uTexel * (1.0 + 3.0 * wet);
  float blurred = 0.25 * (
    texture2D(uInk, uv + vec2(spread.x, 0.0)).a +
    texture2D(uInk, uv - vec2(spread.x, 0.0)).a +
    texture2D(uInk, uv + vec2(0.0, spread.y)).a +
    texture2D(uInk, uv - vec2(0.0, spread.y)).a
  );
  ink = mix(ink, max(ink, blurred), wet);
  float dilution = mix(1.0, 0.45 + 0.3 * fbm(np * 3.0), wet);

  float alpha = ink * revealed * dilution;
  if (alpha < 0.002) discard;
  gl_FragColor = vec4(uInkColor, alpha);
}
`;
