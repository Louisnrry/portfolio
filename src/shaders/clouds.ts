/**
 * Descente en parapente (section Depths) : mer de nuages dans les vallées, couleur papier,
 * jusqu'aux lettres de « Welcome to my world », et papier plein écran de la fin.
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

export const cloudsVertexShader = /* glsl */ `
varying vec3 vWorld;

void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

/** Mer de nuages : plan horizontal, bruit qui dérive lentement, effacé au loin. */
export const cloudsFragmentShader = /* glsl */ `
precision highp float;

uniform float uTime;
uniform float uOpacity;
uniform vec3 uPaper;       // sRGB
uniform vec3 uCamera;
uniform int uOctaves;
uniform vec2 uLettersA;    // extrémités de la ligne des lettres (sol, monde)
uniform vec2 uLettersB;
uniform float uLettersShown; // les lettres sont sorties des nuages (0 → 1)

varying vec3 vWorld;

${cloudNoise}

float segmentDistance(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  float t = clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0);
  return length(p - a - ab * t);
}

void main() {
  vec2 p = vWorld.xz * 0.22 + vec2(uTime * 0.012, uTime * 0.004);
  float n = cloudFbm(p, uOctaves);
  // Une nappe presque continue, percée çà et là ; moutonnement clair sur les bosses,
  // sillons gris entre elles
  float density = smoothstep(0.17, 0.37, n);
  float billow = cloudFbm(p * 3.3 + 7.3, uOctaves);
  float shade = mix(0.66, 1.0, smoothstep(0.3, 0.75, billow)) * mix(0.85, 1.0, smoothstep(0.3, 0.6, n));
  // Au loin, la mer de nuages se perd dans le noir : elle entoure la montagne, la vallée
  // jusqu'aux lettres et le pied des lettres ; tout près, elle s'ouvre
  vec2 lettersMid = (uLettersA + uLettersB) * 0.5;
  float around = 1.0 - smoothstep(14.0, 36.0, length(vWorld.xz));
  float valley = 1.0 - smoothstep(5.0, 16.0, segmentDistance(vWorld.xz, vec2(0.0), lettersMid));
  float toLetters = segmentDistance(vWorld.xz, uLettersA, uLettersB);
  float letters = 1.0 - smoothstep(4.0, 14.0, toLetters);
  float far = max(around, max(valley, letters));
  float near = smoothstep(0.05, 0.3, length(vWorld - uCamera));
  // Ombre douce des lettres posées sur la mer de nuages
  shade *= mix(0.55, 1.0, smoothstep(0.0, 3.5, toLetters) * uLettersShown + (1.0 - uLettersShown));
  float alpha = density * far * near * uOpacity;
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(uPaper * shade, alpha);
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
 * Page blanche de la fin : la neige de la lettre où l'on entre remplit déjà l'écran et
 * est devenue papier ; ce voile plein écran couvre ce qui en dépasserait encore.
 */
export const whiteoutFragmentShader = /* glsl */ `
precision highp float;

uniform float uAmount;
uniform vec3 uPaper;       // sRGB

void main() {
  gl_FragColor = vec4(uPaper, uAmount);
}
`;
