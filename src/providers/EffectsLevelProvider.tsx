"use client";

import { createContext, useSyncExternalStore, type ReactNode } from "react";

import { isEffectsLevel, type EffectsLevel } from "@/lib/effectsLevel";

/** null tant que le client n'a pas hydraté (rendu serveur). */
export const EffectsLevelContext = createContext<EffectsLevel | null>(null);

function readLevel(): EffectsLevel {
  const value = document.documentElement.dataset.effects;
  return isEffectsLevel(value) ? value : "static";
}

function subscribe(onChange: () => void) {
  const html = document.documentElement;
  const observer = new MutationObserver(onChange);
  observer.observe(html, { attributes: true, attributeFilter: ["data-effects"] });

  // Si l'utilisateur active « réduire les animations » en cours de visite
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const onMotionChange = () => {
    if (reducedMotion.matches) html.dataset.effects = "static";
  };
  reducedMotion.addEventListener("change", onMotionChange);

  return () => {
    observer.disconnect();
    reducedMotion.removeEventListener("change", onMotionChange);
  };
}

export function EffectsLevelProvider({ children }: { children: ReactNode }) {
  const level = useSyncExternalStore(subscribe, readLevel, () => null);
  return <EffectsLevelContext.Provider value={level}>{children}</EffectsLevelContext.Provider>;
}
