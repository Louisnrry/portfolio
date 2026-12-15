/**
 * « Encre dans l'eau » : le curseur fend l'encre comme un doigt dans l'eau.
 *
 * Un champ partagé, en coordonnées d'écran (px CSS, origine en bas à gauche),
 * calculé en ping-pong par InkWater (components/canvas/cursor) :
 * - rg : déplacement de l'encre (px) — les bords de la coupure sont repoussés de
 *        part et d'autre du passage, avec un léger sillage dans le sens du mouvement ;
 * - b  : coupure (0..1) — là où le curseur vient de passer, l'encre est fendue ;
 * - a  : la même coupure, plus fine, pour les petits textes (ils restent lisibles).
 * Le tout se résorbe en ~1 s : la coupure se referme des bords vers le centre
 * et l'encre repoussée revient. Plus le geste est rapide, plus la coupure est large.
 *
 * Les shaders d'encre (nom, fleurs, textes) lisent ce champ avec `waterSampling`.
 */

/** Largeur de la coupure fine (petits textes) par rapport à la coupure normale. */
const FINE = "0.35";

export const waterVertexShader = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
}
`;

export const waterFragmentShader = /* glsl */ `
precision highp float;

uniform sampler2D uPrev;
uniform vec2 uTexel;        // taille d'un texel du champ
uniform vec2 uRes;          // taille de l'écran (px CSS)
uniform vec2 uFrom;         // position précédente du curseur (px)
uniform vec2 uTo;           // position actuelle
uniform float uStrength;    // 0..1 selon la vitesse du geste
uniform float uActive;      // 0 quand le curseur est hors de la fenêtre
uniform float uDecayCut;    // résorption de la coupure pour cette image
uniform float uDecayPush;   // retour de l'encre repoussée pour cette image

varying vec2 vUv;

void main() {
  vec4 previous = texture2D(uPrev, vUv);
  vec4 around = 0.25 * (
    texture2D(uPrev, vUv + vec2(uTexel.x, 0.0)) +
    texture2D(uPrev, vUv - vec2(uTexel.x, 0.0)) +
    texture2D(uPrev, vUv + vec2(0.0, uTexel.y)) +
    texture2D(uPrev, vUv - vec2(0.0, uTexel.y))
  );
  // L'eau se calme : diffusion légère (le déplacement s'adoucit, la coupure reste nette)
  vec4 state = previous;
  state.rg = mix(previous.rg, around.rg, 0.2);
  state.b = mix(previous.b, around.b, 0.05);
  state.rg *= uDecayPush;
  state.ba *= uDecayCut;

  float k = uStrength * uActive;
  if (k > 0.001) {
    // Distance au segment parcouru par le curseur pendant cette image
    vec2 p = vUv * uRes;
    vec2 ab = uTo - uFrom;
    float len2 = dot(ab, ab);
    float h = len2 > 1e-4 ? clamp(dot(p - uFrom, ab) / len2, 0.0, 1.0) : 0.0;
    vec2 offset = p - (uFrom + ab * h);
    float d = length(offset);
    vec2 normal = d > 1e-3 ? offset / d : vec2(0.0);
    vec2 direction = len2 > 1e-4 ? ab * inversesqrt(len2) : vec2(0.0);

    // Demi-largeur de la coupure (px) : fine, un peu plus large si le geste est rapide
    float core = mix(3.0, 10.0, uStrength);
    float cut = exp(-(d * d) / (core * core)) * k;
    float fineCore = core * ${FINE};
    float fineCut = exp(-(d * d) / (fineCore * fineCore)) * k;

    // Les bords sont repoussés vers l'extérieur (seulement hors de la fente, sinon
    // l'encre de l'autre côté viendrait la reboucher), plus un sillage dans le sens du geste
    float band = smoothstep(0.6 * core, core, d) * exp(-pow((d - core) / (core * 1.3), 2.0));
    vec2 push = normal * core * 0.9 * band * k;
    vec2 wake = direction * core * 0.5 * exp(-(d * d) / (4.0 * core * core)) * k;
    vec2 displacement = push + wake;

    if (dot(displacement, displacement) > dot(state.rg, state.rg)) state.rg = displacement;
    state.b = max(state.b, cut);
    state.a = max(state.a, fineCut);
  }

  gl_FragColor = state;
}
`;

/**
 * À insérer dans un shader d'encre, après sa fonction noise(vec2).
 * Uniforms à fournir : uWater, uWaterOn, uScreen (px physiques du canvas),
 * uViewPx (px CSS de la vue), uMirror (1.0 si la vue est retournée).
 */
export const waterSampling = /* glsl */ `
uniform sampler2D uWater;
uniform float uWaterOn;
uniform vec2 uScreen;
uniform vec2 uViewPx;

// État du champ sous ce pixel
vec4 waterAt() {
  return texture2D(uWater, gl_FragCoord.xy / uScreen) * uWaterOn;
}

// État du champ pour un texte : fine = 0 grand titre (comme le nom), 1 petit texte
vec4 waterFor(vec4 water, float fine) {
  return vec4(water.rg * mix(1.0, ${FINE}, fine), mix(water.b, water.a, fine), water.a);
}

// Coordonnées d'où vient l'encre de ce pixel (déplacée par l'eau)
vec2 waterUv(vec2 uv, vec4 water, float mirrored) {
  vec2 d = water.rg / uViewPx;
  d.x *= 1.0 - 2.0 * mirrored;
  return uv - d;
}

// 1 là où l'encre est fendue ; bords irréguliers comme de l'encre qui s'ouvre
float waterCut(vec4 water) {
  float n = noise(gl_FragCoord.xy * 0.05) * 0.6 + noise(gl_FragCoord.xy * 0.17) * 0.4;
  return smoothstep(0.3, 0.42, water.b + (n - 0.5) * 0.2);
}

// Encre plus claire au bord de la coupure (elle se dilue dans l'eau)
float waterThinning(vec4 water) {
  return 1.0 - 0.3 * smoothstep(0.18, 0.32, water.b);
}
`;
