"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  Matrix4,
  Vector2,
  Vector3,
  type ShaderMaterial,
} from "three";

import { depthsScene } from "@/lib/depths";
import { colors, hexToRgb01 } from "@/lib/tokens";
import { snowFragmentShader, snowVertexShader } from "@/shaders/snow";

import { frameUniforms, updateFrameUniforms } from "./frame";

/** Boîte où tombent les flocons : autour de la montagne et jusque devant la caméra. */
const BOX_MIN = new Vector3(-16, 0, -10);
const BOX_SIZE = new Vector3(32, 16, 38);
/** Retour au calme du vent après un geste (par seconde). */
const WIND_DECAY = 2.2;
/** Poussée maximale du vent (px). */
const WIND_MAX = 90;
/** Descente : boîte de flocons qui suit la caméra. */
const FOLLOW_SIZE = new Vector3(6, 6, 6);
/** Durée de « pose » des traînées (s) : longueur = déplacement à l'écran pendant ce temps. */
const EXPOSURE = 1 / 30;
/** Les flocons de la descente apparaissent au début de la montée, ceux de la vue d'ensemble s'effacent. */
const FLIGHT_IN = 0.1;

/** Générateur pseudo-aléatoire déterministe : mêmes flocons à chaque visite. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Props = {
  count: number;
  /** Vent du curseur (niveau Complet, souris). */
  wind: boolean;
  /** Descente en parapente : les flocons entourent la caméra au lieu de la montagne. */
  follow?: boolean;
  /** Traînées selon la vitesse de la caméra (niveau Complet). */
  streaks?: boolean;
};

/**
 * Petits flocons blancs, clairsemés, qui tombent devant et derrière la montagne.
 * En mode `follow` (descente), ils tombent dans une boîte qui suit la caméra et
 * s'étirent en traînées quand elle va vite.
 */
export function Snow({ count, wind, follow = false, streaks = false }: Props) {
  const materialRef = useRef<ShaderMaterial>(null);
  const size = useThree((state) => state.size);

  const geometry = useMemo(() => {
    const random = mulberry32(follow ? 11 : 7);
    const seeds = new Float32Array(count * 4);
    for (let i = 0; i < seeds.length; i++) seeds[i] = random();
    const g = new BufferGeometry();
    g.setAttribute("aSeed", new BufferAttribute(seeds, 4));
    // three exige une position ; le shader calcule la sienne
    g.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
    return g;
  }, [count, follow]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uBoxMin: { value: BOX_MIN },
      uBoxSize: { value: follow ? FOLLOW_SIZE : BOX_SIZE },
      uFollow: { value: follow ? 1 : 0 },
      uCamera: { value: new Vector3() },
      uPrevViewProjection: { value: new Matrix4() },
      uStreak: { value: 0 },
      ...frameUniforms(),
      uViewPx: { value: new Vector2(1, 1) },
      uMouse: { value: new Vector2(-1e4, -1e4) },
      uWind: { value: new Vector2(0, 0) },
      uColor: { value: hexToRgb01(colors.paper) },
      uOpacity: { value: 0 },
    }),
    [follow],
  );

  // Curseur : position et vitesse lissée (px CSS, origine en bas à gauche)
  const pointer = useRef({ x: -1e4, y: -1e4, vx: 0, vy: 0, has: false });
  useEffect(() => {
    if (!wind) return;
    const p = pointer.current;
    let last = 0;
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const x = event.clientX;
      const y = window.innerHeight - event.clientY;
      const now = event.timeStamp;
      if (p.has && now > last) {
        const dt = Math.max(8, now - last) / 1000;
        // Vitesse en px/s, lissée pour ne garder que l'élan du geste
        p.vx += ((x - p.x) / dt - p.vx) * 0.35;
        p.vy += ((y - p.y) / dt - p.vy) * 0.35;
      }
      p.x = x;
      p.y = y;
      p.has = true;
      last = now;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [wind]);

  useFrame((state, delta) => {
    const material = materialRef.current;
    if (!material) return;
    const u = material.uniforms;
    u.uTime.value = state.clock.elapsedTime;
    u.uViewPx.value.set(size.width, size.height);
    // Les flocons s'effacent quand la caméra plonge dans un patch de neige (parcours des
    // compétences) ; pendant la descente, ceux qui suivent la caméra prennent le relais
    const { tour, flight } = depthsScene;
    const dive = tour.active >= 0 ? Math.min(1, Math.max(0, (tour.dive - 0.15) / 0.45)) : 0;
    const flying = Math.min(1, flight.f / FLIGHT_IN);
    const shown = follow ? flying * (1 - flight.whiteout) : (1 - dive) * (1 - flying);
    u.uOpacity.value = depthsScene.light * depthsScene.visible * shown;
    if (follow) {
      const camera = state.camera;
      u.uCamera.value.copy(camera.position);
      // Traînées : déplacement à l'écran depuis l'image précédente, ramené à la pose.
      // Les matrices de la caméra ne sont recalculées qu'au rendu : ici, ce sont encore
      // celles de l'image précédente.
      u.uPrevViewProjection.value.multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse,
      );
      u.uStreak.value = streaks && delta > 0 ? EXPOSURE / Math.max(delta, 1 / 120) : 0;
    }
    updateFrameUniforms(u as typeof uniforms, state.gl);

    if (!wind) return;
    const p = pointer.current;
    // Le geste se calme : la vitesse retombe, les flocons reprennent leur chute
    const calm = Math.exp(-WIND_DECAY * delta);
    p.vx *= calm;
    p.vy *= calm;
    // La vue couvre toute la fenêtre : repère de la vue = repère de la fenêtre
    u.uMouse.value.set(p.x, p.y);
    const push = u.uWind.value.set(p.vx, p.vy).multiplyScalar(0.12);
    if (push.length() > WIND_MAX) push.setLength(WIND_MAX);
  });

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={snowVertexShader}
        fragmentShader={snowFragmentShader}
        transparent
        depthWrite={false}
      />
    </points>
  );
}
