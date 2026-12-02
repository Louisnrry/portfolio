"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, type CSSProperties } from "react";

import flower from "@/data/flower.json";
import { site } from "@/data/site";
import { useEffectsLevel } from "@/hooks/useEffectsLevel";
import { FLOWER_DRAWN, INTRO_RESET, introEvents, nameReveal } from "@/lib/intro";
import { gsap, useGSAP } from "@/lib/gsap";
import { durations } from "@/lib/tokens";

import { HeroFlower } from "./HeroFlower";

const NameView = dynamic(() => import("@/components/canvas/name/NameView"), { ssr: false });

const FLOWER_COUNT = 2;
/** Hauteur max d'une fleur ; la largeur suit les proportions du dessin. */
const FLOWER_MAX_HEIGHT = "78svh";
/** Si une fleur ne signale jamais sa fin (texture en échec…), on ouvre quand même. */
const SAFETY_DELAY = durations.draw + 4;

/**
 * Accueil : deux fleurs collées (l'originale et son miroir) se dessinent,
 * puis s'écartent et laissent apparaître « Louis Nourry » écrit à l'encre.
 * Le nom est un vrai <h1> ; en Complet / Allégé il est redessiné en WebGL (NameView).
 */
export function Hero() {
  const level = useEffectsLevel();
  const animated = level === "full" || level === "lite";
  const stageRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLHeadingElement>(null);

  // Largeur réelle du nom → écartement exact des fleurs (tous niveaux)
  useEffect(() => {
    const stage = stageRef.current;
    const name = nameRef.current;
    if (!stage || !name) return;
    const update = () => stage.style.setProperty("--name-w", `${name.offsetWidth}px`);
    const observer = new ResizeObserver(update);
    observer.observe(name);
    document.fonts?.ready.then(update);
    return () => observer.disconnect();
  }, []);

  // Écartement des fleurs puis écriture du nom, quand les deux fleurs sont dessinées
  useGSAP(
    () => {
      if (!animated || !stageRef.current) return;
      nameReveal.value = 0;
      const timeline = gsap
        .timeline({ paused: true })
        .to(stageRef.current, { "--parted": 1, duration: durations.part, ease: "power3.inOut" })
        .to(
          nameReveal,
          { value: 1, duration: durations.nameWrite, ease: "power1.inOut" },
          durations.part * 0.45,
        );

      let drawn = 0;
      const open = () => {
        if (timeline.progress() === 0 && !timeline.isActive()) timeline.play(0);
      };
      const onDrawn = () => {
        drawn += 1;
        if (drawn >= FLOWER_COUNT) open();
      };
      const onReset = () => {
        drawn = 0;
        timeline.pause(0);
      };
      const safety = gsap.delayedCall(SAFETY_DELAY, open);

      introEvents.addEventListener(FLOWER_DRAWN, onDrawn);
      introEvents.addEventListener(INTRO_RESET, onReset);
      return () => {
        safety.kill();
        introEvents.removeEventListener(FLOWER_DRAWN, onDrawn);
        introEvents.removeEventListener(INTRO_RESET, onReset);
      };
    },
    { dependencies: [animated] },
  );

  const flowerWidth = `min(46vw, calc(${FLOWER_MAX_HEIGHT} * ${flower.width} / ${flower.height}))`;

  return (
    <section
      aria-labelledby="hero-title"
      className="relative grid min-h-svh place-items-center overflow-hidden"
    >
      <div
        ref={stageRef}
        className="hero-stage relative flex items-center justify-center font-sf text-[clamp(3.5rem,12vw,11rem)]"
        // Marge transparente autour du dessin : on la compense pour que les fleurs se touchent
        style={{ "--glue": `${(flower.margin / flower.width) * 100}%` } as CSSProperties}
      >
        <div className="hero-flower-left" style={{ width: flowerWidth }}>
          <HeroFlower maxHeight={FLOWER_MAX_HEIGHT} />
        </div>
        <div className="hero-flower-right" style={{ width: flowerWidth }}>
          <HeroFlower maxHeight={FLOWER_MAX_HEIGHT} mirrored />
        </div>

        <div className="absolute inset-0 grid place-items-center">
          <div className="relative">
            <h1
              id="hero-title"
              ref={nameRef}
              // Maquette Figma : très gras, lettres qui se touchent, « Nourry » collé sous « Louis »
              className="hero-name text-left leading-[0.68] font-extrabold tracking-[-0.08em] whitespace-nowrap"
            >
              {site.name.split(" ").map((line, i) => (
                <span key={line} data-line className="block">
                  {i > 0 && " "}
                  {line}
                </span>
              ))}
            </h1>
            {animated && (
              <NameView
                textRef={nameRef}
                interactive={level === "full"}
                className="absolute -inset-x-[0.6em] -inset-y-[0.45em]"
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
