"use client";

import { PerspectiveCamera, View } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { Suspense, useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import { MathUtils, Vector3, type Group, type PerspectiveCamera as Camera } from "three";

import { depthsScene } from "@/lib/depths";
import { heroZoom } from "@/lib/intro";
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

/** Caméra fixe : le champ s'adapte au format de l'écran. */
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

/** La montagne apparaît pendant la plongée, quand le point du « i » est déjà un peu gros. */
const APPEAR_FROM = 0.4;
const APPEAR_TO = 0.5;
/** Écran entièrement noir (voir Hero) : on est entré dans la scène. */
const ENTERED = 0.95;
/** Éclairage dans le point : discrète, assombrie. */
const DIM = 0.35;
/** Vitesse d'éclaircissement (~2 s) et d'assombrissement (plus rapide) quand on remonte. */
const LIGHT_UP = 1.6;
const LIGHT_DOWN = 5;
/** Un tour complet sur elle-même, en secondes. */
const TURN_DURATION = 120;

/**
 * Calcule à chaque image où et comment la scène est dessinée (depthsScene), puis fait
 * tourner la montagne. Rien n'est dessiné tant qu'elle n'est pas apparue.
 */
function SceneController({ mountain, snow }: { mountain: ReactNode; snow: ReactNode }) {
  const ref = useRef<Group>(null);
  const turn = useRef<Group>(null);

  useFrame((state, delta) => {
    const scene = depthsScene;
    const { width, height } = state.size;
    const p = heroZoom.progress;
    let target = 0;

    if (scene.inDepths) {
      // Dans la section : plein écran, éclairée
      scene.visible = 1;
      scene.frame.x = scene.frame.y = 0;
      scene.frame.scale = 1;
      scene.clip.on = 0;
      target = 1;
    } else if (p > APPEAR_FROM && heroZoom.dotRadius > 0) {
      // Pendant la plongée : la scène vit dans le point, réduite à sa taille, et grandit avec lui
      const radius = heroZoom.dotRadius;
      scene.visible = MathUtils.smoothstep(p, APPEAR_FROM, APPEAR_TO);
      scene.frame.scale = Math.min(1, (2 * radius) / width);
      scene.frame.x = (heroZoom.dotX / width) * 2 - 1;
      scene.frame.y = 1 - (heroZoom.dotY / height) * 2;
      scene.clip.x = heroZoom.dotX;
      scene.clip.y = height - heroZoom.dotY;
      scene.clip.radius = radius * 0.97;
      scene.clip.on = 1;
      target = p >= ENTERED ? 1 : DIM;
    } else {
      scene.visible = 0;
      target = 0;
    }

    // Lumière : s'éclaire doucement une fois entré, s'assombrit vite si l'on remonte
    const rate = target > scene.light ? LIGHT_UP : LIGHT_DOWN;
    scene.light += (target - scene.light) * (1 - Math.exp(-rate * delta));
    if (scene.visible === 0) scene.light = 0;

    const shown = scene.visible > 0;
    if (ref.current) ref.current.visible = shown;
    // Le tour n'avance que pendant qu'elle est visible : elle apparaît toujours de face
    if (shown && turn.current) turn.current.rotation.y += (delta * Math.PI * 2) / TURN_DURATION;
  });

  return (
    <group ref={ref} visible={false}>
      {/* Seule la montagne tourne, pas la neige */}
      <group ref={turn}>{mountain}</group>
      {snow}
    </group>
  );
}

type Props = {
  level: "full" | "lite";
  className?: string;
};

/**
 * La montagne et ses flocons. La <div> repère est fixe sur tout l'écran : la scène
 * apparaît dans le point du « i » pendant la plongée, puis reste en place pendant
 * qu'on scrolle dans la section (la montagne tourne lentement sur elle-même).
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
          <SceneController
            mountain={
              <Suspense fallback={null}>
                <MountainMesh
                  src={full ? "/mountain/mountain.glb" : "/mountain/mountain-lite.glb"}
                />
              </Suspense>
            }
            snow={<Snow count={full ? 70 : 35} wind={full} />}
          />
        </View>
      </r3f.In>
    </>
  );
}
