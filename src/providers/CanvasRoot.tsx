"use client";

import dynamic from "next/dynamic";

import { useEffectsLevel } from "@/hooks/useEffectsLevel";

// Three.js n'est chargé qu'après l'affichage du contenu, et jamais en niveau Statique.
const GlobalCanvas = dynamic(() => import("@/components/canvas/GlobalCanvas"), { ssr: false });
// Curseur d'encre : niveau Complet uniquement (desktop, souris)
const CursorView = dynamic(() => import("@/components/canvas/cursor/CursorView"), { ssr: false });

export function CanvasRoot() {
  const level = useEffectsLevel();
  if (level !== "full" && level !== "lite") return null;
  return (
    <>
      <GlobalCanvas level={level} />
      {level === "full" && <CursorView />}
    </>
  );
}
