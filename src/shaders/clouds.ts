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
  float near = smoothstep(0.1, 0.6, length(vWorld - uCamera));
  // La caméra traverse la nappe : on ne la voit pas par la tranche
  near *= smoothstep(0.04, 0.35, abs(uCamera.y - vWorld.y));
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
 * Entrée dans les nuages : des nappes blanches passent devant l'objectif et se
 * referment jusqu'à la page blanche (uAmount = 1).
 */
export const whiteoutFragmentShader = /* glsl */ `
precision highp float;

uniform float uAmount;      // nappes devant l'objectif
uniform float uVeil;        // voile laiteux, une fois dans le nuage
uniform float uTime;
uniform float uAspect;
uniform vec3 uPaper;       // sRGB

varying vec2 vUv;

${cloudNoise}

void main() {
  vec2 p = vec2(vUv.x * uAspect, vUv.y) * 2.6 + vec2(uTime * 0.05, -uTime * 0.22);
  float n = cloudFbm(p, 4);
  float alpha = smoothstep(n - 0.22, n + 0.22, uAmount * 1.5 - 0.25);
  alpha = max(alpha, uVeil * mix(0.85, 1.0, n));
  alpha = max(alpha, step(0.999, uVeil));
  gl_FragColor = vec4(uPaper, alpha);
}
`;
