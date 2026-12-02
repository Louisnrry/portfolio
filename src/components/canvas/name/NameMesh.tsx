"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import { CanvasTexture, LinearFilter, NoColorSpace, Vector2, type ShaderMaterial } from "three";

import { nameReveal } from "@/lib/intro";
import { colors, hexToRgb01 } from "@/lib/tokens";
import { nameFragmentShader, nameVertexShader } from "@/shaders/name";

import { InkFluid } from "./InkFluid";

type Props = {
  /** Le <h1> dont on reprend le texte, la police et la position. */
  textRef: RefObject<HTMLElement | null>;
  /** La zone (un peu plus grande que le texte) où le nom est dessiné. */
  trackRef: RefObject<HTMLElement | null>;
  /** Déformation au survol (niveau Complet, souris). */
  interactive: boolean;
};

const MAX_DPR = 2;

/**
 * Dessine le texte du <h1> dans un canvas 2D, à la même place que dans la page :
 * chaque ligne ([data-line]) est posée sur sa ligne de base réelle.
 */
function drawText(text: HTMLElement, track: HTMLElement) {
  const area = track.getBoundingClientRect();
  const style = getComputedStyle(text);
  const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(area.width * dpr));
  canvas.height = Math.max(1, Math.round(area.height * dpr));
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.scale(dpr, dpr);
    ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    // Même espacement des lettres que le <h1> (sinon le texte dessiné serait plus large)
    if ("letterSpacing" in ctx) ctx.letterSpacing = style.letterSpacing;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#fff";

    const lines = text.querySelectorAll<HTMLElement>("[data-line]");
    for (const line of lines.length ? Array.from(lines) : [text]) {
      const content = (line.textContent ?? "").trim();
      const box = line.getBoundingClientRect();
      // En CSS, la zone de texte (ascendante + descendante) est centrée dans la ligne
      const metrics = ctx.measureText(content);
      const ascent = metrics.fontBoundingBoxAscent;
      const descent = metrics.fontBoundingBoxDescent;
      const baseline = box.top - area.top + box.height / 2 + (ascent - descent) / 2;
      ctx.fillText(content, box.left - area.left, baseline);
    }
  }
  return { canvas, aspect: area.width / area.height };
}

/** Le nom écrit à l'encre, déformé comme un fluide au survol. Doit vivre dans une <View>. */
export function NameMesh({ textRef, trackRef, interactive }: Props) {
  const materialRef = useRef<ShaderMaterial>(null);
  const fluidRef = useRef<InkFluid | null>(null);
  const pointer = useRef({ x: -1, y: -1, inside: false, prevX: 0, prevY: 0, ready: false });

  const uniforms = useMemo(
    () => ({
      uText: { value: null as CanvasTexture | null },
      uFluid: { value: null as unknown },
      uFluidOn: { value: 0 },
      uReveal: { value: 0 },
      uAspect: { value: 4 },
      uTexel: { value: new Vector2(1 / 1024, 1 / 256) },
      uInkColor: { value: hexToRgb01(colors.ink) },
    }),
    [],
  );

  // Texture du texte : redessinée quand la police est prête et à chaque redimensionnement
  useEffect(() => {
    const text = textRef.current;
    const track = trackRef.current;
    if (!text || !track) return;
    let texture: CanvasTexture | null = null;

    const redraw = () => {
      const material = materialRef.current;
      if (!material) return;
      const { canvas, aspect } = drawText(text, track);
      texture?.dispose();
      texture = new CanvasTexture(canvas);
      texture.colorSpace = NoColorSpace;
      texture.minFilter = texture.magFilter = LinearFilter;
      texture.generateMipmaps = false;
      const u = material.uniforms;
      u.uText.value = texture;
      u.uAspect.value = aspect;
      u.uTexel.value.set(1 / canvas.width, 1 / canvas.height);

      if (interactive) {
        fluidRef.current?.dispose();
        fluidRef.current = new InkFluid(aspect);
        u.uFluidOn.value = 1;
      }
    };

    const observer = new ResizeObserver(redraw);
    observer.observe(track);
    document.fonts?.ready.then(redraw);

    return () => {
      observer.disconnect();
      texture?.dispose();
      fluidRef.current?.dispose();
      fluidRef.current = null;
    };
  }, [textRef, trackRef, interactive]);

  // Position du curseur (la souris seulement : rien au toucher)
  useEffect(() => {
    if (!interactive) return;
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const track = trackRef.current;
      if (!track) return;
      const r = track.getBoundingClientRect();
      const p = pointer.current;
      p.x = (event.clientX - r.left) / r.width;
      p.y = 1 - (event.clientY - r.top) / r.height;
      p.inside = p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1;
    };
    const onLeave = () => {
      pointer.current.inside = false;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [interactive, trackRef]);

  useFrame((state, delta) => {
    const material = materialRef.current;
    if (!material) return;
    material.uniforms.uReveal.value = nameReveal.value;

    const fluid = fluidRef.current;
    if (!fluid) return;
    const p = pointer.current;
    const dt = Math.max(delta, 1e-3);
    const velocity = p.ready
      ? { x: (p.x - p.prevX) / dt, y: (p.y - p.prevY) / dt }
      : { x: 0, y: 0 };
    p.prevX = p.x;
    p.prevY = p.y;
    p.ready = p.inside;
    // Le nom ne réagit qu'une fois écrit
    const active = p.inside && nameReveal.value > 0.6;
    fluid.step(state.gl, delta, p, velocity, active);
    material.uniforms.uFluid.value = fluid.texture;
  });

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={nameVertexShader}
        fragmentShader={nameFragmentShader}
        transparent
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  );
}
