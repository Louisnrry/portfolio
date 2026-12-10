"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  ClampToEdgeWrapping,
  HalfFloatType,
  LinearFilter,
  MathUtils,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  RedFormat,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  type InstancedMesh,
  type WebGLRenderer,
} from "three";

import { depthsScene } from "@/lib/depths";
import { CLOUD_TOP } from "@/lib/flight";
import { colors, hexToRgb01 } from "@/lib/tokens";
import {
  cloudsFragmentShader,
  cloudsHeightFragmentShader,
  cloudsHeightVertexShader,
  cloudsVertexShader,
  whiteoutFragmentShader,
  whiteoutVertexShader,
} from "@/shaders/clouds";

import { SUN } from "./MountainMesh";

/** La mer de nuages apparaît au début de la montée (progression de la descente). */
const APPEAR_FROM = 0.02;
const APPEAR_TO = 0.2;
/** Étendue de la mer de nuages au sol : [-HALF, HALF]² (monde). */
const HALF = 50;
/** Épaisseur de la couche (unités) : les dômes vont de CLOUD_TOP - THICKNESS à CLOUD_TOP. */
const THICKNESS = 0.9;
/** Direction du soleil au sol, vers lui : l'ombre des dômes tombe à l'opposé. */
const SUN_GROUND = new Vector2(SUN.x, SUN.z).normalize();

/** Relief des nuages, recalculé à chaque image dans une texture (il dérive). */
class CloudsHeight {
  readonly target: WebGLRenderTarget;
  private scene = new Scene();
  private camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private geometry = new PlaneGeometry(1, 1);
  private material: ShaderMaterial;

  constructor(size: number, octaves: number) {
    this.target = new WebGLRenderTarget(size, size, {
      type: HalfFloatType,
      format: RedFormat,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      wrapS: ClampToEdgeWrapping,
      wrapT: ClampToEdgeWrapping,
      depthBuffer: false,
    });
    this.material = new ShaderMaterial({
      vertexShader: cloudsHeightVertexShader,
      fragmentShader: cloudsHeightFragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uHalf: { value: HALF },
        uOctaves: { value: octaves },
      },
      depthTest: false,
      depthWrite: false,
    });
    const quad = new Mesh(this.geometry, this.material);
    quad.frustumCulled = false;
    this.scene.add(quad);
  }

  update(renderer: WebGLRenderer, time: number) {
    this.material.uniforms.uTime.value = time;
    const previous = renderer.getRenderTarget();
    renderer.setRenderTarget(this.target);
    renderer.render(this.scene, this.camera);
    renderer.setRenderTarget(previous);
  }

  dispose() {
    this.target.dispose();
    this.material.dispose();
    this.geometry.dispose();
  }
}

type Props = {
  /** Octaves du bruit des nuages. */
  octaves: number;
  /** Nombre de tranches de la couche (plus = relief plus doux). */
  layers: number;
  /** Côté de la texture de relief (px). */
  resolution: number;
  /** Ombre des dômes voisins (niveau Complet). */
  shadows: boolean;
};

/**
 * Mer de nuages couleur papier, en volume, dans les vallées, pendant la descente en
 * parapente. Une pile de plans horizontaux (un seul appel de dessin, instancié) sous
 * CLOUD_TOP lit le relief des nuages : la montagne la perce, et elle cache le pied, déjà
 * fondu dans le noir. Doit vivre dans la <View> de la montagne, hors du groupe qui tourne.
 */
export function Clouds({ octaves, layers, resolution, shadows }: Props) {
  const meshRef = useRef<InstancedMesh>(null);
  const materialRef = useRef<ShaderMaterial>(null);
  const height = useMemo(() => new CloudsHeight(resolution, octaves), [resolution, octaves]);
  useEffect(() => () => height.dispose(), [height]);

  const defines = useMemo(() => (shadows ? { SHADOWS: "" } : {}), [shadows]);
  const uniforms = useMemo(
    () => ({
      uHeight: { value: height.target.texture },
      uHalf: { value: HALF },
      uLayers: { value: layers },
      uThickness: { value: THICKNESS },
      uOpacity: { value: 0 },
      uPaper: { value: hexToRgb01(colors.paper) },
      uCamera: { value: new Vector3() },
      uSun: { value: SUN_GROUND },
    }),
    [height, layers],
  );

  useFrame((state) => {
    const mesh = meshRef.current;
    const material = materialRef.current;
    if (!mesh || !material) return;
    const { flight } = depthsScene;
    const opacity =
      MathUtils.smoothstep(flight.f, APPEAR_FROM, APPEAR_TO) *
      depthsScene.light *
      depthsScene.visible;
    mesh.visible = opacity > 0;
    if (!mesh.visible) return;
    height.update(state.gl, state.clock.elapsedTime);
    const u = material.uniforms as typeof uniforms;
    u.uOpacity.value = opacity;
    u.uCamera.value.copy(state.camera.position);
  });

  return (
    <instancedMesh
      key={layers}
      ref={meshRef}
      args={[undefined, undefined, layers]}
      position={[0, CLOUD_TOP, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      renderOrder={2}
      frustumCulled={false}
      visible={false}
    >
      <planeGeometry args={[2 * HALF, 2 * HALF]} />
      <shaderMaterial
        ref={materialRef}
        defines={defines}
        uniforms={uniforms}
        vertexShader={cloudsVertexShader}
        fragmentShader={cloudsFragmentShader}
        transparent
        depthWrite={false}
      />
    </instancedMesh>
  );
}

/**
 * Entrée dans les nuages, plein écran : le papier se referme sur l'écran, par le bas,
 * jusqu'à la page blanche (depthsScene.flight.whiteout, calculé par MountainView).
 */
export function Whiteout() {
  const meshRef = useRef<Mesh>(null);
  const materialRef = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({
      uAmount: { value: 0 },
      uTime: { value: 0 },
      uAspect: { value: 1 },
      uPaper: { value: hexToRgb01(colors.paper) },
    }),
    [],
  );

  useFrame((state) => {
    const mesh = meshRef.current;
    const material = materialRef.current;
    if (!mesh || !material) return;
    const amount = depthsScene.flight.whiteout * depthsScene.visible;
    mesh.visible = amount > 0;
    if (!mesh.visible) return;
    const u = material.uniforms as typeof uniforms;
    u.uAmount.value = amount;
    u.uTime.value = state.clock.elapsedTime;
    u.uAspect.value = state.size.width / state.size.height;
  });

  return (
    <mesh ref={meshRef} frustumCulled={false} renderOrder={20} visible={false}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={whiteoutVertexShader}
        fragmentShader={whiteoutFragmentShader}
        transparent
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  );
}
