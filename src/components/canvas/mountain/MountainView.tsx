"use client";

import { PerspectiveCamera, View } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { Suspense, useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import { MathUtils, Vector3, type Group, type PerspectiveCamera as Camera } from "three";

import { ceilingEntry, cloudEntry } from "@/lib/clouds";
import { depthsScene } from "@/lib/depths";
import { ASCENT_CLEAR, ASCENT_LEAVE, ASCENT_PAGE_AT, PAGE_AT } from "@/lib/flight";
import { heroZoom, ZOOM_BLACK } from "@/lib/intro";
import { r3f } from "@/lib/r3fTunnel";
import { PATCHES, TOUR_START } from "@/lib/skillsTour";

import { Clouds, Whiteout } from "./Clouds";
import { ascentPose, flightPose, type FlightPose } from "./flightCamera";
import { MountainMesh } from "./MountainMesh";
import { usePageTextures } from "./pageTextures";
import { SkillPage } from "./SkillPage";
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

/** Caméra : le champ s'adapte au format de l'écran ; la position suit le parcours (SceneController). */
function MountainCamera() {
  const ref = useRef<Camera>(null);
  const aspect = useThree((state) => state.size.width / state.size.height);

  useLayoutEffect(() => {
    const camera = ref.current;
    if (!camera) return;
    const fromH =
      2 * MathUtils.radToDeg(Math.atan(Math.tan(MathUtils.degToRad(H_FOV / 2)) / aspect));
    camera.fov = MathUtils.clamp(fromH, V_FOV_MIN, V_FOV_MAX);
    depthsScene.fov = camera.fov;
    camera.position.copy(CAMERA_POSITION);
    camera.lookAt(CAMERA_TARGET);
    camera.updateProjectionMatrix();
  }, [aspect]);

  // near court : pendant la descente, le relief passe à moins d'une unité
  return <PerspectiveCamera ref={ref} makeDefault near={0.1} far={150} />;
}

/** La montagne apparaît pendant la plongée, quand le point du « i » est déjà un peu gros. */
const APPEAR_FROM = 0.4;
const APPEAR_TO = 0.5;
/** Écran entièrement noir (voir Hero) : on est entré dans la scène. */
const ENTERED = ZOOM_BLACK;
/** Éclairage dans le point : discrète, assombrie. */
const DIM = 0.35;
/** Vitesse d'éclaircissement (~2 s) et d'assombrissement (plus rapide) quand on remonte. */
const LIGHT_UP = 1.6;
const LIGHT_DOWN = 5;
/** Un tour complet sur elle-même, en secondes. */
const TURN_DURATION = 120;

const UP = new Vector3(0, 1, 0);
const OVERVIEW_DIR = CAMERA_POSITION.clone().sub(CAMERA_TARGET);
const OVERVIEW_DISTANCE = OVERVIEW_DIR.length();
OVERVIEW_DIR.normalize();
/** Azimut de la caméra d'ensemble : la face d'un patch est tournée vers elle. */
const CAMERA_AZIMUTH = Math.atan2(OVERVIEW_DIR.x, OVERVIEW_DIR.z);
/** Azimut de chaque patch dans le repère de la montagne. */
const PATCH_AZIMUTHS = PATCHES.map((patch) => Math.atan2(patch.dir[0], patch.dir[2]));
const TAU = Math.PI * 2;
/** Ramène un angle dans ]-π, π]. */
const wrap = (a: number) => a - TAU * Math.round(a / TAU);
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/**
 * Rotation de la montagne qui tourne le patch k vers la caméra. On part de l'angle libre
 * (tour automatique) par le plus court, puis on tourne toujours dans le même sens.
 */
function faceAngles(free: number) {
  const angles: number[] = [];
  PATCH_AZIMUTHS.forEach((azimuth, k) => {
    if (k === 0) angles.push(free + wrap(CAMERA_AZIMUTH - azimuth - free));
    else angles.push(angles[k - 1] - ((azimuth - PATCH_AZIMUTHS[k - 1] + TAU) % TAU));
  });
  return angles;
}

const lookAt = new Vector3();
const toward = new Vector3();
const point = new Vector3();
const pose: FlightPose = { position: new Vector3(), lookAt: new Vector3(), fov: 0 };

/** Découvre ou cache une page en HTML, sous le canvas. */
function showPage(page: HTMLElement | null, shown: boolean) {
  if (!page) return;
  page.style.opacity = shown ? "1" : "0";
  page.style.pointerEvents = shown ? "auto" : "none";
}

/**
 * Calcule à chaque image où et comment la scène est dessinée (depthsScene), puis fait
 * tourner la montagne. Rien n'est dessiné tant qu'elle n'est pas apparue.
 */
function SceneController({
  mountain,
  scenery,
  cloudOctaves,
  projectsRef,
  aboutRef,
}: {
  mountain: ReactNode;
  /** Ce qui ne tourne pas avec la montagne : flocons, nuages. */
  scenery: ReactNode;
  /** Octaves du relief de la mer de nuages (pour savoir quand on y entre). */
  cloudOctaves: number;
  projectsRef: RefObject<HTMLElement | null>;
  /** Page « À propos » (HTML), découverte au sommet. */
  aboutRef: RefObject<HTMLElement | null>;
}) {
  const ref = useRef<Group>(null);
  const turn = useRef<Group>(null);
  /** Angle du tour automatique, qui n'avance qu'avant le parcours des compétences. */
  const free = useRef(0);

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

    // Pages « Projets » et « À propos » (HTML, sous le canvas) : dans le nuage, l'écran est
    // uniformément papier ; la scène n'est plus dessinée et laisse voir la page.
    // Les deux changent dans la même image : le relais est invisible
    const { a } = scene.ascent;
    const ascending = a >= ASCENT_LEAVE;
    const onProjects = scene.inDepths && scene.flight.f >= PAGE_AT && !ascending;
    const onAbout = scene.inDepths && a >= ASCENT_PAGE_AT;
    showPage(projectsRef.current, onProjects);
    showPage(aboutRef.current, onAbout);

    const shown = scene.visible > 0 && !onProjects && !onAbout;
    if (ref.current) ref.current.visible = shown;
    if (!shown || !turn.current) return;

    // Rotation : tour automatique avant le parcours (il n'avance que pendant qu'elle est
    // visible : elle apparaît toujours de face), puis piloté par le scroll, face par face
    const { tour } = scene;
    if (tour.s <= TOUR_START) free.current += (delta * TAU) / TURN_DURATION;
    const faces = faceAngles(free.current);
    const from = tour.turnFrom < 0 ? free.current : faces[tour.turnFrom];
    const angle = MathUtils.lerp(from, faces[tour.turnTo], ease(tour.turnT));
    turn.current.rotation.y = angle;
    scene.flight.angle = angle;

    // Caméra : de la vue d'ensemble à la pose du patch (page plein écran), en plongée,
    // puis, après le parcours, la descente en parapente et la remontée
    const camera = state.camera as Camera;
    const patch = PATCHES[tour.active];
    const { flight } = scene;
    let fov = scene.fov;
    if (ascending) {
      ascentPose((a - ASCENT_LEAVE) / (1 - ASCENT_LEAVE), angle, pose);
      camera.position.copy(pose.position);
      lookAt.copy(pose.lookAt);
      fov = pose.fov;
    } else if (flight.f > 0) {
      flightPose(flight.f, angle, CAMERA_POSITION, CAMERA_TARGET, scene.fov, pose);
      camera.position.copy(pose.position);
      lookAt.copy(pose.lookAt);
      fov = pose.fov;
    } else if (patch && tour.dive > 0) {
      const t = ease(tour.dive);
      point.set(...patch.point).applyAxisAngle(UP, angle);
      toward.set(...patch.dir).applyAxisAngle(UP, angle);
      lookAt.lerpVectors(CAMERA_TARGET, point, t);
      toward.lerpVectors(OVERVIEW_DIR, toward, t).normalize();
      // Distance interpolée en log : vitesse de zoom perçue régulière
      const distance = Math.exp(
        MathUtils.lerp(Math.log(OVERVIEW_DISTANCE), Math.log(patch.distance), t),
      );
      camera.position.copy(lookAt).addScaledVector(toward, distance);
    } else {
      lookAt.copy(CAMERA_TARGET);
      camera.position.copy(CAMERA_POSITION);
    }
    camera.lookAt(lookAt);
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    // Page blanche : dès que la caméra entre dans la mer de nuages (ou, en remontant, dans
    // le plafond qui cache le sommet)
    const { x, y, z } = camera.position;
    const time = state.clock.elapsedTime;
    // Départ de la remontée : la page blanche se dissipe comme une brume
    scene.ascent.mist = ascending ? 1 - MathUtils.smoothstep(a, ASCENT_LEAVE, ASCENT_CLEAR) : 0;
    if (a >= ASCENT_PAGE_AT) flight.whiteout = 1;
    else if (ascending) flight.whiteout = ceilingEntry(x, y, z, time, cloudOctaves);
    else flight.whiteout = flight.f > 0 ? cloudEntry(x, y, z, time, cloudOctaves) : 0;
  });

  return (
    <group ref={ref} visible={false}>
      {/* Seule la montagne tourne, pas la neige */}
      <group ref={turn}>{mountain}</group>
      {scenery}
    </group>
  );
}

type Props = {
  level: "full" | "lite";
  /** Conteneur des pages de compétences (<article data-skill-page>), de la taille de l'écran. */
  pagesRef: RefObject<HTMLElement | null>;
  /** Page « Projets » (HTML), découverte quand la caméra est dans le nuage. */
  projectsRef: RefObject<HTMLElement | null>;
  /** Page « À propos » (HTML), découverte au sommet. */
  aboutRef: RefObject<HTMLElement | null>;
  className?: string;
};

/**
 * La montagne et ses flocons. La <div> repère est fixe sur tout l'écran : la scène
 * apparaît dans le point du « i » pendant la plongée, puis reste en place pendant
 * qu'on scrolle dans la section (la montagne tourne lentement sur elle-même).
 * Chargée à la demande (next/dynamic, ssr: false) par Depths.
 */
export default function MountainView({ level, pagesRef, projectsRef, aboutRef, className }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const full = level === "full";
  const pages = usePageTextures(pagesRef, full ? 2048 : 1280);

  return (
    <>
      <div ref={ref} aria-hidden="true" className={className} />
      <r3f.In>
        <View track={ref as RefObject<HTMLElement>}>
          <MountainCamera />
          <SceneController
            cloudOctaves={full ? 5 : 3}
            projectsRef={projectsRef}
            aboutRef={aboutRef}
            mountain={
              <Suspense fallback={null}>
                <MountainMesh full={full} pages={pages} />
                <SkillPage pages={pages} />
              </Suspense>
            }
            scenery={
              <>
                <Snow count={full ? 70 : 35} wind={full} />
                {/* Descente : flocons autour de la caméra, qui filent avec la vitesse */}
                <Snow count={full ? 160 : 80} wind={false} follow streaks={full} />
                <Clouds
                  octaves={full ? 5 : 3}
                  layers={full ? 40 : 16}
                  resolution={full ? 1024 : 512}
                  shadows={full}
                />
                <Whiteout />
              </>
            }
          />
        </View>
      </r3f.In>
    </>
  );
}
