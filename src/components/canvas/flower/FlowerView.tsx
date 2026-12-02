"use client";

import { View } from "@react-three/drei";
import { Suspense, useRef, type RefObject } from "react";

import { r3f } from "@/lib/r3fTunnel";

import { FlowerMesh } from "./FlowerMesh";

type Props = {
  mirrored?: boolean;
  className?: string;
};

/**
 * Zone de la page où la fleur est dessinée par le canvas global :
 * la <div> sert de repère, la scène passe dans le canvas via le tunnel r3f.
 * Chargée à la demande (next/dynamic, ssr: false) par HeroFlower.
 */
export default function FlowerView({ mirrored, className }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  return (
    <>
      <div ref={ref} className={className} />
      <r3f.In>
        <View track={ref as RefObject<HTMLElement>}>
          <Suspense fallback={null}>
            <FlowerMesh mirrored={mirrored} />
          </Suspense>
        </View>
      </r3f.In>
    </>
  );
}
