import {
  CanvasTexture,
  Group,
  LinearFilter,
  Mesh,
  NoColorSpace,
  PlaneGeometry,
  ShaderMaterial,
  Vector2,
  Vector4,
} from "three";

import { inkWater } from "@/lib/inkWater";
import { drawWord, readWords } from "@/lib/inkWords";
import { colors, hexToRgb01 } from "@/lib/tokens";
import { textFragmentShader, textVertexShader } from "@/shaders/text";

import { inkWaterUniforms } from "../useInkWater";

/** Textes qui réagissent : les blocs de texte d'une zone [data-ink-water]. */
const TEXTS = ["h1", "h2", "h3", "p", "dt", "dd", "li:not(:has(p))"]
  .map((tag) => `[data-ink-water] ${tag}`)
  .concat("a[data-ink-water]")
  .join(",");
/** Marge autour du texte (px) : place pour l'encre repoussée et les jambages. */
const PAD = 24;
/** Durée (s) pendant laquelle l'eau bouge encore après le dernier geste. */
const CALM_AFTER = 2.5;
const MAX_DPR = 2;
const MAX_SIZE = 4096;
/** Taille de police (px) : fente fine en dessous de la première, pleine au-dessus de la seconde. */
const FINE_BELOW = 22;
const FULL_ABOVE = 64;

type Entry = { mesh: Mesh<PlaneGeometry, ShaderMaterial>; key: string; moving: boolean };

/** Opacité réelle d'un élément, parents compris. */
function opacityOf(element: HTMLElement) {
  let opacity = 1;
  for (let node: HTMLElement | null = element; node && opacity > 0; node = node.parentElement) {
    opacity *= Number(getComputedStyle(node).opacity);
  }
  return opacity;
}

/** Vrai si une partie du texte se déplace (flèche d'un lien survolé). */
const isMoving = (element: HTMLElement) =>
  element
    .getAnimations({ subtree: true })
    .some(
      (animation) =>
        animation instanceof CSSTransition &&
        ["translate", "transform"].includes(animation.transitionProperty),
    );

/**
 * Textes HTML fendus par le curseur (voir shaders/text.ts) : un plan par bloc de texte,
 * créé et dessiné seulement quand le curseur passe dessus, caché quand l'eau est calme.
 */
export class InkTexts {
  readonly group = new Group();
  private geometry = new PlaneGeometry(1, 1);
  private entries = new Map<HTMLElement, Entry>();
  /** Zone parcourue par le curseur depuis que l'eau bouge (px CSS). */
  private stirred = { left: 0, top: 0, right: 0, bottom: 0 };
  private lastMove = -Infinity;

  /** Geste de la souris ; `now` en secondes. */
  move(x: number, y: number, now: number) {
    const zone = this.stirred;
    if (now - this.lastMove > CALM_AFTER) {
      zone.left = zone.right = x;
      zone.top = zone.bottom = y;
    } else {
      zone.left = Math.min(zone.left, x);
      zone.right = Math.max(zone.right, x);
      zone.top = Math.min(zone.top, y);
      zone.bottom = Math.max(zone.bottom, y);
    }
    this.lastMove = now;
  }

  /** À chaque image ; `screen` : taille du canvas en px physiques. */
  update(now: number, screen: { width: number; height: number }) {
    for (const [element, entry] of this.entries) {
      entry.mesh.visible = false;
      if (!element.isConnected) this.remove(element, entry);
    }
    if (!inkWater.texture || now - this.lastMove > CALM_AFTER) return;

    const zone = this.stirred;
    for (const element of document.querySelectorAll<HTMLElement>(TEXTS)) {
      const box = element.getBoundingClientRect();
      if (
        box.width === 0 ||
        box.right + PAD < zone.left ||
        box.left - PAD > zone.right ||
        box.bottom + PAD < zone.top ||
        box.top - PAD > zone.bottom
      )
        continue;
      // Pas encore écrit (masque de Hero ou de Depths), ou page cachée
      if (element.closest(".ink-writing")) continue;
      const opacity = opacityOf(element);
      if (opacity < 0.01) continue;

      const entry = this.entries.get(element) ?? this.add(element);
      const moving = isMoving(element);
      const key = `${box.width}/${box.height}/${window.devicePixelRatio}/${element.textContent}`;
      // Redessiné aussi à l'image qui suit la fin d'un déplacement
      if (key !== entry.key || moving || entry.moving) this.draw(element, box, entry);
      entry.key = key;
      entry.moving = moving;

      const u = entry.mesh.material.uniforms;
      const width = box.width + 2 * PAD;
      const height = box.height + 2 * PAD;
      u.uRect.value.set(box.left - PAD, box.top - PAD, width, height);
      u.uViewPx.value.set(width, height);
      u.uWindow.value.set(window.innerWidth, window.innerHeight);
      u.uScreen.value.set(screen.width, screen.height);
      u.uWater.value = inkWater.texture;
      u.uWaterOn.value = 1;
      u.uOpacity.value = opacity;
      entry.mesh.visible = true;
    }
  }

  dispose() {
    for (const [element, entry] of this.entries) this.remove(element, entry);
    this.geometry.dispose();
  }

  private add(element: HTMLElement) {
    const material = new ShaderMaterial({
      vertexShader: textVertexShader,
      fragmentShader: textFragmentShader,
      uniforms: {
        uText: { value: null },
        uRect: { value: new Vector4() },
        uWindow: { value: new Vector2(1, 1) },
        uPaper: { value: hexToRgb01(colors.paper) },
        uOpacity: { value: 1 },
        uFine: { value: 0 },
        ...inkWaterUniforms(),
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const mesh = new Mesh(this.geometry, material);
    mesh.frustumCulled = false;
    this.group.add(mesh);
    const entry: Entry = { mesh, key: "", moving: false };
    this.entries.set(element, entry);
    return entry;
  }

  private remove(element: HTMLElement, { mesh }: Entry) {
    mesh.material.uniforms.uText.value?.dispose();
    mesh.material.dispose();
    this.group.remove(mesh);
    this.entries.delete(element);
  }

  private draw(element: HTMLElement, box: DOMRect, { mesh }: Entry) {
    const width = box.width + 2 * PAD;
    const height = box.height + 2 * PAD;
    const scale = Math.min(
      window.devicePixelRatio || 1,
      MAX_DPR,
      MAX_SIZE / Math.max(width, height),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(canvas.width / width, canvas.height / height);
    for (const word of readWords(element, { left: box.left - PAD, top: box.top - PAD })) {
      drawWord(ctx, word, word.style.color);
    }

    const u = mesh.material.uniforms;
    u.uText.value?.dispose();
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = NoColorSpace;
    texture.premultiplyAlpha = true;
    texture.minFilter = texture.magFilter = LinearFilter;
    texture.generateMipmaps = false;
    u.uText.value = texture;
    const size = parseFloat(getComputedStyle(element).fontSize);
    u.uFine.value = 1 - Math.min(1, Math.max(0, (size - FINE_BELOW) / (FULL_ABOVE - FINE_BELOW)));
  }
}
