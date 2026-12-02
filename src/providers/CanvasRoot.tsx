"use client";

import dynamic from "next/dynamic";

import { useEffectsLevel } from "@/hooks/useEffectsLevel";

// Three.js n'est chargé qu'après l'affichage du contenu, et jamais en niveau Statique.
const GlobalCanvas = dynamic(() => import("@/components/canvas/GlobalCanvas"), { ssr: false });

export function CanvasRoot() {
  const level = useEffectsLevel();
  if (level !== "full" && level !== "lite") return null;
  return <GlobalCanvas level={level} />;
}
