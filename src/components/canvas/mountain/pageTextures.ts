"use client";

import { useEffect, useRef, type RefObject } from "react";
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace } from "three";

/**
 * Dessine une page de compétence (<article data-skill-page>) dans un canvas 2D, à la
 * même place que dans la page : mot par mot, avec la police et la position réelles.
 * - alpha : l'encre ;
 * - rouge : le moment où le pinceau passe (0 → 1), dans l'ordre de lecture et
 *   proportionnel à la longueur tracée (un mot large prend plus de temps).
 */
function drawPage(article: HTMLElement, area: DOMRect, maxSize: number) {
  const scale = Math.min(window.devicePixelRatio || 1, maxSize / Math.max(area.width, area.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(area.width * scale));
  canvas.height = Math.max(1, Math.round(area.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.scale(scale, scale);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  // 1. Mots, dans l'ordre du document, avec leur boîte à l'écran
  type Word = {
    text: string;
    x: number;
    top: number;
    height: number;
    width: number;
    style: CSSStyleDeclaration;
  };
  const words: Word[] = [];
  const walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT);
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
        x: box.left - area.left,
        top: box.top - area.top,
        height: box.height,
        width: box.width,
        style,
      });
    }
  }

  // 2. Encre, avec le moment du passage du pinceau en rouge
  const total = words.reduce((sum, word) => sum + word.width, 0) || 1;
  let done = 0;
  for (const word of words) {
    const { style } = word;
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

    const from = done / total;
    done += word.width;
    const to = done / total;
    const gradient = ctx.createLinearGradient(word.x, 0, word.x + word.width, 0);
    gradient.addColorStop(0, `rgb(${Math.round(from * 255)}, 0, 0)`);
    gradient.addColorStop(1, `rgb(${Math.round(to * 255)}, 0, 0)`);
    ctx.fillStyle = gradient;
    ctx.fillText(word.text, word.x, baseline);
  }
  return canvas;
}

function toTexture(canvas: HTMLCanvasElement) {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = NoColorSpace;
  // Mipmaps : de loin, le texte reste propre sur la neige
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 8;
  return texture;
}

/**
 * Textures des pages de compétences, redessinées quand la police est prête et à chaque
 * redimensionnement. `pagesRef` : le conteneur des <article data-skill-page>, de la
 * taille de l'écran (la page plein écran = l'écran vu depuis la pose du patch).
 */
export function usePageTextures(pagesRef: RefObject<HTMLElement | null>, maxSize: number) {
  const textures = useRef<(CanvasTexture | null)[]>([]);

  useEffect(() => {
    const container = pagesRef.current;
    if (!container) return;
    const list = textures.current;

    const redraw = () => {
      const area = container.getBoundingClientRect();
      if (area.width === 0 || area.height === 0) return;
      container.querySelectorAll<HTMLElement>("[data-skill-page]").forEach((article, i) => {
        list[i]?.dispose();
        list[i] = toTexture(drawPage(article, area, maxSize));
      });
    };

    const observer = new ResizeObserver(redraw);
    observer.observe(container);
    document.fonts?.ready.then(redraw);

    return () => {
      observer.disconnect();
      list.forEach((texture) => texture?.dispose());
      list.length = 0;
    };
  }, [pagesRef, maxSize]);

  return textures;
}
