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

import { fluidFragmentShader, fluidVertexShader } from "@/shaders/fluid";

/** Résolution horizontale de la simulation (la hauteur suit les proportions de la zone). */
const SIM_WIDTH = 256;

/**
 * Simulation de fluide sur GPU (voir shaders/fluid.ts), en ping-pong entre deux
 * textures. Indépendante de React : créée et détruite par NameMesh.
 */
export class InkFluid {
  private targets: [WebGLRenderTarget, WebGLRenderTarget];
  private scene = new Scene();
  private camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private material: ShaderMaterial;
  private geometry = new PlaneGeometry(1, 1);

  constructor(aspect: number) {
    const width = SIM_WIDTH;
    const height = Math.max(16, Math.round(SIM_WIDTH / aspect));
    const options = {
      type: HalfFloatType,
      format: RGBAFormat,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      wrapS: ClampToEdgeWrapping,
      wrapT: ClampToEdgeWrapping,
      depthBuffer: false,
    };
    this.targets = [
      new WebGLRenderTarget(width, height, options),
      new WebGLRenderTarget(width, height, options),
    ];
    this.material = new ShaderMaterial({
      vertexShader: fluidVertexShader,
      fragmentShader: fluidFragmentShader,
      uniforms: {
        uPrev: { value: null },
        uTexel: { value: new Vector2(1 / width, 1 / height) },
        uAspect: { value: aspect },
        uDt: { value: 0 },
        uPointer: { value: new Vector2() },
        uVelocity: { value: new Vector2() },
        uActive: { value: 0 },
        uRadius: { value: 0.06 }, // rayon d'injection, en part de la hauteur de la zone
      },
      depthTest: false,
      depthWrite: false,
    });
    const quad = new Mesh(this.geometry, this.material);
    quad.frustumCulled = false;
    this.scene.add(quad);
  }

  /** État courant du fluide (rg : vitesse, b : densité). */
  get texture() {
    return this.targets[0].texture;
  }

  /**
   * Avance la simulation d'un pas.
   * pointer / velocity en UV de la zone ; active = curseur présent sur la zone.
   */
  step(
    renderer: WebGLRenderer,
    dt: number,
    pointer: { x: number; y: number },
    velocity: { x: number; y: number },
    active: boolean,
  ) {
    const u = this.material.uniforms;
    u.uPrev.value = this.targets[0].texture;
    u.uDt.value = Math.min(dt, 1 / 30);
    u.uPointer.value.set(pointer.x, pointer.y);
    u.uVelocity.value.set(velocity.x, velocity.y);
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
