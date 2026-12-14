"use client";

import clsx from "clsx";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useRef } from "react";

import { skills } from "@/data/skills";
import { useEffectsLevel } from "@/hooks/useEffectsLevel";
import { depthsScene } from "@/lib/depths";
import { FLIGHT_SCROLL } from "@/lib/flight";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { brakeScroll } from "@/lib/scrollLock";
import { arrivalOf, PATCHES, TOUR_LENGTH, TOUR_START, tourState } from "@/lib/skillsTour";
import { durations } from "@/lib/tokens";

const MountainView = dynamic(() => import("@/components/canvas/mountain/MountainView"), {
  ssr: false,
});

/** Longueur de scroll d'une étape du parcours (un patch), en % de hauteur d'écran. */
const SCROLL_PER_PATCH = 180;
/** Longueur de scroll du parcours des compétences, en % de hauteur d'écran. */
const TOUR_SCROLL = (TOUR_LENGTH - TOUR_START) * SCROLL_PER_PATCH;
/** Scène épinglée : parcours des compétences, puis descente en parapente. */
const PIN_SCROLL = TOUR_SCROLL + FLIGHT_SCROLL;
/** La page n'est écrite qu'une fois la caméra posée sur le patch (écran entièrement blanc). */
const WRITE_AT = 0.999;

/**
 * Section noire où l'on arrive après la plongée dans le point du « i » (Hero).
 * Même noir que l'encre du nom : le raccord avec la fin du zoom est invisible.
 *
 * Une montagne s'y tient, avec quelques flocons :
 * - Complet / Allégé : 3D dans le canvas global (MountainView), fixe à l'écran pendant
 *   toute la section. Elle apparaît déjà pendant la plongée, toute petite dans le point
 *   du « i », assombrie, et s'éclaire une fois dans le noir. Puis, au scroll, la caméra
 *   plonge tour à tour dans 5 patchs de neige : chacun devient une page blanche où une
 *   compétence s'écrit à l'encre (src/lib/skillsTour.ts). Enfin, la caméra monte au
 *   sommet et dévale la montagne comme en parapente, jusque dans les nuages, qui
 *   deviennent une page blanche (src/lib/flight.ts) ;
 * - Statique et sans JS : le rendu Blender en image, sans flocons, puis les compétences
 *   sur des pages blanches à la suite, et la vue depuis le sommet.
 *
 * Les compétences sont de vrais <article> : en Complet / Allégé leur texte est
 * transparent (mise en page et lecteurs d'écran) et redessiné en WebGL.
 */
export function Depths() {
  const level = useEffectsLevel();
  const animated = level === "full" || level === "lite";
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const pagesRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const section = sectionRef.current;
      const stage = stageRef.current;
      if (!animated || !section || !stage) return;
      const { tour, flight } = depthsScene;
      // Position précédente du parcours et frein en cours
      let previous = 0;
      let releaseBrake = () => {};
      // Arrivée sur une page blanche en descendant (même d'un seul bond, avec un gros coup de
      // scroll) : on coupe l'élan et on se cale sur la page, pour ne pas traverser la compétence.
      // Renvoie la position du parcours à afficher (la page, si l'on a freiné).
      const brakeOnArrival = (self: ScrollTrigger, s: number) => {
        const k = PATCHES.findIndex((_, i) => previous < arrivalOf(i) && arrivalOf(i) <= s);
        if (k < 0) return s;
        const scrolled = (arrivalOf(k) - TOUR_START) * SCROLL_PER_PATCH;
        releaseBrake = brakeScroll(self.start + (scrolled / PIN_SCROLL) * (self.end - self.start));
        return arrivalOf(k);
      };
      // Parcours des compétences puis descente : la scène est épinglée, le scroll pilote la caméra
      const update = (progress: number, self?: ScrollTrigger) => {
        let scrolled = progress * PIN_SCROLL;
        let s = Math.min(TOUR_START + scrolled / SCROLL_PER_PATCH, TOUR_LENGTH);
        const braked = self ? brakeOnArrival(self, s) : s;
        if (braked !== s) {
          s = braked;
          scrolled = (s - TOUR_START) * SCROLL_PER_PATCH;
        }
        previous = s;
        Object.assign(tour, { s }, tourState(s));
        flight.f = Math.min(1, Math.max(0, (scrolled - TOUR_SCROLL) / FLIGHT_SCROLL));
        // Arrivé sur la page blanche : le texte s'écrit (une fois pour toutes)
        const page = tour.reveal[tour.active];
        if (page && tour.dive >= WRITE_AT && !page.started) {
          page.started = true;
          gsap.to(page, { value: 1, duration: durations.pageWrite, ease: "power1.inOut" });
        }
      };
      const tourTrigger = ScrollTrigger.create({
        trigger: stage,
        start: "top top",
        end: `+=${PIN_SCROLL}%`,
        pin: true,
        scrub: true,
        // Calculé après l'épinglage de l'accueil : la section le chevauche d'un écran
        // (-mt-[100svh]), l'épinglage commence donc dès la fin de la plongée
        refreshPriority: -1,
        onUpdate: (self) => update(self.progress, self),
        onRefresh: (self) => update(self.progress),
      });
      update(tourTrigger.progress);

      // Fin de la plongée : la montagne quitte le point du « i » et occupe tout l'écran
      const trigger = ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: "bottom top",
        refreshPriority: -2,
        onToggle: (self) => {
          depthsScene.inDepths = self.isActive;
        },
      });
      depthsScene.inDepths = trigger.isActive;
      return () => {
        releaseBrake();
        depthsScene.inDepths = false;
        Object.assign(tour, { s: 0 }, tourState(0));
        flight.f = 0;
      };
    },
    { dependencies: [animated] },
  );

  const pages = skills.map((skill, i) => (
    <article
      key={skill.title}
      data-skill-page
      aria-labelledby={`skill-${i}`}
      className={clsx(
        "flex flex-col justify-center px-[8vw]",
        animated
          ? "absolute inset-0 text-transparent select-none"
          : "relative min-h-svh bg-paper py-24 text-ink",
      )}
    >
      <p aria-hidden="true" className="font-sf text-sm font-bold tracking-[0.2em]">
        {String(i + 1).padStart(2, "0")}
      </p>
      <h3
        id={`skill-${i}`}
        className="mt-4 font-sf text-[clamp(2.75rem,8vw,7.5rem)] leading-[0.85] font-extrabold tracking-[-0.06em]"
      >
        {skill.title}
      </h3>
      <p className="mt-8 max-w-[42ch] text-[clamp(1rem,1.5vw,1.375rem)] leading-[1.5]">
        {skill.body}
      </p>
    </article>
  ));

  return (
    <section
      ref={sectionRef}
      aria-labelledby="skills-title"
      // Complet / Allégé : la section glisse sous l'accueil épinglé (qui reste au-dessus),
      // pour que la montagne s'anime dès la fin de la plongée, sans un écran de scroll vide
      className={clsx("relative bg-ink text-paper", animated && "-mt-[100svh]")}
    >
      <h2 id="skills-title" className="sr-only">
        Compétences
      </h2>
      <div ref={stageRef} className="relative h-svh overflow-hidden">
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
          /* Mise en page des compétences : redessinées à l'encre sur la neige (WebGL) */
          <div ref={pagesRef} className="absolute inset-0">
            {pages}
          </div>
        )}
      </div>
      {/* Hors de la scène épinglée : un parent transformé par l'épinglage casserait le
          `fixed`, et la montagne ne serait plus à l'écran pendant la plongée (Hero) */}
      {animated && (
        <MountainView
          level={level}
          pagesRef={pagesRef}
          className="effects-animated-only pointer-events-none fixed inset-0"
        />
      )}
      {/* Statique et sans JS : une page blanche par compétence, puis la vue depuis le
          sommet (la descente en parapente n'est jouée qu'en Complet / Allégé) */}
      {!animated && pages}
      {!animated && (
        <div className="relative h-svh">
          <Image
            src="/mountain/summit.webp"
            alt=""
            aria-hidden="true"
            fill
            sizes="100vw"
            className="pointer-events-none object-cover"
          />
        </div>
      )}
    </section>
  );
}
