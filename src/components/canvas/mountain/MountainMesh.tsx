"use client";

import { useGLTF, useTexture } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import {
  ClampToEdgeWrapping,
  DataTexture,
  Matrix4,
  NoColorSpace,
  PerspectiveCamera,
  RepeatWrapping,
  Vector2,
  Vector3,
  type Mesh,
  type ShaderMaterial,
  type Texture,
} from "three";

import { depthsScene } from "@/lib/depths";
import { ASCENT_LEAVE } from "@/lib/flight";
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
export const SUN = new Vector3(-0.7698, 0.5736, 0.2802).normalize();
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

/** Les cartes couvrent [-12, 12]² au sol (repère de l'objet), voir scripts/mountain/hd.py. */
const MAP_HALF = 12;
/** Répétition des matières (répétitions par unité), comme dans le .blend. */
const ROCK_SCALE = 1.1;
const SNOW_SCALE = 2.0;

/** Fichiers de la montagne selon le niveau d'effets (public/mountain/). */
function mountainFiles(full: boolean) {
  const lite = full ? "" : "-lite";
  return {
    glb: `/mountain/mountain${lite}.glb`,
    textures: [
      `/mountain/data${lite}.webp`,
      `/mountain/normal${lite}.webp`,
      `/mountain/rock-detail${lite}.webp`,
      `/mountain/snow-detail${lite}.webp`,
    ],
  };
}

type Props = {
  /** Niveau Complet (sinon Allégé : maillage, cartes et matières plus légers). */
  full: boolean;
  /** Textures des pages de compétences (pageTextures.ts). */
  pages: RefObject<(Texture | null)[]>;
};

/** Fondu de la base dans le noir du fond (hauteurs, coordonnées de l'objet). */
const BASE_FADE = [0.4, 3.4] as const;
/** Remontée : plus de mer de nuages sur le pied, on éclaire la vallée plus bas. */
const BASE_FADE_ASCENT = [0.3, 2.4] as const;

/** La montagne, avec le matériau Blender refait en shader. Doit vivre dans une <View>. */
export function MountainMesh({ full, pages }: Props) {
  const files = mountainFiles(full);
  const { nodes } = useGLTF(files.glb);
  const geometry = useMemo(() => {
    const mesh = Object.values(nodes).find((node): node is Mesh => (node as Mesh).isMesh);
    return mesh?.geometry;
  }, [nodes]);
  const anisotropy = useThree((state) => state.gl.capabilities.getMaxAnisotropy());
  const [dataMap, normalMap, rock, snow] = useTexture(files.textures, (loaded) => {
    const textures = loaded as Texture[];
    for (const texture of textures) {
      texture.colorSpace = NoColorSpace; // données, pas de conversion sRGB
      // Vues rasantes (descente en parapente) : filtrage anisotrope
      texture.anisotropy = Math.min(full ? 8 : 4, anisotropy);
    }
    // Cartes : une seule fois sur toute la montagne ; matières : répétées
    for (const texture of textures.slice(0, 2)) texture.wrapS = texture.wrapT = ClampToEdgeWrapping;
    for (const texture of textures.slice(2)) texture.wrapS = texture.wrapT = RepeatWrapping;
  });
  const materialRef = useRef<ShaderMaterial>(null);

  const defines = useMemo(
    () => ({
      ROCK_SCALE: ROCK_SCALE.toFixed(3),
      SNOW_SCALE: SNOW_SCALE.toFixed(3),
      // Allégé : une seule échelle de roche
      DETAIL_SCALES: full ? 2 : 1,
    }),
    [full],
  );

  const uniforms = useMemo(
    () => ({
      uData: { value: dataMap },
      uNormalMap: { value: normalMap },
      uRock: { value: rock },
      uSnow: { value: snow },
      uMapHalf: { value: MAP_HALF },
      uInk: { value: hexToRgb01(colors.ink).map(srgbToLinear) },
      uPaper: { value: hexToRgb01(colors.paper).map(srgbToLinear) },
      uSun: { value: SUN },
      uFill: { value: FILL },
      uLight: { value: 0 },
      uBase: { value: new Vector2(...BASE_FADE) },
      uWhiten: { value: 0 },
      uPageMatrix: { value: PATCHES.map(() => new Matrix4()) },
      uPageEye: { value: PATCHES.map(() => new Vector3()) },
      uPageDistance: { value: PATCHES.map((patch) => patch.distance) },
      uPageReveal: { value: PATCHES.map(() => 0) },
      ...Object.fromEntries(PATCHES.map((_, i) => [`uPage${i}`, { value: EMPTY as Texture }])),
      ...frameUniforms(),
    }),
    [dataMap, normalMap, rock, snow],
  );

  useFrame((state) => {
    const material = materialRef.current;
    if (!material) return;
    const u = material.uniforms as typeof uniforms;
    u.uLight.value = depthsScene.light * depthsScene.visible;
    u.uBase.value.fromArray(depthsScene.ascent.a >= ASCENT_LEAVE ? BASE_FADE_ASCENT : BASE_FADE);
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
        defines={defines}
        uniforms={uniforms}
        vertexShader={mountainVertexShader}
        fragmentShader={mountainFragmentShader}
      />
    </mesh>
  );
}
