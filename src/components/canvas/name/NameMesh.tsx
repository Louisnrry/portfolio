"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import { CanvasTexture, LinearFilter, NoColorSpace, type Mesh, type ShaderMaterial } from "three";

import { heroZoom, nameReveal } from "@/lib/intro";
import { colors, hexToRgb01 } from "@/lib/tokens";
import { nameFragmentShader, nameVertexShader } from "@/shaders/name";

import { inkWaterUniforms, useInkWater } from "../useInkWater";

type Props = {
  /** Le <h1> dont on reprend le texte, la police et la position. */
  textRef: RefObject<HTMLElement | null>;
  /** La zone (un peu plus grande que le texte) où le nom est dessiné. */
  trackRef: RefObject<HTMLElement | null>;
};

const MAX_DPR = 2;

/**
 * Dessine le texte du <h1> dans un canvas 2D, à la même place que dans la page :
 * chaque ligne ([data-line]) est posée sur sa ligne de base réelle.
 * Les mesures sont ramenées à la taille hors zoom : au retour d'une autre page, on arrive
 * en bas du parcours, l'accueil déjà grossi des dizaines de fois par la plongée (Hero).
 */
function drawText(text: HTMLElement, track: HTMLElement) {
  const area = track.getBoundingClientRect();
  const style = getComputedStyle(text);
  // La largeur calculée en CSS ignore les transformations, pas getBoundingClientRect
  const zoom = area.width / parseFloat(getComputedStyle(track).width) || 1;
  const width = area.width / zoom;
  const height = area.height / zoom;
  const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.max(1, Math.round(height * dpr));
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
      const baseline = (box.top - area.top + box.height / 2) / zoom + (ascent - descent) / 2;
      ctx.fillText(content, (box.left - area.left) / zoom, baseline);
    }
  }
  return { canvas, aspect: width / height };
}

/**
 * Le nom écrit à l'encre ; au passage du curseur, les lettres se fendent comme de
 * l'encre dans l'eau puis se reforment (champ partagé, voir shaders/water.ts).
 * Doit vivre dans une <View>.
 */
export function NameMesh({ textRef, trackRef }: Props) {
  const materialRef = useRef<ShaderMaterial>(null);
  const meshRef = useRef<Mesh>(null);

  const uniforms = useMemo(
    () => ({
      uText: { value: null as CanvasTexture | null },
      uReveal: { value: 0 },
      uAspect: { value: 4 },
      uInkColor: { value: hexToRgb01(colors.ink) },
      ...inkWaterUniforms(),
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
      material.uniforms.uText.value = texture;
      material.uniforms.uAspect.value = aspect;
    };

    const observer = new ResizeObserver(redraw);
    observer.observe(track);
    document.fonts?.ready.then(redraw);

    return () => {
      observer.disconnect();
      texture?.dispose();
    };
  }, [textRef, trackRef]);

  useFrame(() => {
    const material = materialRef.current;
    if (material) material.uniforms.uReveal.value = nameReveal.value;
    // Pendant la plongée dans le « i », c'est le <h1> HTML qui prend le relais
    if (meshRef.current) meshRef.current.visible = !heroZoom.swapped;
  });
  useInkWater(materialRef);

  return (
    <mesh ref={meshRef} frustumCulled={false}>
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
