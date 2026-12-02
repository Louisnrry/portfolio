"use client";

import { View } from "@react-three/drei";
import { useRef, type RefObject } from "react";

import { r3f } from "@/lib/r3fTunnel";

import { CursorMesh } from "./CursorMesh";

/** Ordre de dessin : le curseur passe après (donc au-dessus de) toutes les autres scènes. */
const CURSOR_LAYER = 10;

/**
 * Curseur d'encre (niveau Complet, souris) : une <View> qui couvre toute la fenêtre.
 * Chargé à la demande par CanvasRoot.
 */
export default function CursorView() {
  const ref = useRef<HTMLDivElement>(null);

  return (
    <>
      <div ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0" />
      <r3f.In>
        <View track={ref as RefObject<HTMLElement>} index={CURSOR_LAYER}>
          <CursorMesh />
        </View>
      </r3f.In>
    </>
  );
}
