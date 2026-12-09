"use client";

import { PerspectiveCamera, View } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { Suspense, useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import { MathUtils, Vector3, type Group, type PerspectiveCamera as Camera } from "three";

import { depthsScene } from "@/lib/depths";
import { r3f } from "@/lib/r3fTunnel";

import { MountainMesh } from "./MountainMesh";
import { Snow } from "./Snow";

/** Caméra de la scène Blender (Y vers le haut), visée resserrée pour un cadrage à fond perdu. */
const CAMERA_POSITION = new Vector3(8, 7, 36);
const CAMERA_TARGET = new Vector3(0, 4.6, 0);
/** Champ horizontal sur écran large (Blender : 39,6°) : plus serré, la montagne déborde. */
const H_FOV = 30;
/** Champ vertical maximal (écrans étroits) : la montagne déborde sur les côtés. */
const V_FOV_MAX = 27;
/** Champ vertical minimal (écrans très larges) : le sommet reste dans l'image. */
const V_FOV_MIN = 19;

/** Caméra fixe : le champ s'adapte au format de l'écran, la montagne ne bouge jamais. */
function MountainCamera() {
  const ref = useRef<Camera>(null);
  const aspect = useThree((state) => state.size.width / state.size.height);

  useLayoutEffect(() => {
    const camera = ref.current;
    if (!camera) return;
    const fromH =
      2 * MathUtils.radToDeg(Math.atan(Math.tan(MathUtils.degToRad(H_FOV / 2)) / aspect));
    camera.fov = MathUtils.clamp(fromH, V_FOV_MIN, V_FOV_MAX);
    camera.position.copy(CAMERA_POSITION);
    camera.lookAt(CAMERA_TARGET);
    camera.updateProjectionMatrix();
  }, [aspect]);

  return <PerspectiveCamera ref={ref} makeDefault near={0.5} far={100} />;
}

/** Rien n'est dessiné tant que la scène n'est pas à l'écran (voir Depths). */
function Visibility({ children }: { children: ReactNode }) {
  const ref = useRef<Group>(null);
  useFrame(() => {
    if (ref.current) ref.current.visible = depthsScene.shown;
  });
  return (
    <group ref={ref} visible={false}>
      {children}
    </group>
  );
}

type Props = {
  level: "full" | "lite";
  className?: string;
};

/**
 * La montagne dans le noir, avec ses flocons. La <div> repère est fixe sur tout l'écran :
 * la montagne reste immobile pendant qu'on scrolle dans la section.
 * Chargée à la demande (next/dynamic, ssr: false) par Depths.
 */
export default function MountainView({ level, className }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const full = level === "full";

  return (
    <>
      <div ref={ref} aria-hidden="true" className={className} />
      <r3f.In>
        <View track={ref as RefObject<HTMLElement>}>
          <MountainCamera />
          <Visibility>
            <Suspense fallback={null}>
              <MountainMesh src={full ? "/mountain/mountain.glb" : "/mountain/mountain-lite.glb"} />
            </Suspense>
            <Snow count={full ? 70 : 35} wind={full} />
          </Visibility>
        </View>
      </r3f.In>
    </>
  );
}
