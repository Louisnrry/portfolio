"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { MathUtils, Vector2, Vector3, type Mesh, type ShaderMaterial } from "three";

import { depthsScene } from "@/lib/depths";
import { CLOUD_TOP, WELCOME, welcomeFrame } from "@/lib/flight";
import { colors, hexToRgb01 } from "@/lib/tokens";
import {
  cloudsFragmentShader,
  cloudsVertexShader,
  whiteoutFragmentShader,
  whiteoutVertexShader,
} from "@/shaders/clouds";

import { welcomeValue } from "./Welcome";

const UP = new Vector3(0, 1, 0);
const end = new Vector3();

/** Extrémité de la ligne des lettres (side = ±1), au sol, dans le monde. */
function lettersEnd(side: number, scale: number, angle: number) {
  const { origin, right } = welcomeFrame(scale);
  const k = (side * WELCOME.width * WELCOME.em * scale) / 2;
  return end.set(origin[0] + right[0] * k, 0, origin[2] + right[2] * k).applyAxisAngle(UP, angle);
}

/** La mer de nuages apparaît au début de la montée (progression de la descente). */
const APPEAR_FROM = 0.02;
const APPEAR_TO = 0.2;

/**
 * Mer de nuages couleur papier dans les vallées, pendant la descente en parapente.
 * Plan horizontal à CLOUD_TOP : la montagne et les lettres de « Welcome to my world » la
 * percent, et elle cache leur pied, déjà fondu dans le noir. Doit vivre dans la <View> de la montagne, hors du groupe qui tourne.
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
      uLettersA: { value: new Vector2() },
      uLettersB: { value: new Vector2() },
      uLettersShown: { value: 0 },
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
    lettersEnd(-1, flight.scale, flight.angle);
    u.uLettersA.value.set(end.x, end.z);
    lettersEnd(1, flight.scale, flight.angle);
    u.uLettersB.value.set(end.x, end.z);
    u.uLettersShown.value = welcomeValue();
  });

  return (
    <mesh
      ref={meshRef}
      position={[0, CLOUD_TOP, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      renderOrder={2}
      visible={false}
    >
      <planeGeometry args={[180, 180]} />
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
 * Page blanche de la fin, plein écran : quand on est entré dans la neige de la lettre
 * (depthsScene.flight.whiteout, calculé par MountainView), qui remplit déjà l'écran.
 */
export function Whiteout() {
  const meshRef = useRef<Mesh>(null);
  const materialRef = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({
      uAmount: { value: 0 },
      uPaper: { value: hexToRgb01(colors.paper) },
    }),
    [],
  );

  useFrame(() => {
    const mesh = meshRef.current;
    const material = materialRef.current;
    if (!mesh || !material) return;
    const amount = MathUtils.smoothstep(depthsScene.flight.whiteout, 0.9, 1) * depthsScene.visible;
    mesh.visible = amount > 0;
    if (!mesh.visible) return;
    (material.uniforms as typeof uniforms).uAmount.value = amount;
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
