"use client";

import { Canvas } from "@react-three/fiber";

import type { EffectsLevel } from "@/lib/effectsLevel";
import { r3f } from "@/lib/r3fTunnel";

type Props = {
  level: Exclude<EffectsLevel, "static">;
};

/**
 * Le seul <canvas> WebGL du site, fixé sur tout l'écran.
 * Les scènes arrivent par le tunnel r3f et se placent dans la page avec
 * <View track={ref}> (drei) : chacune est dessinée à la position de sa <div> repère.
 */
export default function GlobalCanvas({ level }: Props) {
  return (
    <Canvas
      aria-hidden="true"
      // R3F pose position: relative en style inline : on le remplace ici.
      // Au-dessus du contenu (le curseur d'encre doit passer par-dessus), sans capter la souris.
      style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 20 }}
      dpr={level === "full" ? [1, 2] : [1, 1.5]}
      gl={{ alpha: true, antialias: false, powerPreference: "high-performance" }}
    >
      <r3f.Out />
    </Canvas>
  );
}
