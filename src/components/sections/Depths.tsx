"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useRef } from "react";

import { useEffectsLevel } from "@/hooks/useEffectsLevel";
import { depthsScene } from "@/lib/depths";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";

const MountainView = dynamic(() => import("@/components/canvas/mountain/MountainView"), {
  ssr: false,
});

/**
 * Section noire où l'on arrive après la plongée dans le point du « i » (Hero).
 * Même noir que l'encre du nom : le raccord avec la fin du zoom est invisible.
 *
 * Une montagne s'y tient, avec quelques flocons :
 * - Complet / Allégé : 3D dans le canvas global (MountainView), fixe à l'écran pendant
 *   toute la section. Elle apparaît déjà pendant la plongée, toute petite dans le point
 *   du « i », assombrie, et s'éclaire une fois dans le noir ;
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
      // Section à l'écran : la montagne quitte le point du « i » et occupe tout l'écran
      const trigger = ScrollTrigger.create({
        trigger: section,
        start: "top bottom",
        end: "bottom top",
        // Calculé après l'épinglage de l'accueil, qui décale cette section de 220 %
        refreshPriority: -1,
        onToggle: (self) => {
          depthsScene.inDepths = self.isActive;
        },
      });
      depthsScene.inDepths = trigger.isActive;
      return () => {
        depthsScene.inDepths = false;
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
