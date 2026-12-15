"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { Vector4, type Mesh, type ShaderMaterial, type Texture } from "three";

import { depthsScene } from "@/lib/depths";
import { colors, hexToRgb01 } from "@/lib/tokens";
import { pageFragmentShader, pageVertexShader } from "@/shaders/page";

import { inkWaterUniforms, useInkWater } from "../useInkWater";
import { srgbToLinear } from "./MountainMesh";

/** Plongée à partir de laquelle la page plein écran prend le relais (la caméra est sur la pose). */
const TAKE_OVER = 0.995;

type Props = {
  pages: RefObject<(Texture | null)[]>;
};

/**
 * Page blanche plein écran, quand la caméra est sur un patch de neige.
 * Elle est identique, au pixel près, à la page projetée sur la montagne vue depuis la
 * pose du patch ; elle garantit seulement un papier parfait sur tout l'écran (même là où
 * la montagne laisserait voir le fond). C'est aussi elle qui se fend sous le curseur. Doit vivre dans la <View> de la montagne.
 */
export function SkillPage({ pages }: Props) {
  const meshRef = useRef<Mesh>(null);
  const materialRef = useRef<ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uPage: { value: null as Texture | null },
      uReveal: { value: 0 },
      uOpacity: { value: 0 },
      uPaper: { value: hexToRgb01(colors.paper).map(srgbToLinear) },
      uInk: { value: hexToRgb01(colors.ink).map(srgbToLinear) },
      uBold: { value: [new Vector4(), new Vector4()] },
      ...inkWaterUniforms(),
    }),
    [],
  );

  useFrame(() => {
    const mesh = meshRef.current;
    const material = materialRef.current;
    if (!mesh || !material) return;
    const { tour } = depthsScene;
    const page = tour.active >= 0 ? pages.current[tour.active] : null;
    const opacity = page ? Math.min(1, Math.max(0, (tour.dive - TAKE_OVER) / (1 - TAKE_OVER))) : 0;
    mesh.visible = opacity > 0;
    if (!page || opacity <= 0) return;
    material.uniforms.uPage.value = page;
    material.uniforms.uBold.value = page.userData.boldZones;
    material.uniforms.uReveal.value = tour.reveal[tour.active].value;
    material.uniforms.uOpacity.value = opacity;
  });
  useInkWater(materialRef);

  return (
    <mesh ref={meshRef} frustumCulled={false} renderOrder={10} visible={false}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={pageVertexShader}
        fragmentShader={pageFragmentShader}
        transparent
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  );
}
