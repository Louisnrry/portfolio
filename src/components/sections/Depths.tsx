"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useRef } from "react";

import { useEffectsLevel } from "@/hooks/useEffectsLevel";
import { depthsScene } from "@/lib/depths";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

const MountainView = dynamic(() => import("@/components/canvas/mountain/MountainView"), {
  ssr: false,
});

/** La montagne s'éclaire une fois arrivé dans le noir (s). */
const REVEAL_DURATION = 2.6;
/** Elle s'éteint vite si l'on remonte vers l'accueil (s). */
const HIDE_DURATION = 0.5;

/**
 * Section noire où l'on arrive après la plongée dans le point du « i » (Hero).
 * Même noir que l'encre du nom : le raccord avec la fin du zoom est invisible.
 *
 * Une montagne immobile s'y tient, avec quelques flocons :
 * - Complet / Allégé : 3D dans le canvas global (MountainView), fixe à l'écran pendant
 *   toute la section. Elle est déjà là, très sombre, dès la fin de la plongée, puis s'éclaire ;
 * - Statique et sans JS : le rendu Blender en image, sans flocons.
 */
export function Depths() {
  const level = useEffectsLevel();
  const animated = level === "full" || level === "lite";
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!animated || !section) return;
      let tween: gsap.core.Tween | undefined;

      const show = () => {
        depthsScene.shown = true;
        tween?.kill();
        tween = gsap.to(depthsScene, {
          reveal: 1,
          duration: REVEAL_DURATION,
          ease: "power2.inOut",
        });
      };
      const hide = () => {
        tween?.kill();
        tween = gsap.to(depthsScene, {
          reveal: 0,
          duration: HIDE_DURATION,
          ease: "power2.out",
          onComplete: () => {
            depthsScene.shown = false;
          },
        });
      };

      // Dès que la section touche l'écran (fin de la plongée, écran encore tout noir)
      const trigger = ScrollTrigger.create({
        trigger: section,
        start: "top bottom",
        end: "bottom top",
        // Calculé après l'épinglage de l'accueil, qui décale cette section de 220 %
        refreshPriority: -1,
        onToggle: (self) => (self.isActive ? show() : hide()),
      });
      if (trigger.isActive) show();

      return () => {
        tween?.kill();
        depthsScene.shown = false;
        depthsScene.reveal = 0;
      };
    },
    { dependencies: [animated] },
  );

  return (
    <section
      ref={sectionRef}
      aria-label="Suite"
      className="relative min-h-svh overflow-hidden bg-ink text-paper"
    >
      {/* Statique et sans JS : le rendu Blender, à fond perdu */}
      <Image
        src="/mountain/mountain.webp"
        alt=""
        aria-hidden="true"
        fill
        sizes="100vw"
        className="effects-static-only pointer-events-none origin-[50%_15%] scale-110 object-cover"
      />
      {animated && (
        <MountainView
          level={level}
          className="effects-animated-only pointer-events-none fixed inset-0"
        />
      )}
      {/* TODO(contenu) : ce qui apparaît dans le noir (manifeste, projets…) */}
    </section>
  );
}
