// Contours des lettres de « Welcome to my world » (src/data/welcome.ts), en Archivo Black
// (@fontsource/archivo-black, licence OFL), pour les lettres 3D de la descente en
// parapente (src/components/canvas/mountain/Welcome.tsx).
// Écrit src/components/canvas/mountain/welcomeLetters.json : pour chaque lettre, sa
// position dans la ligne (crénage compris) et son contour, en em, Y vers le haut.
// Usage : pnpm welcome:letters (à relancer si la phrase change)
import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";

import opentype from "opentype.js";

import { welcome } from "../../src/data/welcome.ts";

/** Approche (em) : un peu serrée, les lettres forment un bloc. */
const TRACKING = -0.01;

const require = createRequire(import.meta.url);
const file = require.resolve("@fontsource/archivo-black/files/archivo-black-latin-400-normal.woff");
const buffer = await readFile(file);
const font = opentype.parse(
  buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength),
);
const em = font.unitsPerEm;
const r = (v) => Math.round((v / em) * 10000) / 10000;

const letters = [];
let x = 0;
const glyphs = font.stringToGlyphs(welcome);
glyphs.forEach((glyph, i) => {
  const char = welcome[i];
  if (char !== " ") {
    // Contour en em, Y vers le haut (opentype.js donne Y vers le bas)
    const path = glyph.getPath(0, 0, em);
    const commands = path.commands.map((c) => {
      switch (c.type) {
        case "M":
        case "L":
          return [c.type, r(c.x), -r(c.y)];
        case "Q":
          return [c.type, r(c.x1), -r(c.y1), r(c.x), -r(c.y)];
        case "C":
          return [c.type, r(c.x1), -r(c.y1), r(c.x2), -r(c.y2), r(c.x), -r(c.y)];
        default:
          return ["Z"];
      }
    });
    const box = glyph.getBoundingBox();
    letters.push({
      char,
      x: r(x),
      width: r(box.x2 - box.x1),
      left: r(box.x1),
      commands,
    });
  }
  x += glyph.advanceWidth + TRACKING * em;
  const next = glyphs[i + 1];
  if (next) x += font.getKerningValue(glyph, next);
});

const os2 = font.tables.os2;
const out = {
  font: "Archivo Black",
  text: welcome,
  width: r(x - TRACKING * em),
  capHeight: r(os2.sCapHeight),
  xHeight: r(os2.sxHeight),
  letters,
};
const target = new URL("../../src/components/canvas/mountain/welcomeLetters.json", import.meta.url);
await writeFile(target, JSON.stringify(out));
console.log(
  `${letters.length} lettres, largeur ${out.width} em, capitales ${out.capHeight} em, x ${out.xHeight} em`,
);
