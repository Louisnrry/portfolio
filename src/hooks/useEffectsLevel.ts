"use client";

import { useContext } from "react";

import { EffectsLevelContext } from "@/providers/EffectsLevelProvider";

/**
 * Niveau d'effets courant : "full" | "lite" | "static",
 * ou null pendant le rendu serveur et avant l'hydratation.
 */
export function useEffectsLevel() {
  return useContext(EffectsLevelContext);
}
