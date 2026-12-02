"use client";

import { View } from "@react-three/drei";
import { useRef, type RefObject } from "react";

import { r3f } from "@/lib/r3fTunnel";

import { NameMesh } from "./NameMesh";

type Props = {
  /** Le <h1> du nom (texte, police et position). */
  textRef: RefObject<HTMLElement | null>;
  /** Déformation au survol (niveau Complet). */
  interactive: boolean;
  /** Placement de la zone de dessin, un peu plus grande que le texte (place pour l'encre qui bave). */
  className?: string;
};

/** Zone où le nom est dessiné à l'encre par le canvas global. Chargée à la demande par Hero. */
export default function NameView({ textRef, interactive, className }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  return (
    <>
      <div ref={ref} aria-hidden="true" className={className} />
      <r3f.In>
        <View track={ref as RefObject<HTMLElement>}>
          <NameMesh textRef={textRef} trackRef={ref} interactive={interactive} />
        </View>
      </r3f.In>
    </>
  );
}
