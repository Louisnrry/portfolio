/**
 * Montagne (section Depths) : refait le matériau Blender `Montagne_NB`,
 * qui ne s'exporte pas (voir docs/05-design.md, « La montagne »).
 *
 * Le GLB ne porte que POSITION (grille régulière). Tout le reste est dans des textures
 * (générées par scripts/mountain/hd.py), lues par projection de dessus :
 * - uData (2048 px) : r = masque de neige doux (le seuil se fait au pixel), g = creux (0)
 *   → arêtes (1), b = strates ;
 * - uNormalMap (2048 px) : normales du relief haute définition, repère de l'objet ;
 * - uRock, uSnow : matières Poly Haven (CC0) en gris, répétées et projetées sur trois
 *   axes : rg = relief fin, b = gris, a = hauteur. Elles apparaissent en s'approchant.
 *
 * Calculs en linéaire comme dans Blender (vue « Standard »), sortie en sRGB.
 *
 * Pages des compétences : chaque page est projetée sur la montagne depuis la pose de
 * caméra de son patch (projection de texture). Vue depuis cette pose, elle est donc
 * exactement à l'écran ; vue de loin, le texte épouse le relief de la neige.
 */

import { PATCHES } from "@/lib/skillsTour";

import { frameFragment, frameVertex } from "./frame";
import { pageInk } from "./page";

const PAGE_COUNT = PATCHES.length;

/**
 * Bruit, dégradés et matières projetées sur trois axes : communs à la montagne et aux
 * lettres de « Welcome to my world » (src/shaders/welcome.ts).
 */
export const terrainChunk = /* glsl */ `
float hash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float noise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x),
        mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x),
        mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}

// Bruit fractal centré sur 0,5, comme la texture « Noise » de Blender
float fbm(vec3 p, int octaves, float roughness) {
  float sum = 0.0;
  float amp = 1.0;
  float norm = 0.0;
  for (int i = 0; i < 6; i++) {
    if (i >= octaves) break;
    sum += amp * noise(p);
    norm += amp;
    amp *= roughness;
    p *= 2.0;
  }
  return sum / norm;
}

// Dégradé à deux ou trois arrêts (ColorRamp linéaire de Blender)
float ramp3(float t, vec3 pos, vec3 val) {
  if (t <= pos.x) return val.x;
  if (t <= pos.y) return mix(val.x, val.y, (t - pos.x) / (pos.y - pos.x));
  if (t <= pos.z) return mix(val.y, val.z, (t - pos.y) / (pos.z - pos.y));
  return val.z;
}

vec3 toSrgb(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

// ---- Matières projetées sur trois axes (pas d'étirement sur les falaises)
vec3 triWeights(vec3 n) {
  vec3 w = pow(abs(n), vec3(4.0));
  return w / (w.x + w.y + w.z);
}

vec4 triSample(sampler2D tex, vec3 p, vec3 w) {
  return texture2D(tex, p.zy) * w.x + texture2D(tex, p.xz) * w.y + texture2D(tex, p.xy) * w.z;
}

// Relief fin en repère tangent posé sur la normale n (mélange « whiteout »)
vec3 triNormal(sampler2D tex, vec3 p, vec3 n, vec3 w, float strength) {
  vec2 tx = (texture2D(tex, p.zy).rg * 2.0 - 1.0) * strength;
  vec2 ty = (texture2D(tex, p.xz).rg * 2.0 - 1.0) * strength;
  vec2 tz = (texture2D(tex, p.xy).rg * 2.0 - 1.0) * strength;
  vec3 nx = vec3(tx + n.zy, abs(n.x)).zyx;
  vec3 ny = vec3(ty + n.xz, abs(n.y)).xzy;
  vec3 nz = vec3(tz + n.xy, abs(n.z));
  nx.x *= sign(n.x);
  ny.y *= sign(n.y);
  nz.z *= sign(n.z);
  return normalize(nx * w.x + ny * w.y + nz * w.z);
}

`;

export const mountainVertexShader = /* glsl */ `
uniform vec3 uSun;
uniform vec3 uFill;

varying vec3 vObject;
varying vec3 vWorld;
varying vec3 vSun;
varying vec3 vFill;

${frameVertex}

void main() {
  // La montagne tourne sur elle-même : neige, strates et relief restent attachés à
  // l'objet, les lumières restent fixes dans le monde. L'éclairage se calcule dans le
  // repère de l'objet : les lumières y sont ramenées (rotation seule : inverse = transposée)
  vSun = uSun * mat3(modelMatrix);
  vFill = uFill * mat3(modelMatrix);
  vObject = position;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = framed(projectionMatrix * viewMatrix * world);
}
`;

export const mountainFragmentShader = /* glsl */ `
precision highp float;

uniform vec3 uInk;          // fond (linéaire)
uniform vec3 uSun;          // direction vers le soleil
uniform vec3 uFill;         // direction vers la lumière d'appoint
uniform float uLight;       // éclairage : assombrie dans le point, 1 dans le noir
uniform vec3 uPaper;        // couleur des pages (linéaire)
uniform float uWhiten;      // fin de plongée : toute la neige à l'écran blanchit jusqu'au papier

uniform sampler2D uData;      // r = neige, g = creux/arêtes, b = strates
uniform sampler2D uNormalMap; // normales du relief fin (repère de l'objet)
uniform sampler2D uRock;      // matière de roche : rg = relief, b = gris, a = hauteur
uniform sampler2D uSnow;      // matière de neige : idem
uniform float uMapHalf;       // la carte couvre [-uMapHalf, uMapHalf]² au sol

// Pages : projecteur (repère de l'objet → clip), œil, distance au patch, écriture (0 → 1)
uniform mat4 uPageMatrix[${PAGE_COUNT}];
uniform vec3 uPageEye[${PAGE_COUNT}];
uniform float uPageDistance[${PAGE_COUNT}];
uniform float uPageReveal[${PAGE_COUNT}];
${PATCHES.map((_, i) => `uniform sampler2D uPage${i};`).join("\n")}

varying vec3 vObject;
varying vec3 vWorld;
varying vec3 vSun;
varying vec3 vFill;

// Normale du relief (carte), utilisée aussi par applyPage
vec3 gNormal;

${frameFragment}
${pageInk}

${terrainChunk}

vec3 applyPage(vec3 color, sampler2D page, mat4 projector, vec3 eye, float dist, float reveal) {
  if (reveal <= 0.0) return color;
  vec4 clip = projector * vec4(vObject, 1.0);
  vec2 uv = clip.xy / max(clip.w, 1e-3) * 0.5 + 0.5;
  // Lue avant tout branchement : les mipmaps ont besoin des dérivées
  vec4 texel = texture2D(page, uv);
  if (clip.w < 0.1) return color;
  // Écart à la profondeur du patch : le texte ne traverse pas la montagne
  float gap = abs(clip.w - dist);

  // Encre : le texte écrit reste sur la neige
  if (reveal > 0.0) {
    vec2 inPage = step(0.0, uv) * step(uv, vec2(1.0));
    float facing = smoothstep(0.0, 0.25, dot(gNormal, normalize(eye - vObject)));
    float ink = pageInk(texel, uv, reveal) * inPage.x * inPage.y * facing;
    ink *= 1.0 - smoothstep(1.2, 2.0, gap);
    color = mix(color, uInk, ink);
  }
  return color;
}

void main() {
  float inside = insideDot();
  if (inside <= 0.0) discard;

  // Cartes (projection de dessus) : 0,012 unité par pixel
  vec2 mapUv = vec2(vObject.x + uMapHalf, uMapHalf - vObject.z) / (2.0 * uMapHalf);
  vec3 data = texture2D(uData, mapUv).rgb;
  float snowMask = data.r;
  float ridge = data.g;
  float strata = data.b;
  gNormal = normalize(texture2D(uNormalMap, mapUv).rgb * 2.0 - 1.0);

  // Proximité : les matières n'apparaissent qu'en s'approchant (vue d'ensemble graphique)
  float dist = distance(cameraPosition, vWorld);
  float near = 1.0 - smoothstep(6.0, 22.0, dist);
  float close = 1.0 - smoothstep(0.8, 4.0, dist);
  vec3 w = triWeights(gNormal);
  vec3 pr = vObject * ROCK_SCALE;
  vec4 rockTex = triSample(uRock, pr, w);
#if DETAIL_SCALES > 1
  vec4 rockFine = triSample(uRock, vObject * ROCK_SCALE * 3.7 + 0.37, w);
  rockTex = mix(rockTex, rockTex * 0.5 + rockFine * 0.5, close);
#endif
  // Neige : deux échelles décalées (sans rapport entier), pour que la répétition
  // de la matière ne se voie pas de près
  vec3 ps1 = vObject * SNOW_SCALE;
  vec3 ps2 = vObject * SNOW_SCALE * 0.37 + 0.61;
  vec4 snowTex = mix(triSample(uSnow, ps1, w), triSample(uSnow, ps2, w), 0.5);

  // 1. Roche : dégradé sur les creux / arêtes, strates, puis gris de la matière
  vec3 rock = vec3(ramp3(ridge, vec3(0.25, 0.5, 0.78), vec3(0.010, 0.034, 0.085)));
  rock.b *= 1.04;
  rock *= mix(0.8, 1.2, strata);
  rock *= mix(1.0, mix(0.62, 1.38, rockTex.b), 0.35 + 0.65 * near);

  // 2. Neige : masque + bruit + creux de la roche (la neige s'y loge, glisse des bosses)
  float large = fbm(vObject * 2.2, 5, 0.55);
  float fine = fbm(vObject * 9.0 + 4.1, 4, 0.6);
  float snowValue = snowMask + (large * 0.30 - 0.15) + (fine * 0.16 - 0.08)
    + (0.5 - rockTex.a) * 0.30;
  float snow = smoothstep(0.44, 0.56, snowValue);

  // 3. Couleur de la neige : plus grise dans les creux, grain de la matière de près
  float t = clamp((ridge - 0.30) / (0.62 - 0.30), 0.0, 1.0);
  vec3 snowColor = mix(vec3(0.620, 0.600, 0.570), vec3(0.905, 0.879, 0.823), t);
  snowColor *= mix(1.0, mix(0.94, 1.03, snowTex.b), near);

  vec3 albedo = mix(rock, snowColor, snow);

  // 4. Relief : carte haute définition + matières de près
  vec3 nObj = gNormal;
  vec3 rockN = triNormal(uRock, pr, gNormal, w, 1.0);
  // Relief de neige discret : les petits creux de la matière deviennent sinon des
  // motifs (croix, tirets) qui se répètent
  vec3 snowN = normalize(triNormal(uSnow, ps1, gNormal, w, 0.22) + triNormal(uSnow, ps2, gNormal, w, 0.3));
  vec3 detailN = normalize(mix(rockN, snowN, snow));
  nObj = normalize(mix(nObj, detailN, 0.25 + 0.75 * near));

  // 5. Diffus seul : soleil (2,6) + appoint opposé (0,7), sans ombre
  // Un soleil Blender donne un éclairement : la surface diffuse en renvoie 1/π.
  // Légère surexposition (×1,3) pour retrouver la neige du rendu Blender (mountain.webp)
  float light = (2.6 * max(dot(nObj, normalize(vSun)), 0.0)
    + 0.7 * max(dot(nObj, normalize(vFill)), 0.0)) * 1.3 / 3.14159265;
  vec3 lit = albedo * light;

  // 6. La base se fond dans le noir du fond
  float fade = smoothstep(0.4, 3.4, vObject.y);
  vec3 color = mix(uInk, lit, fade);

  // 7. Fin de plongée : la neige, qui remplit alors l'écran, blanchit d'un bloc
  //    jusqu'au papier (aucune forme ni bord : c'est la neige qui devient page)
  color = mix(color, uPaper, uWhiten);

  // 8. Pages des compétences
${PATCHES.map(
  (_, i) =>
    `  color = applyPage(color, uPage${i}, uPageMatrix[${i}], uPageEye[${i}], uPageDistance[${i}], uPageReveal[${i}]);`,
).join("\n")}

  // Assombrie dans le point, éclairée une fois dans le noir ; bord du point adouci
  color = mix(uInk, color, uLight * inside);

  gl_FragColor = vec4(toSrgb(color), 1.0);
}
`;
