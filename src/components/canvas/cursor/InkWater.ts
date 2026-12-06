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

import { waterFragmentShader, waterVertexShader } from "@/shaders/water";

/** Résolution du champ : pleine résolution (px CSS), pour que les coupures fines restent nettes. */
const SCALE = 1;
/** Temps de résorption (s) : la coupure se referme en ~1 s, l'encre repoussée revient un peu avant. */
const CUT_LIFETIME = 0.85;
const PUSH_LIFETIME = 0.6;
/** Vitesse du geste (px/s) en dessous de laquelle l'encre ne fait que s'écarter, et à partir de laquelle la coupure est maximale. */
const SPEED_MIN = 150;
const SPEED_MAX = 1400;

/**
 * Champ « encre dans l'eau » partagé (voir shaders/water.ts), en ping-pong entre deux
 * textures, en coordonnées d'écran. Piloté par le curseur d'encre (CursorMesh).
 */
export class InkWater {
  private targets: [WebGLRenderTarget, WebGLRenderTarget];
  private scene = new Scene();
  private camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private material: ShaderMaterial;
  private geometry = new PlaneGeometry(1, 1);
  private strength = 0;

  constructor(width: number, height: number) {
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
      vertexShader: waterVertexShader,
      fragmentShader: waterFragmentShader,
      uniforms: {
        uPrev: { value: null },
        uTexel: { value: new Vector2(1 / w, 1 / h) },
        uRes: { value: new Vector2(width, height) },
        uFrom: { value: new Vector2() },
        uTo: { value: new Vector2() },
        uStrength: { value: 0 },
        uActive: { value: 0 },
        uDecayCut: { value: 1 },
        uDecayPush: { value: 1 },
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

  /** Avance d'une image ; from / to en px CSS (origine en bas à gauche). */
  step(
    renderer: WebGLRenderer,
    delta: number,
    from: { x: number; y: number },
    to: { x: number; y: number },
    active: boolean,
  ) {
    const dt = Math.min(Math.max(delta, 1e-3), 1 / 20);
    const speed = Math.hypot(to.x - from.x, to.y - from.y) / dt;
    const target = Math.min(1, Math.max(0, (speed - SPEED_MIN) / (SPEED_MAX - SPEED_MIN)));
    // Lissage : un geste qui accélère ouvre l'encre progressivement
    this.strength += (target - this.strength) * 0.5;

    const u = this.material.uniforms;
    u.uPrev.value = this.targets[0].texture;
    u.uFrom.value.set(from.x, from.y);
    u.uTo.value.set(to.x, to.y);
    u.uStrength.value = this.strength;
    u.uActive.value = active ? 1 : 0;
    u.uDecayCut.value = Math.exp(-dt / CUT_LIFETIME);
    u.uDecayPush.value = Math.exp(-dt / PUSH_LIFETIME);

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
