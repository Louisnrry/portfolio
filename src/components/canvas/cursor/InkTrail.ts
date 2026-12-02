import {
  ClampToEdgeWrapping,
  HalfFloatType,
  LinearFilter,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
  type WebGLRenderer,
} from "three";

import { cursorVertexShader, trailFragmentShader } from "@/shaders/cursor";

/** La trace est calculée à mi-résolution de l'écran (elle est floue de toute façon). */
const SCALE = 0.5;
/** Durée de vie de la traînée (s) : petite traînée. */
const TRAIL_LIFETIME = 0.12;

/**
 * Trace d'encre laissée par le curseur, en ping-pong entre deux textures
 * (voir trailFragmentShader). Indépendante de React : créée par CursorMesh.
 */
export class InkTrail {
  private targets: [WebGLRenderTarget, WebGLRenderTarget];
  private scene = new Scene();
  private camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private material: ShaderMaterial;
  private geometry = new PlaneGeometry(1, 1);

  constructor(width: number, height: number, radius: number) {
    const w = Math.max(1, Math.round(width * SCALE));
    const h = Math.max(1, Math.round(height * SCALE));
    const options = {
      type: HalfFloatType,
      format: RGBAFormat,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      wrapS: ClampToEdgeWrapping,
      wrapT: ClampToEdgeWrapping,
      depthBuffer: false,
    };
    this.targets = [new WebGLRenderTarget(w, h, options), new WebGLRenderTarget(w, h, options)];
    this.material = new ShaderMaterial({
      vertexShader: cursorVertexShader,
      fragmentShader: trailFragmentShader,
      uniforms: {
        uPrev: { value: null },
        uTexel: { value: new Vector2(1 / w, 1 / h) },
        uRes: { value: new Vector2(width, height) },
        uFrom: { value: new Vector2() },
        uTo: { value: new Vector2() },
        uRadius: { value: radius },
        uDecay: { value: 1 },
        uActive: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
    });
    const quad = new Mesh(this.geometry, this.material);
    quad.frustumCulled = false;
    this.scene.add(quad);
  }

  get texture() {
    return this.targets[0].texture;
  }

  /** Avance d'une image : estompe la trace et tamponne le segment from → to (px CSS). */
  step(
    renderer: WebGLRenderer,
    dt: number,
    from: { x: number; y: number },
    to: { x: number; y: number },
    active: boolean,
  ) {
    const u = this.material.uniforms;
    u.uPrev.value = this.targets[0].texture;
    u.uFrom.value.set(from.x, from.y);
    u.uTo.value.set(to.x, to.y);
    u.uDecay.value = Math.exp(-Math.min(dt, 1 / 20) / TRAIL_LIFETIME);
    u.uActive.value = active ? 1 : 0;

    const previous = renderer.getRenderTarget();
    const autoClear = renderer.autoClear;
    renderer.autoClear = false;
    renderer.setRenderTarget(this.targets[1]);
    renderer.render(this.scene, this.camera);
    renderer.setRenderTarget(previous);
    renderer.autoClear = autoClear;

    this.targets.reverse();
  }

  dispose() {
    this.targets.forEach((target) => target.dispose());
    this.material.dispose();
    this.geometry.dispose();
  }
}
