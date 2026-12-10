"use client";

import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  ExtrudeGeometry,
  Matrix4,
  ShapePath,
  Vector3,
  type Group,
  type ShaderMaterial,
  type Texture,
} from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { depthsScene } from "@/lib/depths";
import { CLOUD_TOP, SUMMIT_HOLD, WELCOME, welcomeFrame } from "@/lib/flight";
import { colors, hexToRgb01 } from "@/lib/tokens";
import {
  driftFragmentShader,
  driftVertexShader,
  lettersFragmentShader,
  lettersVertexShader,
} from "@/shaders/welcome";

import { mountainFiles, ROCK_SCALE, SNOW_SCALE, srgbToLinear } from "./MountainMesh";
import letters from "./welcomeLetters.json";

/**
 * Contours des lettres en Archivo Black (OFL), générés par scripts/welcome/letters.mjs :
 * position dans la ligne et commandes de tracé, en em, Y vers le haut.
 */
type Command =
  | ["M" | "L", number, number]
  | ["Q", number, number, number, number]
  | ["C", number, number, number, number, number, number]
  | ["Z"];
type Letter = { char: string; x: number; commands: Command[] };
const LETTERS = letters.letters as unknown as Letter[];
const COUNT = LETTERS.length;

/** Profondeur sous les nuages au départ : même les « l » et « d » y sont cachés. */
const SUNK = 0.9 * WELCOME.em + 0.8;
/** Part de la montée totale prise par chaque lettre (elles se chevauchent). */
const RISE_SHARE = 0.32;
/** Arrondi des arêtes (em) : la neige adoucit les bords. */
const BEVEL = 0.025;

/**
 * Lumières des lettres, dans leur repère (direction vers la lumière) : la face avant,
 * tournée vers le sommet, est éclairée de trois quarts par la gauche et le haut ; les
 * côtés restent sombres.
 */
const KEY = new Vector3(-0.5, 0.55, 0.67).normalize();
const FILL = new Vector3(0.75, 0.25, 0.35).normalize();

/** Montée d'une lettre (0 → 1) selon l'avancée de l'ensemble. */
function riseOf(i: number, value: number) {
  const start = (i / Math.max(1, COUNT - 1)) * (1 - RISE_SHARE);
  const t = Math.min(1, Math.max(0, (value - start) / RISE_SHARE));
  return 1 - Math.pow(1 - t, 3);
}

/** Avancée de la sortie des nuages : lancée au sommet (Depths), sinon déjà sorties. */
export function welcomeValue() {
  const { flight } = depthsScene;
  if (flight.welcome.started) return flight.welcome.value;
  return flight.f >= SUMMIT_HOLD ? 1 : 0;
}

function shapesOf(letter: Letter) {
  const path = new ShapePath();
  const { em } = WELCOME;
  const x0 = letter.x - WELCOME.width / 2;
  const X = (x: number) => (x0 + x) * em;
  const Y = (y: number) => y * em;
  for (const c of letter.commands) {
    if (c[0] === "M") path.moveTo(X(c[1]), Y(c[2]));
    else if (c[0] === "L") path.lineTo(X(c[1]), Y(c[2]));
    else if (c[0] === "Q") path.quadraticCurveTo(X(c[1]), Y(c[2]), X(c[3]), Y(c[4]));
    else if (c[0] === "C") path.bezierCurveTo(X(c[1]), Y(c[2]), X(c[3]), Y(c[4]), X(c[5]), Y(c[6]));
  }
  return path.toShapes();
}

/**
 * Lettres extrudées, fusionnées en une géométrie : attribut aLetter = n° de la lettre
 * (sa montée est un uniform). Face avant en z = 0, l'épaisseur vers z < 0.
 * Avec `drift`, tire aussi des grains sur les dessus des lettres (neige soufflée).
 */
function buildLetters(curveSegments: number, bevelSegments: number, drift: number) {
  const { em, depth } = WELCOME;
  const bevel = BEVEL * em;
  const parts: BufferGeometry[] = [];
  const grains: number[] = [];
  const grainLetter: number[] = [];
  const a = new Vector3();
  const b = new Vector3();
  const c = new Vector3();
  const ab = new Vector3();
  const ac = new Vector3();
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  LETTERS.forEach((letter, i) => {
    const geometry = new ExtrudeGeometry(shapesOf(letter), {
      depth: depth * em - 2 * bevel,
      curveSegments,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments,
    });
    geometry.translate(0, 0, -(depth * em - bevel));
    geometry.deleteAttribute("uv");

    // Grains de neige soufflée : sur les faces tournées vers le haut, au prorata de l'aire
    if (drift > 0) {
      const position = geometry.getAttribute("position");
      const tops: { i: number; area: number }[] = [];
      let total = 0;
      for (let t = 0; t < position.count; t += 3) {
        a.fromBufferAttribute(position, t);
        b.fromBufferAttribute(position, t + 1);
        c.fromBufferAttribute(position, t + 2);
        ab.subVectors(b, a);
        ac.subVectors(c, a);
        const normal = ab.cross(ac);
        const area = normal.length() / 2;
        if (area > 0 && normal.y / (2 * area) > 0.55) {
          tops.push({ i: t, area });
          total += area;
        }
      }
      const share = Math.round(drift / COUNT);
      for (let k = 0; k < share && tops.length; k++) {
        let pick = random() * total;
        const tri = tops.find((top) => (pick -= top.area) <= 0) ?? tops[tops.length - 1];
        a.fromBufferAttribute(position, tri.i);
        b.fromBufferAttribute(position, tri.i + 1);
        c.fromBufferAttribute(position, tri.i + 2);
        let u = random();
        let v = random();
        if (u + v > 1) {
          u = 1 - u;
          v = 1 - v;
        }
        a.addScaledVector(ab.subVectors(b, a), u).addScaledVector(ac.subVectors(c, a), v);
        grains.push(a.x, a.y, a.z);
        grainLetter.push(i);
      }
    }

    // Normales lissées (arêtes arrondies, courbes sans facettes)
    const smooth = mergeVertices(geometry, 1e-4);
    smooth.computeVertexNormals();
    smooth.setAttribute(
      "aLetter",
      new BufferAttribute(new Float32Array(smooth.getAttribute("position").count).fill(i), 1),
    );
    parts.push(smooth);
    geometry.dispose();
  });

  const geometry = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  geometry.computeBoundingSphere();

  let driftGeometry: BufferGeometry | null = null;
  if (grains.length) {
    driftGeometry = new BufferGeometry();
    driftGeometry.setAttribute("position", new BufferAttribute(new Float32Array(grains), 3));
    driftGeometry.setAttribute("aLetter", new BufferAttribute(new Float32Array(grainLetter), 1));
    driftGeometry.setAttribute(
      "aSeed",
      new BufferAttribute(
        Float32Array.from(grainLetter, () => random()),
        1,
      ),
    );
  }
  return { geometry, driftGeometry };
}

const frame = welcomeFrame();
const RIGHT = new Vector3(...frame.right);
const NORMAL = new Vector3(...frame.normal);
const UP = new Vector3(0, 1, 0);
const basis = new Matrix4();
/** Décalage vertical de chaque lettre (montée) et présence de sa neige soufflée (uniforms). */
const rise = new Array<number>(COUNT).fill(0);
const shown = new Array<number>(COUNT).fill(0);
const origin = new Vector3();
const right = new Vector3();
const normal = new Vector3();

type Props = {
  /** Niveau Complet : courbes plus fines, neige soufflée. */
  full: boolean;
};

/**
 * « Welcome to my world » en lettres 3D de neige et de roche, au bout de la vallée :
 * elles sortent de la mer de nuages, au loin, à l'arrivée au sommet (le scroll est bloqué
 * pendant ce temps, voir Depths), puis on les rejoint en rasant les nuages et on entre
 * dans la neige du « m » de « my » : la page blanche. Doit vivre dans la <View> de la
 * montagne, hors du groupe qui tourne.
 */
export function Welcome({ full }: Props) {
  const groupRef = useRef<Group>(null);
  const lettersRef = useRef<ShaderMaterial>(null);
  const driftRef = useRef<ShaderMaterial>(null);
  const files = mountainFiles(full);
  const [, , rock, snow] = useTexture(files.textures) as Texture[];

  const { geometry, driftGeometry } = useMemo(
    () => buildLetters(full ? 10 : 5, full ? 3 : 1, full ? 1400 : 0),
    [full],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      driftGeometry?.dispose();
    },
    [geometry, driftGeometry],
  );

  const defines = useMemo(
    () => ({
      LETTER_COUNT: COUNT,
      ROCK_SCALE: ROCK_SCALE.toFixed(3),
      SNOW_SCALE: SNOW_SCALE.toFixed(3),
    }),
    [],
  );
  // Mêmes textures que la montagne (même cache) : elle en règle la répétition
  const lettersUniforms = useMemo(
    () => ({
      uRise: { value: rise },
      uInk: { value: hexToRgb01(colors.ink).map(srgbToLinear) },
      uPaper: { value: hexToRgb01(colors.paper).map(srgbToLinear) },
      uKey: { value: KEY },
      uFill: { value: FILL },
      uLight: { value: 0 },
      uWhiten: { value: 0 },
      uCloudTop: { value: CLOUD_TOP },
      uRock: { value: rock },
      uSnow: { value: snow },
    }),
    [rock, snow],
  );
  const driftUniforms = useMemo(
    () => ({
      uRise: { value: rise },
      uShown: { value: shown },
      uTime: { value: 0 },
      uViewport: { value: 1 },
      uSize: { value: 0.09 },
      uColor: { value: hexToRgb01(colors.paper) },
      uOpacity: { value: 0 },
    }),
    [],
  );

  useFrame((state) => {
    const group = groupRef.current;
    if (!group) return;
    const { flight, light, visible } = depthsScene;
    const value = welcomeValue();
    const opacity = light * visible * (flight.f > 0 ? 1 : 0);
    group.visible = value > 0 && opacity > 0;
    if (!group.visible) return;

    // Repère des lettres dans le monde (la montagne a tourné de flight.angle)
    origin.set(...welcomeFrame(flight.scale).origin).applyAxisAngle(UP, flight.angle);
    right.copy(RIGHT).applyAxisAngle(UP, flight.angle);
    normal.copy(NORMAL).applyAxisAngle(UP, flight.angle);
    basis.makeBasis(right, UP, normal);
    group.quaternion.setFromRotationMatrix(basis);
    group.position.copy(origin);
    group.scale.setScalar(flight.scale);

    for (let i = 0; i < COUNT; i++) {
      const t = riseOf(i, value);
      rise[i] = -(1 - t) * SUNK;
      shown[i] = t * t;
    }

    const letters = lettersRef.current;
    if (letters) {
      const u = letters.uniforms as typeof lettersUniforms;
      u.uLight.value = opacity;
      u.uWhiten.value = flight.whiteout;
    }
    const drift = driftRef.current;
    if (drift) {
      const u = drift.uniforms as typeof driftUniforms;
      u.uTime.value = state.clock.elapsedTime;
      u.uViewport.value = state.size.height * state.gl.getPixelRatio();
      u.uOpacity.value = opacity * (1 - flight.whiteout);
    }
  });

  return (
    <group ref={groupRef} visible={false}>
      <mesh geometry={geometry} renderOrder={1}>
        <shaderMaterial
          ref={lettersRef}
          defines={defines}
          uniforms={lettersUniforms}
          vertexShader={lettersVertexShader}
          fragmentShader={lettersFragmentShader}
        />
      </mesh>
      {driftGeometry && (
        <points geometry={driftGeometry} renderOrder={3} frustumCulled={false}>
          <shaderMaterial
            ref={driftRef}
            defines={defines}
            uniforms={driftUniforms}
            vertexShader={driftVertexShader}
            fragmentShader={driftFragmentShader}
            transparent
            depthWrite={false}
          />
        </points>
      )}
    </group>
  );
}
