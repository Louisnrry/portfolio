"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  CanvasTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  Vector3,
  type Mesh,
  type ShaderMaterial,
  type Texture,
} from "three";

import { welcome } from "@/data/welcome";
import { depthsScene } from "@/lib/depths";
import { colors, hexToRgb01 } from "@/lib/tokens";
import { welcomeFragmentShader, welcomeVertexShader } from "@/shaders/welcome";

import { welcomePlacement } from "./flightCamera";

/** Taille de la police dans la texture (px) : net de près comme de loin (mipmaps). */
const FONT_SIZE = 180;
/** Même police que le nom et les titres des compétences (SF Pro Heavy ou police système). */
const FONT_FALLBACK =
  '-apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, "Segoe UI", Roboto, sans-serif';

/**
 * Dessine la phrase dans un canvas 2D : alpha = encre, rouge = moment du passage du
 * pinceau (0 → 1, de gauche à droite, proportionnel à la largeur parcourue).
 */
function drawWelcome() {
  const family =
    getComputedStyle(document.documentElement).getPropertyValue("--font-sf").trim() ||
    FONT_FALLBACK;
  const font = `800 ${FONT_SIZE}px ${family}`;
  const measure = document.createElement("canvas").getContext("2d");
  if (!measure) return null;
  measure.font = font;
  if ("letterSpacing" in measure) measure.letterSpacing = `${-0.05 * FONT_SIZE}px`;
  const metrics = measure.measureText(welcome);
  const pad = FONT_SIZE * 0.25;
  const ascent = metrics.actualBoundingBoxAscent;
  const descent = metrics.actualBoundingBoxDescent;

  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(metrics.width + pad * 2);
  canvas.height = Math.ceil(ascent + descent + pad * 2);
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.font = font;
  if ("letterSpacing" in ctx) ctx.letterSpacing = `${-0.05 * FONT_SIZE}px`;
  ctx.textBaseline = "alphabetic";
  const gradient = ctx.createLinearGradient(pad, 0, pad + metrics.width, 0);
  gradient.addColorStop(0, "rgb(0, 0, 0)");
  gradient.addColorStop(1, "rgb(255, 0, 0)");
  ctx.fillStyle = gradient;
  ctx.fillText(welcome, pad, pad + ascent);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = NoColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 8;
  return { texture, aspect: canvas.width / canvas.height };
}

const placement = { position: new Vector3(), facing: new Vector3(), width: 1 };

/**
 * « Welcome to my world », écrit au loin dans le ciel quand on arrive au sommet (le
 * scroll est bloqué pendant l'écriture, voir Depths). Une fois écrit, il reste en place
 * pendant la descente. Doit vivre dans la <View> de la montagne, hors du groupe qui tourne.
 */
export function Welcome() {
  const meshRef = useRef<Mesh>(null);
  const materialRef = useRef<ShaderMaterial>(null);
  const text = useRef<{ texture: Texture; aspect: number } | null>(null);
  const uniforms = useMemo(
    () => ({
      uText: { value: null as Texture | null },
      uReveal: { value: 0 },
      uOpacity: { value: 0 },
      uColor: { value: hexToRgb01(colors.paper) },
    }),
    [],
  );

  // Dessiné une fois la police prête
  useEffect(() => {
    let cancelled = false;
    const draw = () => {
      if (cancelled) return;
      text.current?.texture.dispose();
      text.current = drawWelcome();
    };
    draw();
    document.fonts?.ready.then(draw);
    return () => {
      cancelled = true;
      text.current?.texture.dispose();
      text.current = null;
    };
  }, []);

  useFrame((state) => {
    const mesh = meshRef.current;
    const material = materialRef.current;
    if (!mesh || !material) return;
    const { flight, light, visible } = depthsScene;
    const reveal = flight.welcome.value;
    const opacity = light * visible * (flight.f > 0 ? 1 : 0);
    mesh.visible = !!text.current && reveal > 0 && opacity > 0;
    if (!mesh.visible || !text.current) return;

    welcomePlacement(flight.angle, state.size.width / state.size.height, placement);
    mesh.position.copy(placement.position);
    mesh.lookAt(placement.facing);
    mesh.scale.set(placement.width, placement.width / text.current.aspect, 1);

    const u = material.uniforms as typeof uniforms;
    u.uText.value = text.current.texture;
    u.uReveal.value = reveal;
    u.uOpacity.value = opacity;
  });

  return (
    <mesh ref={meshRef} renderOrder={3} visible={false}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={welcomeVertexShader}
        fragmentShader={welcomeFragmentShader}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}
