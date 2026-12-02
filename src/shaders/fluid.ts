/**
 * Simulation de fluide légère pour l'encre du nom (une passe par image, en ping-pong).
 *
 * Texture d'état (RGBA, demi-flottants) :
 * - rg : vitesse du fluide, en UV par seconde
 * - b  : densité d'encre remuée (0..1), sert à diluer et étaler l'encre
 *
 * À chaque image : advection semi-lagrangienne (le fluide se transporte lui-même),
 * légère diffusion, dissipation, puis le curseur injecte de la vitesse et de la densité.
 * Pas de projection de pression : suffisant pour un tourbillon d'encre, bien moins coûteux.
 */

export const fluidVertexShader = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
}
`;

export const fluidFragmentShader = /* glsl */ `
precision highp float;

uniform sampler2D uPrev;
uniform vec2 uTexel;       // taille d'un texel de la simulation
uniform float uAspect;     // largeur / hauteur de la zone
uniform float uDt;         // secondes depuis l'image précédente
uniform vec2 uPointer;     // position du curseur (UV)
uniform vec2 uVelocity;    // vitesse du curseur (UV / s)
uniform float uActive;     // 1 si le curseur est sur la zone
uniform float uRadius;     // rayon de l'injection (en hauteur de zone)

varying vec2 vUv;

void main() {
  vec4 here = texture2D(uPrev, vUv);

  // Advection : on va chercher ce qui se trouvait « en amont »
  vec2 back = vUv - here.xy * uDt;
  vec4 state = texture2D(uPrev, back);

  // Diffusion légère : l'encre se mélange avec ses voisines
  vec4 around = 0.25 * (
    texture2D(uPrev, back + vec2(uTexel.x, 0.0)) +
    texture2D(uPrev, back - vec2(uTexel.x, 0.0)) +
    texture2D(uPrev, back + vec2(0.0, uTexel.y)) +
    texture2D(uPrev, back - vec2(0.0, uTexel.y))
  );
  state = mix(state, around, 0.2);

  // Dissipation (indépendante du nombre d'images par seconde)
  state.xy *= exp(-uDt * 1.6);
  state.z *= exp(-uDt * 0.9);

  // Injection par le curseur
  vec2 d = (vUv - uPointer) * vec2(uAspect, 1.0);
  float splat = exp(-dot(d, d) / (uRadius * uRadius)) * uActive;
  state.xy += uVelocity * splat;
  state.z += splat * clamp(length(uVelocity) * 0.6, 0.0, 1.0);

  state.xy = clamp(state.xy, vec2(-4.0), vec2(4.0));
  state.z = clamp(state.z, 0.0, 1.0);
  gl_FragColor = state;
}
`;
