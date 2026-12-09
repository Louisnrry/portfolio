/**
 * Montagne (section Depths) : refait le matériau Blender `Montagne_NB`,
 * qui ne s'exporte pas (voir docs/05-design.md, « La montagne »).
 *
 * Le GLB ne porte que POSITION, NORMAL et COLOR_0 ; COLOR_0 n'est pas une couleur :
 * - r : masque de neige doux (le seuil se fait au pixel, avec du bruit) ;
 * - g : creux (0) → arêtes (1), 0,5 sur une pente neutre ;
 * - b : strates et grain de la roche.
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

export const mountainVertexShader = /* glsl */ `
attribute vec3 color;

varying vec3 vData;
varying vec3 vNormal;
varying vec3 vObject;
varying vec3 vObjectNormal;

${frameVertex}

void main() {
  vData = color;
  // La montagne tourne sur elle-même : normale dans le monde (lumières fixes),
  // neige et strates restent attachées à l'objet
  vNormal = mat3(modelMatrix) * normal;
  vObject = position;
  vObjectNormal = normal;
  gl_Position = framed(projectionMatrix * modelViewMatrix * vec4(position, 1.0));
}
`;

export const mountainFragmentShader = /* glsl */ `
precision highp float;

uniform vec3 uInk;          // fond (linéaire)
uniform vec3 uSun;          // direction vers le soleil
uniform vec3 uFill;         // direction vers la lumière d'appoint
uniform float uLight;       // éclairage : assombrie dans le point, 1 dans le noir
uniform vec3 uPaper;        // couleur des pages (linéaire)

// Pages : projecteur (repère de l'objet → clip), œil, distance au patch,
// écriture (0 → 1) et papier (0 → 1 pendant la plongée)
uniform mat4 uPageMatrix[${PAGE_COUNT}];
uniform vec3 uPageEye[${PAGE_COUNT}];
uniform float uPageDistance[${PAGE_COUNT}];
uniform float uPageReveal[${PAGE_COUNT}];
uniform float uPagePaper[${PAGE_COUNT}];
${PATCHES.map((_, i) => `uniform sampler2D uPage${i};`).join("\n")}

varying vec3 vData;
varying vec3 vNormal;
varying vec3 vObject;
varying vec3 vObjectNormal;

${frameFragment}
${pageInk}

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

// La page, vue depuis son patch, recouvre un peu plus que l'écran (bord bruité)
const float PAGE_MARGIN = 0.12;

vec3 applyPage(vec3 color, sampler2D page, mat4 projector, vec3 eye, float dist, float reveal, float paper) {
  if (reveal <= 0.0 && paper <= 0.0) return color;
  vec4 clip = projector * vec4(vObject, 1.0);
  vec2 uv = clip.xy / max(clip.w, 1e-3) * 0.5 + 0.5;
  // Lue avant tout branchement : les mipmaps ont besoin des dérivées
  vec4 texel = texture2D(page, uv);
  if (clip.w < 0.1) return color;
  // Écart à la profondeur du patch : le texte ne traverse pas la montagne
  float gap = abs(clip.w - dist);

  // Papier : la neige du patch devient une page blanche pendant la plongée.
  // À la fin, toute la zone vue depuis la pose est du papier (crêtes du fond comprises).
  if (paper > 0.0) {
    float reach = mix(1.6, 80.0, smoothstep(0.8, 1.0, paper));
    vec2 q = abs(uv - 0.5) - 0.5 - PAGE_MARGIN;
    float outside = length(max(q, 0.0)) + (fbm(vObject * 5.0, 3, 0.6) - 0.5) * 0.06;
    float mask = 1.0 - smoothstep(-0.02, 0.03, outside);
    mask *= 1.0 - smoothstep(reach * 0.7, reach, gap);
    color = mix(color, uPaper, paper * mask);
  }

  // Encre : le texte écrit reste sur la neige
  if (reveal > 0.0) {
    vec2 inPage = step(0.0, uv) * step(uv, vec2(1.0));
    float facing = smoothstep(0.0, 0.25, dot(normalize(vObjectNormal), normalize(eye - vObject)));
    float ink = pageInk(texel, uv, reveal) * inPage.x * inPage.y * facing;
    ink *= 1.0 - smoothstep(1.2, 2.0, gap);
    color = mix(color, uInk, ink);
  }
  return color;
}

void main() {
  float inside = insideDot();
  if (inside <= 0.0) discard;
  float snowMask = vData.r;
  float ridge = vData.g;
  float strata = vData.b;

  // 1. Roche : dégradé sur les creux / arêtes, multiplié par les strates
  vec3 rock = vec3(ramp3(ridge, vec3(0.25, 0.5, 0.78), vec3(0.010, 0.034, 0.085)));
  rock.b *= 1.04;
  rock *= mix(0.8, 1.2, strata);

  // 2. Neige : masque + bruit étiré en hauteur (coordonnées Blender : z vers le haut)
  vec3 blender = vec3(vObject.x, -vObject.z, vObject.y * 0.28);
  float large = fbm(blender * 2.2, 6, 0.6);
  float fine = fbm(blender * 14.0, 4, 0.7);
  float snowValue = snowMask + (large * 0.36 - 0.18) + (fine * 0.26 - 0.13);
  float snow = smoothstep(0.43, 0.57, snowValue);

  // 3. Couleur de la neige : plus grise dans les creux
  float t = clamp((ridge - 0.30) / (0.62 - 0.30), 0.0, 1.0);
  vec3 snowColor = mix(vec3(0.620, 0.600, 0.570), vec3(0.905, 0.879, 0.823), t);

  vec3 albedo = mix(rock, snowColor, snow);

  // 4. Diffus seul : soleil (2,6) + appoint opposé (0,7), sans ombre
  vec3 n = normalize(vNormal);
  // Un soleil Blender donne un éclairement : la surface diffuse en renvoie 1/π.
  // Légère surexposition (×1,3) pour retrouver la neige du rendu Blender (mountain.webp)
  float light = (2.6 * max(dot(n, uSun), 0.0) + 0.7 * max(dot(n, uFill), 0.0)) * 1.3 / 3.14159265;
  vec3 lit = albedo * light;

  // 5. La base se fond dans le noir du fond
  float fade = smoothstep(0.4, 3.4, vObject.y);
  vec3 color = mix(uInk, lit, fade);

  // 6. Pages des compétences
${PATCHES.map(
  (_, i) =>
    `  color = applyPage(color, uPage${i}, uPageMatrix[${i}], uPageEye[${i}], uPageDistance[${i}], uPageReveal[${i}], uPagePaper[${i}]);`,
).join("\n")}

  // Assombrie dans le point, éclairée une fois dans le noir ; bord du point adouci
  color = mix(uInk, color, uLight * inside);

  gl_FragColor = vec4(toSrgb(color), 1.0);
}
`;
