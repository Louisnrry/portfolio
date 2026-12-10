// Lettres 3D de « Welcome to my world » en OBJ, à leur place au bout de la vallée
// (repère de l'objet montagne, Y vers le haut, échelle 1), pour le rendu Statique de la
// vue depuis le sommet (scripts/mountain/render-summit.py).
// Même extrusion que src/components/canvas/mountain/Welcome.tsx, sans les arrondis.
// Usage : node --no-warnings scripts/welcome/letters-obj.mjs /chemin/letters.obj
import { writeFile } from "node:fs/promises";

import { ExtrudeGeometry, ShapePath, Vector3 } from "three";

import letters from "../../src/components/canvas/mountain/welcomeLetters.json" with { type: "json" };
import { WELCOME, welcomeFrame } from "../../src/lib/flight.ts";

const out = process.argv[2];
if (!out) throw new Error("Chemin du fichier OBJ manquant");

const { em, depth, width } = WELCOME;
const frame = welcomeFrame();
const origin = new Vector3(...frame.origin);
const right = new Vector3(...frame.right);
const normal = new Vector3(...frame.normal);
const up = new Vector3(0, 1, 0);

const lines = ["# Welcome to my world (Archivo Black)"];
let offset = 1;
const p = new Vector3();
for (const letter of letters.letters) {
  const path = new ShapePath();
  const x0 = letter.x - width / 2;
  const X = (x) => (x0 + x) * em;
  const Y = (y) => y * em;
  for (const c of letter.commands) {
    if (c[0] === "M") path.moveTo(X(c[1]), Y(c[2]));
    else if (c[0] === "L") path.lineTo(X(c[1]), Y(c[2]));
    else if (c[0] === "Q") path.quadraticCurveTo(X(c[1]), Y(c[2]), X(c[3]), Y(c[4]));
    else if (c[0] === "C") path.bezierCurveTo(X(c[1]), Y(c[2]), X(c[3]), Y(c[4]), X(c[5]), Y(c[6]));
  }
  const geometry = new ExtrudeGeometry(path.toShapes(), {
    depth: depth * em,
    curveSegments: 10,
    bevelEnabled: false,
  });
  geometry.translate(0, 0, -depth * em);
  const position = geometry.getAttribute("position");
  lines.push(`o ${letter.char}`);
  for (let i = 0; i < position.count; i++) {
    p.copy(origin)
      .addScaledVector(right, position.getX(i))
      .addScaledVector(up, position.getY(i))
      .addScaledVector(normal, position.getZ(i));
    lines.push(`v ${p.x.toFixed(4)} ${p.y.toFixed(4)} ${p.z.toFixed(4)}`);
  }
  for (let i = 0; i < position.count; i += 3) {
    lines.push(`f ${offset + i} ${offset + i + 1} ${offset + i + 2}`);
  }
  offset += position.count;
}
await writeFile(out, lines.join("\n"));
console.log(`OBJ écrit : ${out}`);
