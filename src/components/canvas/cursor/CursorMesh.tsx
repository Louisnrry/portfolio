"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Vector2, type ShaderMaterial } from "three";

import { colors, hexToRgb01 } from "@/lib/tokens";
import { cursorFragmentShader, cursorVertexShader } from "@/shaders/cursor";

import { InkTrail } from "./InkTrail";

/** Rayon du rond (px CSS). */
const DOT_RADIUS = 7;
/** Rayon du tampon de la traînée (px CSS) : un peu plus petit que le rond. */
const TRAIL_RADIUS = 6;

/** Curseur d'encre plein écran. Doit vivre dans une <View> qui couvre la fenêtre. */
export function CursorMesh() {
  const materialRef = useRef<ShaderMaterial>(null);
  const trailRef = useRef<InkTrail | null>(null);
  const pointer = useRef({ x: 0, y: 0, prevX: 0, prevY: 0, visible: false, moved: false });
  const width = useThree((state) => state.size.width);
  const height = useThree((state) => state.size.height);

  const uniforms = useMemo(
    () => ({
      uTrail: { value: null as unknown },
      uRes: { value: new Vector2(1, 1) },
      uPointer: { value: new Vector2(-100, -100) },
      uDot: { value: DOT_RADIUS },
      uVisible: { value: 0 },
      uTime: { value: 0 },
      uInkColor: { value: hexToRgb01(colors.ink) },
      uPaperColor: { value: hexToRgb01(colors.paper) },
    }),
    [],
  );

  // Trace recréée à chaque changement de taille de fenêtre
  useEffect(() => {
    const trail = new InkTrail(width, height, TRAIL_RADIUS);
    trailRef.current = trail;
    materialRef.current?.uniforms.uRes.value.set(width, height);
    return () => {
      trail.dispose();
      trailRef.current = null;
    };
  }, [width, height]);

  // Position de la souris ; le curseur natif est masqué tant que celui-ci existe
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("ink-cursor");
    const p = pointer.current;
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      p.x = event.clientX;
      p.y = window.innerHeight - event.clientY; // origine en bas à gauche, comme en GLSL
      if (!p.visible) {
        p.prevX = p.x;
        p.prevY = p.y;
      }
      p.visible = true;
      p.moved = true;
    };
    const onLeave = () => {
      p.visible = false;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    html.addEventListener("pointerleave", onLeave);
    return () => {
      html.classList.remove("ink-cursor");
      window.removeEventListener("pointermove", onMove);
      html.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  useFrame((state, delta) => {
    const material = materialRef.current;
    const trail = trailRef.current;
    if (!material || !trail) return;
    const p = pointer.current;

    trail.step(state.gl, delta, { x: p.prevX, y: p.prevY }, p, p.visible && p.moved);
    p.prevX = p.x;
    p.prevY = p.y;
    p.moved = false;

    const u = material.uniforms;
    u.uTrail.value = trail.texture;
    u.uPointer.value.set(p.x, p.y);
    u.uVisible.value = p.visible ? 1 : 0;
    u.uTime.value = state.clock.elapsedTime;
  });

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={cursorVertexShader}
        fragmentShader={cursorFragmentShader}
        transparent
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  );
}
