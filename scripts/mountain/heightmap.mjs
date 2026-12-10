// Carte des hauteurs de la montagne, lue dans le GLB (repère de l'objet, Y vers le haut).
// Sert à tracer le vol en parapente (flight-path.mjs) au-dessus du vrai relief.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

/** Décode POSITION et les indices du GLB (EXT_meshopt_compression). */
export async function loadMountain(file = "public/mountain/mountain.glb") {
  await MeshoptDecoder.ready;
  const glb = readFileSync(join(root, file));
  const jsonLength = glb.readUInt32LE(12);
  const json = JSON.parse(glb.subarray(20, 20 + jsonLength).toString());
  const binStart = 20 + jsonLength + 8;
  const bin = glb.subarray(binStart, binStart + glb.readUInt32LE(20 + jsonLength));

  const view = (index) => {
    const bv = json.bufferViews[index];
    const ext = bv.extensions?.EXT_meshopt_compression;
    if (!ext) return bin.subarray(bv.byteOffset, bv.byteOffset + bv.byteLength);
    const out = new Uint8Array(ext.count * ext.byteStride);
    const source = bin.subarray(ext.byteOffset, ext.byteOffset + ext.byteLength);
    MeshoptDecoder.decodeGltfBuffer(out, ext.count, ext.byteStride, source, ext.mode, ext.filter);
    return out;
  };
  const primitive = json.meshes[0].primitives[0];
  const pos = view(json.accessors[primitive.attributes.POSITION].bufferView);
  const idx = view(json.accessors[primitive.indices].bufferView);
  const positions = new Float32Array(pos.buffer, pos.byteOffset, pos.byteLength / 4);
  // Indices sur 16 bits jusqu'à 65 535 sommets, sur 32 bits au-delà (5125)
  const wide = json.accessors[primitive.indices].componentType === 5125;
  const indices = wide
    ? new Uint32Array(idx.buffer, idx.byteOffset, idx.byteLength / 4)
    : new Uint16Array(idx.buffer, idx.byteOffset, idx.byteLength / 2);
  return { positions, indices };
}

/** Hauteur maximale du relief sur une grille `size` × `size` couvrant ±half. */
export async function heightmap(size = 384, half = 11.3) {
  const { positions, indices } = await loadMountain();
  const h = new Float32Array(size * size).fill(-1);
  const toCell = (v) => ((v + half) / (2 * half)) * (size - 1);
  // Rasterisation de chaque triangle vu du dessus (interpolation barycentrique)
  for (let t = 0; t < indices.length; t += 3) {
    const p = [0, 1, 2].map((k) => {
      const i = indices[t + k] * 3;
      return [toCell(positions[i]), positions[i + 1], toCell(positions[i + 2])];
    });
    const [a, b, c] = p;
    const minX = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0])));
    const maxX = Math.min(size - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
    const minZ = Math.max(0, Math.floor(Math.min(a[2], b[2], c[2])));
    const maxZ = Math.min(size - 1, Math.ceil(Math.max(a[2], b[2], c[2])));
    const det = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
    if (Math.abs(det) < 1e-9) continue;
    for (let z = minZ; z <= maxZ; z++) {
      for (let x = minX; x <= maxX; x++) {
        const w1 = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / det;
        const w2 = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / det;
        const w3 = 1 - w1 - w2;
        if (w1 < -1e-4 || w2 < -1e-4 || w3 < -1e-4) continue;
        const y = w1 * a[1] + w2 * b[1] + w3 * c[1];
        if (y > h[z * size + x]) h[z * size + x] = y;
      }
    }
  }
  const sample = (x, z) => {
    const cx = Math.min(size - 1, Math.max(0, Math.round(toCell(x))));
    const cz = Math.min(size - 1, Math.max(0, Math.round(toCell(z))));
    return Math.max(0, h[cz * size + cx]);
  };
  return { size, half, h, sample };
}
