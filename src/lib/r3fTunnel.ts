import tunnel from "tunnel-rat";

/**
 * Tunnel vers le canvas WebGL global : tout ce qui est rendu dans <r3f.In>
 * (n'importe où dans la page) est dessiné dans <r3f.Out> (dans le <Canvas>).
 */
export const r3f = tunnel();
