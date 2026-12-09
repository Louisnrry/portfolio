import { Vector3, Vector4, type WebGLRenderer } from "three";

import { depthsScene } from "@/lib/depths";

/** Uniforms du cadre de la scène (src/shaders/frame.ts), communs à la montagne et aux flocons. */
export function frameUniforms() {
  return {
    uFrame: { value: new Vector3(0, 0, 1) },
    uClip: { value: new Vector4(0, 0, 0, 0) },
    uPixelRatio: { value: 1 },
  };
}

type FrameUniforms = ReturnType<typeof frameUniforms>;

/** Recopie le cadre courant (calculé par MountainView) dans les uniforms d'un matériau. */
export function updateFrameUniforms(u: FrameUniforms, gl: WebGLRenderer) {
  const { frame, clip } = depthsScene;
  u.uFrame.value.set(frame.x, frame.y, frame.scale);
  u.uClip.value.set(clip.x, clip.y, clip.radius, clip.on);
  u.uPixelRatio.value = gl.getPixelRatio();
}
