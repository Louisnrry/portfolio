"use client";

import Lenis from "lenis";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
  type RefObject,
} from "react";

import { useEffectsLevel } from "@/hooks/useEffectsLevel";
import { gsap, ScrollTrigger } from "@/lib/gsap";

const LenisContext = createContext<RefObject<Lenis | null> | null>(null);

/**
 * Référence vers l'instance Lenis (current = null en niveau Statique).
 * Utiliser lenisRef.current?.scrollTo pour les ancres et le menu.
 */
export function useLenis() {
  const ref = useContext(LenisContext);
  if (!ref) throw new Error("useLenis doit être utilisé sous <SmoothScroll>");
  return ref;
}

/**
 * Seul point de configuration du scroll (docs/10-scroll.md) :
 * Lenis est piloté par le ticker de GSAP et met à jour ScrollTrigger à chaque frame.
 * En niveau Statique (prefers-reduced-motion), scroll natif.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const level = useEffectsLevel();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (level === null || level === "static") return;

    const lenis = new Lenis({
      autoRaf: false,
      gestureOrientation: "both",
      syncTouch: false, // scroll natif au doigt
      anchors: true,
    });
    const onTick = (time: number) => lenis.raf(time * 1000);

    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);
    lenisRef.current = lenis;

    return () => {
      gsap.ticker.remove(onTick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [level]);

  return <LenisContext.Provider value={lenisRef}>{children}</LenisContext.Provider>;
}
