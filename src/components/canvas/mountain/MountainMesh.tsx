"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import {
  DataTexture,
  Matrix4,
  PerspectiveCamera,
  Vector3,
  type Mesh,
  type ShaderMaterial,
  type Texture,
} from "three";

import { depthsScene } from "@/lib/depths";
import { PATCHES } from "@/lib/skillsTour";
import { colors, hexToRgb01 } from "@/lib/tokens";
import { mountainFragmentShader, mountainVertexShader } from "@/shaders/mountain";

import { frameUniforms, updateFrameUniforms } from "./frame";

/** sRGB → linéaire (le shader calcule en linéaire, comme Blender). */
export function srgbToLinear(c: number) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/**
 * Lumières de la scène Blender, converties en Y vers le haut (direction vers la lumière) :
 * soleil d'intensité 2,6 à 35° au-dessus de l'horizon, appoint de 0,7 à l'opposé.
 */
const SUN = new Vector3(-0.7698, 0.5736, 0.2802).normalize();
const FILL = new Vector3(0.5868, 0.6428, -0.4924).normalize();

/**
 * Fin de plongée : la neige, qui remplit alors tout l'écran (la roche en sort vers 85 %),
 * blanchit d'un bloc jusqu'au papier. Aucun masque : pas de forme ni de bord visible.
 */
const WHITEN_FROM = 0.82;
const WHITEN_TO = 0.98;

/** Blanchiment selon la plongée (0 = vue d'ensemble, 1 = page plein écran). */
function whitenAt(dive: number) {
  const t = Math.min(1, Math.max(0, (dive - WHITEN_FROM) / (WHITEN_TO - WHITEN_FROM)));
  return dive >= 1 ? 1 : t * t * (3 - 2 * t);
}

const towards = new Vector3();
/** Pose de caméra d'un patch, dans le repère de l'objet : sert de projecteur à sa page. */
const projector = new PerspectiveCamera();

/** Texture vide (page pas encore dessinée). */
const EMPTY = new DataTexture(new Uint8Array(4), 1, 1);
EMPTY.needsUpdate = true;

type Props = {
  /** GLB complet ou allégé selon le niveau d'effets. */
  src: string;
  /** Textures des pages de compétences (pageTextures.ts). */
  pages: RefObject<(Texture | null)[]>;
};

/** La montagne, avec le matériau Blender refait en shader. Doit vivre dans une <View>. */
export function MountainMesh({ src, pages }: Props) {
  const { nodes } = useGLTF(src);
  const geometry = useMemo(() => {
    const mesh = Object.values(nodes).find((node): node is Mesh => (node as Mesh).isMesh);
    return mesh?.geometry;
  }, [nodes]);
  const materialRef = useRef<ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uInk: { value: hexToRgb01(colors.ink).map(srgbToLinear) },
      uPaper: { value: hexToRgb01(colors.paper).map(srgbToLinear) },
      uSun: { value: SUN },
      uFill: { value: FILL },
      uLight: { value: 0 },
      uWhiten: { value: 0 },
      uPageMatrix: { value: PATCHES.map(() => new Matrix4()) },
      uPageEye: { value: PATCHES.map(() => new Vector3()) },
      uPageDistance: { value: PATCHES.map((patch) => patch.distance) },
      uPageReveal: { value: PATCHES.map(() => 0) },
      ...Object.fromEntries(PATCHES.map((_, i) => [`uPage${i}`, { value: EMPTY as Texture }])),
      ...frameUniforms(),
    }),
    [],
  );

  useFrame((state) => {
    const material = materialRef.current;
    if (!material) return;
    const u = material.uniforms as typeof uniforms;
    u.uLight.value = depthsScene.light * depthsScene.visible;
    updateFrameUniforms(u, state.gl);

    // Projecteurs : même champ (hors élargissement de la descente) et même format que la
    // caméra, posés sur chaque patch
    const camera = state.camera as PerspectiveCamera;
    projector.fov = depthsScene.fov;
    projector.aspect = camera.aspect;
    projector.near = camera.near;
    projector.far = camera.far;
    projector.updateProjectionMatrix();
    const { tour } = depthsScene;
    u.uWhiten.value = tour.active >= 0 ? whitenAt(tour.dive) : 0;
    PATCHES.forEach((patch, i) => {
      const eye = u.uPageEye.value[i].set(...patch.point);
      eye.addScaledVector(towards.set(...patch.dir), patch.distance);
      projector.position.copy(eye);
      projector.lookAt(...patch.point);
      projector.updateMatrixWorld();
      u.uPageMatrix.value[i].multiplyMatrices(
        projector.projectionMatrix,
        projector.matrixWorldInverse,
      );
      u.uPageReveal.value[i] = tour.reveal[i].value;
      (u as Record<string, { value: unknown }>)[`uPage${i}`].value = pages.current[i] ?? EMPTY;
    });
  });

  if (!geometry) return null;
  return (
    <mesh geometry={geometry}>
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={mountainVertexShader}
        fragmentShader={mountainFragmentShader}
      />
    </mesh>
  );
}
