"use client";

import { useTexture } from "@react-three/drei";
import { useMemo, useRef } from "react";
import {
  LinearFilter,
  NearestFilter,
  NoColorSpace,
  type ShaderMaterial,
  type Texture,
} from "three";

import flower from "@/data/flower.json";
import { gsap, useGSAP } from "@/lib/gsap";
import { INTRO_RESET, introEvents, notifyFlowerDrawn } from "@/lib/intro";
import { colors, durations, eases, hexToRgb01 } from "@/lib/tokens";
import { flowerFragmentShader, flowerVertexShader } from "@/shaders/flower";

import { inkWaterUniforms, useInkWater } from "../useInkWater";

/** Réglage des textures au chargement (données brutes, pas de mipmaps). */
function configureTextures(textures: Texture | Texture[]) {
  const [ink, growth] = textures as Texture[];
  for (const texture of [ink, growth]) {
    texture.colorSpace = NoColorSpace; // pas de conversion sRGB
    texture.generateMipmaps = false;
  }
  ink.minFilter = ink.magFilter = LinearFilter;
  // Carte de tracé : pas d'interpolation entre deux traits voisins
  growth.minFilter = growth.magFilter = NearestFilter;
}

type Props = {
  /** Retourne le dessin horizontalement (fleurs tournées vers la droite). */
  mirrored?: boolean;
};

/** Plan plein cadre qui dessine la fleur trait par trait. Doit vivre dans une <View>. */
export function FlowerMesh({ mirrored = false }: Props) {
  const [ink, growth] = useTexture(["/flower/ink.png", "/flower/growth.png"], configureTextures);
  const materialRef = useRef<ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uInk: { value: ink },
      uGrowth: { value: growth },
      uProgress: { value: 0 },
      uAspect: { value: flower.width / flower.height },
      uMirror: { value: mirrored ? 1 : 0 },
      uInkColor: { value: hexToRgb01(colors.ink) },
      ...inkWaterUniforms(),
    }),
    [ink, growth, mirrored],
  );
  // L'encre se fend au passage du curseur, comme dans l'eau
  useInkWater(materialRef);

  // Dessin joué une fois, à l'arrivée sur la page.
  // TODO(design) : le lier au scroll si le storyboard du hero le prévoit (docs/10-scroll.md).
  useGSAP(
    () => {
      // Le matériau garde sa propre copie des uniforms : on anime celle-là
      const material = materialRef.current;
      if (!material) return;
      const tween = gsap.fromTo(
        material.uniforms.uProgress,
        { value: 0 },
        {
          value: 1,
          duration: durations.draw,
          ease: eases.draw,
          delay: 0.3,
          // Les deux fleurs finies → elles s'écartent et le nom s'écrit (Hero)
          onComplete: notifyFlowerDrawn,
        },
      );

      if (process.env.NODE_ENV !== "development") return;
      // Dev : touche R pour rejouer toute l'intro
      const onKey = (event: KeyboardEvent) => {
        if (event.key.toLowerCase() !== "r" || event.metaKey || event.ctrlKey) return;
        introEvents.dispatchEvent(new Event(INTRO_RESET));
        tween.restart(true);
      };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    },
    { dependencies: [uniforms] },
  );

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={flowerVertexShader}
        fragmentShader={flowerFragmentShader}
        transparent
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  );
}
