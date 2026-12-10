/**
 * « Welcome to my world » en lettres 3D, au bout de la vallée (descente en parapente,
 * section Depths) : sculptées dans la même roche que la montagne, couvertes de neige sur
 * la face avant et les dessus. Elles sortent de la mer de nuages une à une (uRise), et la
 * neige d'une lettre devient la page blanche quand on y entre (uWhiten).
 *
 * Repère des lettres (voir src/lib/flight.ts, WELCOME) : x le long de la ligne, y vers
 * le haut, z vers le sommet. Calculs en linéaire comme la montagne, sortie en sRGB.
 */

import { terrainChunk } from "./mountain";

export const lettersVertexShader = /* glsl */ `
attribute float aLetter;

uniform float uRise[LETTER_COUNT];

varying vec3 vLocal;
varying vec3 vNormal;
varying vec3 vWorld;

void main() {
  // Les matières restent attachées à la lettre pendant qu'elle monte
  vLocal = position;
  vNormal = normal;
  vec3 p = position;
  p.y += uRise[int(aLetter + 0.5)];
  vec4 world = modelMatrix * vec4(p, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const lettersFragmentShader = /* glsl */ `
precision highp float;

uniform vec3 uInk;          // fond (linéaire)
uniform vec3 uPaper;        // page (linéaire)
uniform vec3 uKey;          // direction vers la lumière principale (repère des lettres)
uniform vec3 uFill;         // direction vers l'appoint
uniform float uLight;       // éclairage de la scène (0 → 1)
uniform float uWhiten;      // entrée dans la lettre : la neige devient papier
uniform float uCloudTop;    // dessus de la mer de nuages (monde)
uniform sampler2D uRock;    // matière de roche : rg = relief, b = gris, a = hauteur
uniform sampler2D uSnow;    // matière de neige : idem

varying vec3 vLocal;
varying vec3 vNormal;
varying vec3 vWorld;

${terrainChunk}

void main() {
  vec3 n = normalize(vNormal);
  float dist = distance(cameraPosition, vWorld);
  float near = 1.0 - smoothstep(6.0, 22.0, dist);

  vec3 w = triWeights(n);
  vec3 pr = vLocal * ROCK_SCALE;
  vec4 rockTex = triSample(uRock, pr, w);
  vec3 ps1 = vLocal * SNOW_SCALE;
  vec3 ps2 = vLocal * SNOW_SCALE * 0.37 + 0.61;
  vec4 snowTex = mix(triSample(uSnow, ps1, w), triSample(uSnow, ps2, w), 0.5);

  // 1. Roche : sombre, strates horizontales, gris de la matière
  float strata = fbm(vec3(vLocal.y * 1.4, vLocal.x * 0.08, vLocal.z * 0.08), 3, 0.5);
  vec3 rock = vec3(0.03) * mix(0.7, 1.3, strata);
  rock *= mix(1.0, mix(0.62, 1.38, rockTex.b), 0.35 + 0.65 * near);

  // 2. Neige : la face avant et les dessus en sont couverts ; la roche affleure sur les
  //    côtés, et sur la face seulement en quelques grandes plaques vers le pied
  float front = smoothstep(0.35, 0.9, n.z);
  float top = smoothstep(0.35, 0.85, n.y);
  float large = fbm(vLocal * 0.35, 5, 0.5);
  float fine = fbm(vLocal * 2.6 + 4.1, 4, 0.6);
  float low = 1.0 - smoothstep(0.0, 2.2, vLocal.y);
  float snowValue = front * (0.95 - 0.45 * low) + top * 0.85 + (large * 0.6 - 0.3)
    + (fine * 0.12 - 0.06) + (0.5 - rockTex.a) * 0.2;
  float snow = smoothstep(0.44, 0.56, snowValue);

  // 3. Couleur de la neige : plus grise vers le pied, grain de la matière de près
  vec3 snowColor = mix(vec3(0.62, 0.6, 0.57), vec3(0.905, 0.879, 0.823), smoothstep(0.0, 3.0, vLocal.y));
  snowColor *= mix(1.0, mix(0.94, 1.03, snowTex.b), near);
  vec3 albedo = mix(rock, snowColor, snow);

  // 4. Relief fin des matières
  vec3 rockN = triNormal(uRock, pr, n, w, 1.0);
  vec3 snowN = normalize(triNormal(uSnow, ps1, n, w, 0.22) + triNormal(uSnow, ps2, n, w, 0.3));
  vec3 detailN = normalize(mix(rockN, snowN, snow));
  vec3 nl = normalize(mix(n, detailN, 0.3 + 0.7 * near));

  // 5. Diffus seul, comme la montagne : principale (2,6) + appoint (0,7)
  float light = (2.6 * max(dot(nl, uKey), 0.0) + 0.7 * max(dot(nl, uFill), 0.0)) * 1.3 / 3.14159265;
  vec3 color = albedo * light;

  // 6. Ce qui plonge dans la mer de nuages se fond dans le noir (elle n'est pas opaque
  //    partout) : la montée des lettres et le jambage du « y »
  color = mix(uInk, color, smoothstep(uCloudTop - 0.7, uCloudTop + 0.15, vWorld.y));
  // Au loin, un peu de brume noire
  color = mix(color, uInk, 0.35 * smoothstep(30.0, 70.0, dist));

  // 7. Entrée dans la lettre : la neige, qui remplit l'écran, devient la page
  color = mix(color, uPaper, uWhiten);

  color = mix(uInk, color, uLight);
  gl_FragColor = vec4(toSrgb(color), 1.0);
}
`;

/**
 * Neige soufflée des arêtes : des grains partent des dessus des lettres, emportés par le
 * vent le long de la ligne et vers l'arrière, et s'effacent.
 */
export const driftVertexShader = /* glsl */ `
attribute float aLetter;
attribute float aSeed;

uniform float uRise[LETTER_COUNT];
uniform float uShown[LETTER_COUNT];
uniform float uTime;
uniform float uViewport;    // hauteur de l'écran en pixels réels
uniform float uSize;        // taille d'un grain (unités)

varying float vAlpha;

void main() {
  float seed = aSeed;
  float speed = 0.16 + 0.12 * fract(seed * 13.7);
  float age = fract(uTime * speed + seed);
  vec3 p = position;
  p.y += uRise[int(aLetter + 0.5)];
  // Vent : le long de la ligne, vers l'arrière, en montant un peu, avec des remous
  float gust = 1.6 + 1.2 * fract(seed * 7.3);
  p += vec3(1.0, 0.28, -0.55) * age * gust * 2.2;
  p += vec3(
    sin(uTime * 1.3 + seed * 40.0),
    sin(uTime * 1.7 + seed * 23.0) * 0.6,
    cos(uTime * 1.1 + seed * 31.0)
  ) * 0.18 * age;
  vec4 mv = viewMatrix * modelMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float size = uSize * (0.6 + 0.8 * fract(seed * 5.1));
  gl_PointSize = clamp(size * projectionMatrix[1][1] * 0.5 * uViewport / max(-mv.z, 0.01), 1.0, 48.0);
  vAlpha = smoothstep(0.0, 0.12, age) * (1.0 - age) * uShown[int(aLetter + 0.5)];
}
`;

export const driftFragmentShader = /* glsl */ `
precision highp float;

uniform vec3 uColor;        // sRGB
uniform float uOpacity;

varying float vAlpha;

void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float alpha = (1.0 - smoothstep(0.3, 1.0, d)) * vAlpha * uOpacity * 0.75;
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(uColor, alpha);
}
`;
