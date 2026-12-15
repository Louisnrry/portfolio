/**
 * Descente en parapente (section Depths) : mer de nuages en volume dans les vallées,
 * couleur papier, et entrée dans le nuage (page blanche plein écran).
 *
 * Volume : le relief des nuages (hauteur des dômes, 0 → 1) est calculé une fois par
 * image dans une texture (cloudsHeight*), puis une pile de plans horizontaux, du bas de
 * la couche au dessus (CLOUD_TOP), le lit : chaque plan est opaque là où le nuage
 * dépasse sa hauteur. Vus de loin comme au ras, on voit des dômes avec leur relief.
 *
 * Remontée (uBelow) : la même couche, vue d'en dessous, sert de plafond. Elle est
 * retournée (les dômes pendent), sans trou, et sombre comme un lavis d'encre.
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
uniform float uBelow;      // 1 = plafond vu d'en dessous : matière du lavis en plus (g)

varying vec2 vUv;

${cloudNoise}

void main() {
  vec2 xz = (vUv * 2.0 - 1.0) * uHalf;
  vec2 p = xz * 0.22 + vec2(uTime * 0.012, uTime * 0.004);
  float n = cloudFbm(p, uOctaves);
  float billow = cloudFbm(p * 2.7 + 5.0, 3);
  float h = smoothstep(0.2, 0.72, n) * (0.68 + 0.45 * billow);
  // Lavis du plafond : calculé ici une fois par image, pas dans chaque tranche
  float grain = 0.0;
  if (uBelow > 0.5) grain = cloudFbm(p * 5.0 + cloudFbm(p * 3.2, 3) * 1.5, 5);
  gl_FragColor = vec4(h, grain, 0.0, 1.0);
}
`;

export const cloudsVertexShader = /* glsl */ `
uniform float uLayers;
uniform float uThickness;
uniform float uBelow;        // 1 = plafond vu d'en dessous

varying vec3 vWorld;
varying float vLayer;

void main() {
  // Un plan par instance, du bas de la couche (0) au dessus (1)
  float layer = float(gl_InstanceID) / max(uLayers - 1.0, 1.0);
  vLayer = layer;
  vec3 p = position;
  // Plan couché (rotation de -90° autour de x) : z local = hauteur dans le monde
  // Vu d'en dessous, la pile est retournée : la dernière tranche dessinée reste la plus
  // proche de la caméra
  p.z -= uThickness * mix(1.0 - layer, layer, uBelow);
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
uniform float uBelow;      // 1 = plafond vu d'en dessous
uniform float uFill;       // plafond : épaisseur minimale (aucun trou)
uniform vec2 uSun;         // direction du soleil au sol (monde, normalisée)

varying vec3 vWorld;
varying float vLayer;

${cloudNoise}

float heightAt(vec2 xz) {
  return texture2D(uHeight, xz / (2.0 * uHalf) + 0.5).r;
}

void main() {
  // Plafond : sans trou, ses tranches du haut sont toujours cachées par celles du bas
  if (uBelow > 0.5 && vLayer < 0.4) discard;
  // Au loin, la mer de nuages se perd dans le noir ; tout près, elle s'ouvre
  float far = 1.0 - smoothstep(14.0, 36.0, length(vWorld.xz));
  float near = smoothstep(0.05, 0.3, length(vWorld - uCamera));
  if (far * near * uOpacity <= 0.0) discard;

  float h = heightAt(vWorld.xz);
  h = mix(h, uFill + (1.0 - uFill) * h, uBelow);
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
  lit *= 1.0 - 0.3 * (1.0 - uBelow) * smoothstep(vLayer + 0.05, vLayer + 0.35, blocker);
#endif

  // Dessous : lavis d'encre, plus sombre là où le nuage est épais, plus clair où il est fin
  // (matière plus fine que la carte, pour que le plafond ne soit jamais un aplat)
  if (uBelow > 0.5) {
    float grain = texture2D(uHeight, vWorld.xz / (2.0 * uHalf) + 0.5).g;
    float thick = clamp(h + (grain - 0.48) * 0.9, 0.0, 1.0);
    lit = mix(0.5, 0.09, smoothstep(0.5, 1.0, thick)) * mix(0.8, 1.15, vLayer);
  }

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
 * Entrée dans le nuage : la page blanche, d'un coup (uAmount passe de 0 à 1 sur quelques
 * centimètres de nuage traversés, voir src/lib/clouds.ts). Au départ de la remontée, elle se
 * dissipe en volutes (uMist : 1 = tout blanc, 0 = plus rien).
 */
export const whiteoutFragmentShader = /* glsl */ `
precision highp float;

uniform float uAmount;
uniform float uMist;
uniform float uTime;
uniform float uAspect;
uniform vec3 uPaper;       // sRGB

varying vec2 vUv;

${cloudNoise}

void main() {
  float mist = 0.0;
  if (uMist > 0.0) {
    vec2 p = vec2(vUv.x * uAspect, vUv.y) * 1.8 + vec2(uTime * 0.03, 0.0);
    float n = clamp(cloudFbm(p + cloudFbm(p * 1.7, 3), 5), 0.0, 1.0);
    // Les volutes fines partent d'abord, les plus denses ensuite ; larges bords fondus
    mist = smoothstep((1.0 - n) * 0.45, (1.0 - n) * 0.45 + 0.55, uMist);
  }
  gl_FragColor = vec4(uPaper, max(uAmount, mist));
}
`;
