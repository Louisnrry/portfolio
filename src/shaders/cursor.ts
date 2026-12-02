/**
 * Curseur d'encre : un rond qui laisse une petite traînée.
 *
 * Deux passes :
 * 1. trailFragmentShader (dans une texture, en ping-pong) : à chaque image, la trace
 *    précédente s'estompe et s'adoucit un peu, et le curseur « tamponne » un segment
 *    arrondi entre sa position précédente et l'actuelle (pas de trou si la souris va vite).
 * 2. cursorFragmentShader (à l'écran) : seuil bruité sur la trace → bords d'encre
 *    irréguliers, traînée qui s'amincit en séchant ; puis le rond, net, avec un liseré
 *    couleur papier pour rester visible sur l'encre noire.
 *
 * Toutes les positions et tailles sont en pixels CSS.
 */

export const cursorVertexShader = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
}
`;

export const trailFragmentShader = /* glsl */ `
precision highp float;

uniform sampler2D uPrev;
uniform vec2 uTexel;     // taille d'un texel de la trace
uniform vec2 uRes;       // taille de l'écran (px CSS)
uniform vec2 uFrom;      // position précédente du curseur (px, origine en bas à gauche)
uniform vec2 uTo;        // position actuelle
uniform float uRadius;   // rayon du tampon (px)
uniform float uDecay;    // facteur d'estompage pour cette image
uniform float uActive;   // 0 quand le curseur est hors de la fenêtre

varying vec2 vUv;

float sdSegment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
  return length(pa - ba * h);
}

void main() {
  float previous = texture2D(uPrev, vUv).r;
  float around = 0.25 * (
    texture2D(uPrev, vUv + vec2(uTexel.x, 0.0)).r +
    texture2D(uPrev, vUv - vec2(uTexel.x, 0.0)).r +
    texture2D(uPrev, vUv + vec2(0.0, uTexel.y)).r +
    texture2D(uPrev, vUv - vec2(0.0, uTexel.y)).r
  );
  // L'encre déposée s'étale légèrement et sèche
  float value = mix(previous, around, 0.3) * uDecay;

  vec2 p = vUv * uRes;
  float d = sdSegment(p, uFrom, uTo);
  float stamp = (1.0 - smoothstep(uRadius * 0.4, uRadius, d)) * uActive;

  gl_FragColor = vec4(max(value, stamp), 0.0, 0.0, 1.0);
}
`;

export const cursorFragmentShader = /* glsl */ `
precision highp float;

uniform sampler2D uTrail;
uniform vec2 uRes;        // taille de l'écran (px CSS)
uniform vec2 uPointer;    // position du curseur (px, origine en bas à gauche)
uniform float uDot;       // rayon du rond (px)
uniform float uVisible;   // 0 quand le curseur est hors de la fenêtre
uniform float uTime;
uniform vec3 uInkColor;
uniform vec3 uPaperColor;

varying vec2 vUv;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

void main() {
  vec2 p = vUv * uRes;

  // Traînée : plus la trace est ancienne (valeur basse), plus elle est fine et diluée
  float trace = texture2D(uTrail, vUv).r;
  float n = noise(p * 0.08 + uTime * 0.6) * 0.6 + noise(p * 0.21) * 0.4;
  float threshold = 0.4 + (n - 0.5) * 0.3;
  float trail = smoothstep(threshold, threshold + 0.08, trace);
  trail *= mix(0.6, 1.0, smoothstep(0.5, 0.95, trace));

  // Le rond
  float d = length(p - uPointer);
  float disc = (1.0 - smoothstep(uDot - 1.0, uDot, d)) * uVisible;
  float ring = (smoothstep(uDot - 0.5, uDot, d) - smoothstep(uDot + 1.0, uDot + 2.0, d)) * uVisible;

  float ink = max(trail, disc);
  vec4 color = vec4(uInkColor, ink);
  color = mix(color, vec4(uPaperColor, 1.0), ring * (1.0 - disc) * 0.85);

  if (color.a < 0.002) discard;
  gl_FragColor = color;
}
`;
