/**
 * Descente en parapente (section Depths) : mer de nuages dans les vallées, couleur papier,
 * et page blanche plein écran à la fin de la plongée dans le « o » du message.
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
  // (jusque sous le message, à ~35 unités du sommet)
  float far = 1.0 - smoothstep(40.0, 80.0, length(vWorld.xz));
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

/** Page blanche à la fin de la plongée dans le « o » : papier uni, opacité uAmount. */
export const whiteoutFragmentShader = /* glsl */ `
precision highp float;

uniform float uAmount;
uniform vec3 uPaper;       // sRGB

void main() {
  gl_FragColor = vec4(uPaper, uAmount);
}
`;
