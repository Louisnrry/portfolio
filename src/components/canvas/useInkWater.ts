"use client";

import { useFrame } from "@react-three/fiber";
import type { RefObject } from "react";
import { Vector2, type ShaderMaterial } from "three";

import { inkWater } from "@/lib/inkWater";

/** Uniforms à ajouter au matériau d'un shader d'encre qui utilise `waterSampling`. */
export function inkWaterUniforms() {
  return {
    uWater: { value: null as unknown },
    uWaterOn: { value: 0 },
    uScreen: { value: new Vector2(1, 1) },
    uViewPx: { value: new Vector2(1, 1) },
  };
}

/**
 * Branche un matériau d'encre sur le champ « encre dans l'eau » à chaque image :
 * texture du champ, taille du canvas (px physiques) et de la vue (px CSS).
 * Doit être appelé dans une scène placée dans une <View>.
 */
export function useInkWater(materialRef: RefObject<ShaderMaterial | null>) {
  useFrame((state) => {
    const material = materialRef.current;
    if (!material) return;
    const u = material.uniforms;
    u.uWater.value = inkWater.texture;
    u.uWaterOn.value = inkWater.texture ? 1 : 0;
    u.uScreen.value.set(state.gl.domElement.width, state.gl.domElement.height);
    // Dans une <View>, la taille de l'état est celle de la vue
    u.uViewPx.value.set(state.size.width, state.size.height);
  });
}
