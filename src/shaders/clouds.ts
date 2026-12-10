/**
 * Descente en parapente (section Depths) : mer de nuages en volume dans les vallées,
 * couleur papier, et entrée dans les nuages (voile plein écran qui finit en page blanche).
 *
 * Volume : le relief des nuages (hauteur des dômes, 0 → 1) est calculé une fois par
 * image dans une texture (cloudsHeight*), puis une pile de plans horizontaux, du bas de
 * la couche au dessus (CLOUD_TOP), le lit : chaque plan est opaque là où le nuage
 * dépasse sa hauteur. Vus de loin comme au ras, on voit des dômes avec leur relief.
 */

const cloudNoise = /* glsl */ `
float cloudHash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float cloudNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(cloudHash(i), cloudHash(i + vec2(1.0, 0.0)), u.x),
    mix(cloudHash(i + vec2(0.0, 1.0)), cloudHash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float cloudFbm(vec2 p, int octaves) {
  float sum = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 6; i++) {
    if (i >= octaves) break;
    sum += amp * cloudNoise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p;
    amp *= 0.5;
  }
  return sum;
}
`;

/** Carte des hauteurs : plan plein écran sur la texture, qui couvre la mer de nuages. */
export const cloudsHeightVertexShader = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
}
`;

/**
 * Hauteur des dômes (r, 0 → 1) en un point du sol : grandes nappes trouées çà et là,
 * moutonnement plus fin dessus. Le tout dérive lentement.
 */
export const cloudsHeightFragmentShader = /* glsl */ `
precision highp float;

uniform float uTime;
uniform float uHalf;       // la texture couvre [-uHalf, uHalf]² au sol (monde)
uniform int uOctaves;

varying vec2 vUv;

${cloudNoise}

void main() {
  vec2 xz = (vUv * 2.0 - 1.0) * uHalf;
  vec2 p = xz * 0.22 + vec2(uTime * 0.012, uTime * 0.004);
  float n = cloudFbm(p, uOctaves);
  float billow = cloudFbm(p * 2.7 + 5.0, 3);
  float h = smoothstep(0.2, 0.72, n) * (0.68 + 0.45 * billow);
  gl_FragColor = vec4(h, 0.0, 0.0, 1.0);
}
`;

export const cloudsVertexShader = /* glsl */ `
uniform float uLayers;
uniform float uThickness;

varying vec3 vWorld;
varying float vLayer;

void main() {
  // Un plan par instance, du bas de la couche (0) au dessus (1)
  float layer = float(gl_InstanceID) / max(uLayers - 1.0, 1.0);
  vLayer = layer;
  vec3 p = position;
  // Plan couché (rotation de -90° autour de x) : z local = hauteur dans le monde
  p.z -= uThickness * (1.0 - layer);
  vec4 world = modelMatrix * vec4(p, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

/**
 * Une tranche de la mer de nuages : opaque là où le dôme dépasse sa hauteur. Le haut des
 * dômes est clair, le cœur plus sombre (vu par les trous et sur les flancs), et le côté
 * opposé au soleil est dans l'ombre des dômes voisins. Les tranches sont fondues entre
 * elles (transition large et tramage au pixel) : pas de marches ni de rayures.
 */
export const cloudsFragmentShader = /* glsl */ `
precision highp float;

uniform sampler2D uHeight;
uniform float uHalf;
uniform float uLayers;
uniform float uOpacity;
uniform vec3 uPaper;       // sRGB
uniform vec3 uCamera;
uniform vec2 uSun;         // direction du soleil au sol (monde, normalisée)

varying vec3 vWorld;
varying float vLayer;

${cloudNoise}

float heightAt(vec2 xz) {
  return texture2D(uHeight, xz / (2.0 * uHalf) + 0.5).r;
}

void main() {
  // Au loin, la mer de nuages se perd dans le noir ; tout près, elle s'ouvre
  float far = 1.0 - smoothstep(14.0, 36.0, length(vWorld.xz));
  float near = smoothstep(0.05, 0.3, length(vWorld - uCamera));
  if (far * near * uOpacity <= 0.0) discard;

  float h = heightAt(vWorld.xz);
  // De près, un grain de relief plus fin que la texture
  float close = 1.0 - smoothstep(1.0, 6.0, distance(vWorld, uCamera));
  if (close > 0.0) h += (cloudNoise(vWorld.xz * 2.4) - 0.5) * 0.12 * close * step(0.02, h);

  float spacing = 1.0 / max(uLayers - 1.0, 1.0);
  // Bord des trous net ; au-dessus, tranches fondues entre elles, avec un tramage au
  // pixel (bruit à gradient entrelacé) : vues de biais, elles ne font plus de rayures
  float inside = smoothstep(0.0, 0.04, h);
  float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  if (vLayer >= 0.5 * spacing)
    inside *= smoothstep(vLayer - 2.5 * spacing, vLayer + 0.5 * spacing, h + dither * 1.5 * spacing);
  if (inside <= 0.0) discard;

  // Éclairage : clair au sommet des dômes, plus sombre en profondeur
  float depth = max(h - vLayer, 0.0);
  float lit = mix(0.42, 1.0, exp(-depth * 4.5)) * mix(0.72, 1.0, vLayer);
#ifdef SHADOWS
  // Ombre des dômes voisins, côté opposé au soleil
  float blocker = heightAt(vWorld.xz + uSun * 1.1);
  lit *= 1.0 - 0.3 * smoothstep(vLayer + 0.05, vLayer + 0.35, blocker);
#endif

  float alpha = inside * mix(0.85, 0.6, vLayer) * far * near * uOpacity;
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(uPaper * lit, alpha);
}
`;

export const whiteoutVertexShader = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
}
`;

/**
 * Entrée dans les nuages : le papier se referme sur l'écran, des bords vers le centre
 * (un peu plus vite en bas, où est la mer de nuages), en nappes aux bords nets comme un
 * lavis. Tout est piloté par uAmount (donc par le scroll) : les nappes grossissent à
 * mesure qu'on s'y enfonce et reculent si l'on remonte. uAmount = 1 : page blanche.
 */
export const whiteoutFragmentShader = /* glsl */ `
precision highp float;

uniform float uAmount;
uniform float uTime;
uniform float uAspect;
uniform vec3 uPaper;       // sRGB

varying vec2 vUv;

${cloudNoise}

void main() {
  vec2 c = (vUv - 0.5) * vec2(uAspect, 1.0);
  // On s'enfonce : les nappes grossissent depuis le centre de l'écran
  vec2 p = c * 2.4 / (1.0 + uAmount * 1.5) + vec2(3.1, 1.7) + vec2(uTime * 0.01, 0.0);
  // Relief des nappes + forme : les bords d'abord, le centre en dernier, le bas un peu avant
  float r = length(c) / length(vec2(uAspect, 1.0) * 0.5);
  float field = cloudFbm(p, 5) * 0.55 + (1.0 - r) * 0.5 + vUv.y * 0.15;
  float level = mix(-0.1, 1.3, uAmount);
  float alpha = 1.0 - smoothstep(level - 0.04, level + 0.04, field);
  gl_FragColor = vec4(uPaper, alpha);
}
`;
