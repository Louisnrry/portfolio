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
import {
  isScrollLocked,
  isScrollLockToTop,
  onScrollLockChange,
  scrollLockAt,
  swallowWheel,
} from "@/lib/scrollLock";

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
 * Applique aussi le blocage demandé via lib/scrollLock (retour en haut, sur place ou à une
 * position donnée, puis scroll bloqué).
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
      // Fin d'élan coupée par un frein (brakeScroll) : l'événement est ignoré, et le
      // scroll natif aussi
      virtualScroll: ({ deltaX, deltaY, event }) => {
        if (event.type !== "wheel" || !swallowWheel(deltaY || deltaX)) return true;
        if (event.cancelable) event.preventDefault();
        return false;
      },
    });
    const onTick = (time: number) => lenis.raf(time * 1000);

    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);
    lenisRef.current = lenis;

    const syncLock = () => {
      if (isScrollLocked()) {
        const at = isScrollLockToTop() ? 0 : scrollLockAt();
        if (at !== null) lenis.scrollTo(at, { immediate: true, force: true });
        lenis.stop();
      } else {
        lenis.start();
      }
    };
    syncLock();
    const offLock = onScrollLockChange(syncLock);

    return () => {
      offLock();
      gsap.ticker.remove(onTick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [level]);

  return <LenisContext.Provider value={lenisRef}>{children}</LenisContext.Provider>;
}
