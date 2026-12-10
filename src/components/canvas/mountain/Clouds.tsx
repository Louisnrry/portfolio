"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { MathUtils, Vector3, type Mesh, type ShaderMaterial } from "three";

import { depthsScene } from "@/lib/depths";
import { CLOUD_TOP } from "@/lib/flight";
import { colors, hexToRgb01 } from "@/lib/tokens";
import {
  cloudsFragmentShader,
  cloudsVertexShader,
  whiteoutFragmentShader,
  whiteoutVertexShader,
} from "@/shaders/clouds";

/** La mer de nuages apparaît au début de la montée (progression de la descente). */
const APPEAR_FROM = 0.02;
const APPEAR_TO = 0.2;

/**
 * Mer de nuages couleur papier dans les vallées, pendant la descente en parapente.
 * Plan horizontal à CLOUD_TOP : la montagne la perce, et elle cache le pied, déjà fondu
 * dans le noir. Doit vivre dans la <View> de la montagne, hors du groupe qui tourne.
 */
export function Clouds({ octaves }: { octaves: number }) {
  const meshRef = useRef<Mesh>(null);
  const materialRef = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uPaper: { value: hexToRgb01(colors.paper) },
      uCamera: { value: new Vector3() },
      uOctaves: { value: octaves },
    }),
    [octaves],
  );

  useFrame((state) => {
    const mesh = meshRef.current;
    const material = materialRef.current;
    if (!mesh || !material) return;
    const { flight } = depthsScene;
    const opacity =
      MathUtils.smoothstep(flight.f, APPEAR_FROM, APPEAR_TO) *
      depthsScene.light *
      depthsScene.visible;
    mesh.visible = opacity > 0;
    if (!mesh.visible) return;
    const u = material.uniforms as typeof uniforms;
    u.uTime.value = state.clock.elapsedTime;
    u.uOpacity.value = opacity;
    u.uCamera.value.copy(state.camera.position);
  });

  return (
    <mesh
      ref={meshRef}
      position={[0, CLOUD_TOP, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      renderOrder={2}
      visible={false}
    >
      <planeGeometry args={[100, 100]} />
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={cloudsVertexShader}
        fragmentShader={cloudsFragmentShader}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}

/**
 * Entrée dans les nuages, plein écran : des nappes passent devant l'objectif puis se
 * referment en page blanche ; sous le dessus de la mer de nuages, un voile laiteux
 * couvre tout (depthsScene.flight, calculé par MountainView).
 */
export function Whiteout() {
  const meshRef = useRef<Mesh>(null);
  const materialRef = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({
      uAmount: { value: 0 },
      uVeil: { value: 0 },
      uTime: { value: 0 },
      uAspect: { value: 1 },
      uPaper: { value: hexToRgb01(colors.paper) },
    }),
    [],
  );

  useFrame((state) => {
    const mesh = meshRef.current;
    const material = materialRef.current;
    if (!mesh || !material) return;
    const { flight, visible } = depthsScene;
    const amount = flight.wisps * visible;
    const veil = flight.veil * visible;
    mesh.visible = amount > 0 || veil > 0;
    if (!mesh.visible) return;
    const u = material.uniforms as typeof uniforms;
    u.uAmount.value = amount;
    u.uVeil.value = veil;
    u.uTime.value = state.clock.elapsedTime;
    u.uAspect.value = state.size.width / state.size.height;
  });

  return (
    <mesh ref={meshRef} frustumCulled={false} renderOrder={20} visible={false}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={whiteoutVertexShader}
        fragmentShader={whiteoutFragmentShader}
        transparent
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  );
}
