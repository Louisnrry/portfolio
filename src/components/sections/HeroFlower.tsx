"use client";

import dynamic from "next/dynamic";
import Image from "next/image";

import flower from "@/data/flower.json";
import { useEffectsLevel } from "@/hooks/useEffectsLevel";
import { cn } from "@/lib/utils";

const FlowerView = dynamic(() => import("@/components/canvas/flower/FlowerView"), {
  ssr: false,
});

type Props = {
  className?: string;
};

/**
 * Fleur décorative du hero.
 * - Complet / Allégé : floraison animée dans le canvas WebGL global.
 * - Statique ou sans JavaScript : le dessin final, en image fixe.
 */
export function HeroFlower({ className }: Props) {
  const level = useEffectsLevel();
  const animated = level === "full" || level === "lite";

  return (
    <div
      aria-hidden="true"
      className={cn("relative", className)}
      style={{ aspectRatio: `${flower.width} / ${flower.height}` }}
    >
      <Image
        src="/flower/ink.png"
        alt=""
        width={flower.width}
        height={flower.height}
        loading="eager"
        className="effects-static-only size-full object-contain"
      />
      {animated && (
        <FlowerView lite={level === "lite"} className="effects-animated-only absolute inset-0" />
      )}
    </div>
  );
}
