"use client";

import { View } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, type RefObject } from "react";
import type { Group } from "three";

import { r3f } from "@/lib/r3fTunnel";

import { InkTexts } from "./InkTexts";

/** Ordre de dessin : au-dessus des scènes, sous le curseur d'encre. */
const TEXT_LAYER = 5;

function InkTextScene() {
  const groupRef = useRef<Group>(null);
  const textsRef = useRef<InkTexts | null>(null);

  useEffect(() => {
    const parent = groupRef.current;
    const texts = new InkTexts();
    textsRef.current = texts;
    parent?.add(texts.group);
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      texts.move(event.clientX, event.clientY, performance.now() / 1000);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      parent?.remove(texts.group);
      texts.dispose();
      textsRef.current = null;
    };
  }, []);

  useFrame((state) => {
    textsRef.current?.update(performance.now() / 1000, state.gl.domElement);
  });

  return <group ref={groupRef} />;
}

/**
 * Textes HTML des zones [data-ink-water], fendus par le curseur comme le nom
 * (niveau Complet, souris). Chargé à la demande par CanvasRoot.
 */
export default function InkTextView() {
  const ref = useRef<HTMLDivElement>(null);

  return (
    <>
      <div ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0" />
      <r3f.In>
        <View track={ref as RefObject<HTMLElement>} index={TEXT_LAYER}>
          <InkTextScene />
        </View>
      </r3f.In>
    </>
  );
}
