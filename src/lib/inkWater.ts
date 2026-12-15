import type { Texture } from "three";

/**
 * Champ « encre dans l'eau » partagé entre les scènes du canvas global :
 * écrit par le curseur d'encre (CursorMesh), lu par les shaders d'encre
 * (nom, fleurs, textes) via useInkWater. null tant qu'il n'y a pas de curseur d'encre
 * (niveaux Allégé et Statique) : l'encre ne réagit alors pas.
 */
export const inkWater: { texture: Texture | null } = { texture: null };
