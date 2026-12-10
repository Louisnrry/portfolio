/**
 * Descente en parapente (section Depths) : mer de nuages dans les vallées, couleur papier,
 * et entrée dans les nuages (voile plein écran qui finit en page blanche).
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

varying vec3 vWorld;

${cloudNoise}

void main() {
  vec2 p = vWorld.xz * 0.22 + vec2(uTime * 0.012, uTime * 0.004);
  float n = cloudFbm(p, uOctaves);
  // Une nappe presque continue, percée çà et là ; moutonnement clair sur les bosses,
  // sillons gris entre elles
  float density = smoothstep(0.17, 0.37, n);
  float billow = cloudFbm(p * 3.3 + 7.3, uOctaves);
  float shade = mix(0.66, 1.0, smoothstep(0.3, 0.75, billow)) * mix(0.85, 1.0, smoothstep(0.3, 0.6, n));
  // Au loin, la mer de nuages se perd dans le noir ; tout près, elle s'ouvre
  float far = 1.0 - smoothstep(14.0, 36.0, length(vWorld.xz));
  float near = smoothstep(0.05, 0.3, length(vWorld - uCamera));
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
