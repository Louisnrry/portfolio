"use client";

import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { LinearFilter, NoColorSpace, Vector2, Vector4, type ShaderMaterial } from "three";

import flower from "@/data/flower.json";
import { gsap, useGSAP } from "@/lib/gsap";
import { colors, durations, eases, hexToRgb01 } from "@/lib/tokens";
import { FLOWER_COUNT, flowerFragmentShader, flowerVertexShader } from "@/shaders/flower";

type Props = {
  lite: boolean;
};

/** Plan plein cadre qui dessine la floraison. Doit vivre dans une <View>. */
export function FlowerMesh({ lite }: Props) {
  const [ink, growth] = useTexture(["/flower/ink.png", "/flower/growth.png"]);
  const materialRef = useRef<ShaderMaterial>(null);

  useEffect(() => {
    for (const texture of [ink, growth]) {
      texture.colorSpace = NoColorSpace; // données brutes, pas de conversion sRGB
      texture.minFilter = LinearFilter;
      texture.magFilter = LinearFilter;
      texture.generateMipmaps = false;
      texture.needsUpdate = true;
    }
  }, [ink, growth]);

  const uniforms = useMemo(() => {
    const flowers = flower.flowers.slice(0, FLOWER_COUNT);
    return {
      uInk: { value: ink },
      uGrowth: { value: growth },
      uProgress: { value: 0 },
      uTime: { value: 0 },
      uAspect: { value: flower.width / flower.height },
      uTexel: { value: new Vector2(1 / flower.width, 1 / flower.height) },
      uInkColor: { value: hexToRgb01(colors.ink) },
      uFlowers: {
        value: flowers.map((f) => new Vector4(f.center[0], f.center[1], f.radius, f.start)),
      },
      uFlowerDuration: { value: flowers[0]?.duration ?? 0.5 },
      uOctaves: { value: lite ? 2 : 4 },
    };
  }, [ink, growth, lite]);

  // Floraison jouée une fois, à l'arrivée sur la page.
  // TODO(design) : la lier au scroll si le storyboard du hero le prévoit (docs/10-scroll.md).
  useGSAP(
    () => {
      // Le matériau garde sa propre copie des uniforms : on anime celle-là
      const material = materialRef.current;
      if (!material) return;
      const progress = material.uniforms.uProgress;
      const tween = gsap.fromTo(
        progress,
        { value: 0 },
        { value: 1, duration: durations.bloom, ease: eases.bloom, delay: 0.3 },
      );

      if (process.env.NODE_ENV !== "development") return;
      // Dev : touche R pour rejouer la floraison
      const onKey = (event: KeyboardEvent) => {
        if (event.key.toLowerCase() === "r" && !event.metaKey && !event.ctrlKey) tween.restart();
      };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    },
    { dependencies: [uniforms] },
  );

  useFrame((state) => {
    if (materialRef.current) materialRef.current.uniforms.uTime.value = state.clock.elapsedTime;
  });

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
