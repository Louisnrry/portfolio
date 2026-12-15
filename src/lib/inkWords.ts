/** Un mot d'un texte HTML, avec sa boîte à l'écran (px CSS). */
export type InkWord = {
  text: string;
  x: number;
  top: number;
  height: number;
  width: number;
  style: CSSStyleDeclaration;
};

/** Mots d'un élément, dans l'ordre du document, placés par rapport à `origin`. */
export function readWords(root: HTMLElement, origin: { left: number; top: number }) {
  const words: InkWord[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    if (!parent) continue;
    const style = getComputedStyle(parent);
    for (const match of (node.textContent ?? "").matchAll(/\S+/g)) {
      range.setStart(node, match.index);
      range.setEnd(node, match.index + match[0].length);
      const box = range.getClientRects()[0];
      if (!box || box.width === 0) continue;
      words.push({
        text: match[0],
        x: box.left - origin.left,
        top: box.top - origin.top,
        height: box.height,
        width: box.width,
        style,
      });
    }
  }
  return words;
}

/** Écrit un mot à sa place réelle, avec sa police, dans la couleur `fill`. */
export function drawWord(
  ctx: CanvasRenderingContext2D,
  word: InkWord,
  fill: string | CanvasGradient,
) {
  const { style } = word;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  // Le canvas refuse « normal » et garderait l'espacement du mot précédent (celui du titre)
  if ("letterSpacing" in ctx) {
    ctx.letterSpacing = style.letterSpacing === "normal" ? "0px" : style.letterSpacing;
  }
  const metrics = ctx.measureText(word.text);
  const ascent = metrics.fontBoundingBoxAscent;
  const descent = metrics.fontBoundingBoxDescent;
  // En CSS, la zone de texte (ascendante + descendante) est centrée dans la boîte
  const baseline = word.top + word.height / 2 + (ascent - descent) / 2;
  ctx.fillStyle = fill;
  ctx.fillText(word.text, word.x, baseline);
}
