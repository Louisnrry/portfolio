"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Vector3, type Mesh, type ShaderMaterial } from "three";

import { depthsScene } from "@/lib/depths";
import { colors, hexToRgb01 } from "@/lib/tokens";
import { mountainFragmentShader, mountainVertexShader } from "@/shaders/mountain";

import { frameUniforms, updateFrameUniforms } from "./frame";

/** sRGB → linéaire (le shader calcule en linéaire, comme Blender). */
function srgbToLinear(c: number) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/**
 * Lumières de la scène Blender, converties en Y vers le haut (direction vers la lumière) :
 * soleil d'intensité 2,6 à 35° au-dessus de l'horizon, appoint de 0,7 à l'opposé.
 */
const SUN = new Vector3(-0.7698, 0.5736, 0.2802).normalize();
const FILL = new Vector3(0.5868, 0.6428, -0.4924).normalize();

type Props = {
  /** GLB complet ou allégé selon le niveau d'effets. */
  src: string;
};

/** La montagne, avec le matériau Blender refait en shader. Doit vivre dans une <View>. */
export function MountainMesh({ src }: Props) {
  const { nodes } = useGLTF(src);
  const geometry = useMemo(() => {
    const mesh = Object.values(nodes).find((node): node is Mesh => (node as Mesh).isMesh);
    return mesh?.geometry;
  }, [nodes]);
  const materialRef = useRef<ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uInk: { value: hexToRgb01(colors.ink).map(srgbToLinear) },
      uSun: { value: SUN },
      uFill: { value: FILL },
      uLight: { value: 0 },
      ...frameUniforms(),
    }),
    [],
  );

  useFrame((state) => {
    const material = materialRef.current;
    if (!material) return;
    const u = material.uniforms as typeof uniforms;
    u.uLight.value = depthsScene.light * depthsScene.visible;
    updateFrameUniforms(u, state.gl);
  });

  if (!geometry) return null;
  return (
    <mesh geometry={geometry}>
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={mountainVertexShader}
        fragmentShader={mountainFragmentShader}
      />
    </mesh>
  );
}
