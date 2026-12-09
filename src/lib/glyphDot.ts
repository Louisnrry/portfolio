/**
 * Trouve le point d'une lettre (le point du « i ») dans la police réellement utilisée.
 *
 * La lettre est dessinée hors écran dans un canvas 2D ; le point est le premier
 * bloc d'encre en partant du haut, séparé du reste de la lettre par une ligne vide.
 * Toutes les valeurs sont en px CSS, relatives à l'origine du glyphe sur sa ligne de base.
 */
export type GlyphDot = {
  /** Centre du point, depuis le bord gauche du glyphe. */
  x: number;
  /** Centre du point, au-dessus de la ligne de base (valeur positive). */
  y: number;
  /** Demi-taille du point (le plus petit des deux côtés). */
  radius: number;
  /** Hauteurs de la police au-dessus / au-dessous de la ligne de base (comme en CSS). */
  ascent: number;
  descent: number;
};

export function findGlyphDot(char: string, font: string, fontSize: number): GlyphDot | null {
  const scale = 2; // un peu de définition pour un centre précis
  const size = Math.ceil(fontSize * 1.6);
  const padX = fontSize * 0.3;
  const baseline = fontSize * 1.3;

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size * scale;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.scale(scale, scale);
  ctx.font = font;
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#000";
  ctx.fillText(char, padX, baseline);
  const metrics = ctx.measureText(char);

  const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const inkAt = (x: number, y: number) => data[(y * width + x) * 4 + 3] > 128;

  let top = -1;
  let bottom = -1;
  let minX = width;
  let maxX = -1;
  let sumX = 0;
  let sumY = 0;
  let count = 0;

  for (let y = 0; y < height; y++) {
    let rowHasInk = false;
    for (let x = 0; x < width; x++) {
      if (!inkAt(x, y)) continue;
      rowHasInk = true;
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      sumX += x;
      sumY += y;
      count++;
    }
    if (rowHasInk && top < 0) top = y;
    if (!rowHasInk && top >= 0) {
      bottom = y;
      break; // fin du point : ligne vide entre le point et la barre
    }
  }
  // Pas de ligne vide trouvée : la lettre n'a pas de point détachable
  if (count === 0 || bottom < 0 || bottom >= height - 1) return null;

  const w = (maxX - minX + 1) / scale;
  const h = (bottom - top) / scale;
  return {
    x: sumX / count / scale - padX,
    y: baseline - sumY / count / scale,
    radius: Math.min(w, h) / 2,
    ascent: metrics.fontBoundingBoxAscent,
    descent: metrics.fontBoundingBoxDescent,
  };
}
