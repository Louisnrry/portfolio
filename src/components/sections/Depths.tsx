"use client";

import clsx from "clsx";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useRef } from "react";

import { About } from "@/components/sections/About";
import { Projects } from "@/components/sections/Projects";
import { SkillText } from "@/components/sections/SkillText";
import { SiteNav } from "@/components/ui/SiteNav";
import { skills } from "@/data/skills";
import { useEffectsLevel } from "@/hooks/useEffectsLevel";
import {
  ABOUT_PHRASES,
  ABOUT_SCROLL,
  isPhraseReached,
  LAST_PHRASE,
  phrasePosition,
} from "@/lib/aboutTrack";
import { depthsScene } from "@/lib/depths";
import { ASCENT_LEAVE, ASCENT_PAGE_AT, ASCENT_SCROLL, FLIGHT_SCROLL, PAGE_AT } from "@/lib/flight";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import type { ProjectSummary } from "@/lib/projectSchema";
import {
  CONTACT_HASH,
  landingHash,
  onStepRequest,
  PROJECTS_HASH,
  SKILLS_HASH,
  type LandingHash,
} from "@/lib/landing";
import { brakeScroll } from "@/lib/scrollLock";
import { arrivalOf, PATCHES, TOUR_LENGTH, TOUR_START, tourState } from "@/lib/skillsTour";
import { durations } from "@/lib/tokens";
import { useLenis } from "@/providers/SmoothScroll";

const MountainView = dynamic(() => import("@/components/canvas/mountain/MountainView"), {
  ssr: false,
});

/** Longueur de scroll d'une étape du parcours (un patch), en % de hauteur d'écran. */
const SCROLL_PER_PATCH = 180;
/** Longueur de scroll du parcours des compétences, en % de hauteur d'écran. */
const TOUR_SCROLL = (TOUR_LENGTH - TOUR_START) * SCROLL_PER_PATCH;
/** Scène épinglée : compétences, descente en parapente, remontée, puis phrases d'« À propos ». */
const PIN_SCROLL = TOUR_SCROLL + FLIGHT_SCROLL + ASCENT_SCROLL + ABOUT_SCROLL;
/**
 * Position de la page « Projets » (dans le nuage) dans la scène épinglée, même unité. Un
 * cheveu après PAGE_AT : sans marge, un arrondi laisserait l'arrêt juste avant la page.
 */
const PROJECTS_SCROLL = TOUR_SCROLL + (PAGE_AT + 0.0005) * FLIGHT_SCROLL;
/** Position de la dernière page blanche, au sommet, même unité. */
const SUMMIT_SCROLL = TOUR_SCROLL + FLIGHT_SCROLL + (ASCENT_PAGE_AT + 0.0005) * ASCENT_SCROLL;
/** Pages blanches où l'élan du scroll est coupé, en descendant. */
const STOPS = [
  ...PATCHES.map((_, i) => (arrivalOf(i) - TOUR_START) * SCROLL_PER_PATCH),
  PROJECTS_SCROLL,
  SUMMIT_SCROLL,
];
/** Où mène chaque adresse d'étape (src/lib/landing.ts), même unité, et le titre qui s'y trouve. */
const STEPS: Record<LandingHash, { scroll: number; titleId: string }> = {
  [SKILLS_HASH]: { scroll: STOPS[0], titleId: "skill-0" },
  [PROJECTS_HASH]: { scroll: PROJECTS_SCROLL, titleId: "projects-title" },
  [CONTACT_HASH]: { scroll: PIN_SCROLL, titleId: "about-title" },
};
/** La page n'est écrite qu'une fois la caméra posée sur le patch (écran entièrement blanc). */
const WRITE_AT = 0.999;

/**
 * Écriture à l'encre de textes HTML et de filets ([data-ink-line]), dans l'ordre donné,
 * à vitesse régulière. En pause au départ.
 */
function inkWriting(elements: Iterable<HTMLElement>, duration: number) {
  const writing = gsap.timeline({ paused: true });
  for (const element of elements) {
    if (element.hasAttribute("data-ink-line")) {
      writing.from(element, { scaleX: 0, duration: 0.6, ease: "power2.out" }, ">-0.3");
      continue;
    }
    element.classList.add("ink-writing");
    writing.fromTo(
      element,
      { maskPosition: "500% 0" },
      {
        maskPosition: "0% 0",
        duration: 0.5,
        ease: "power1.inOut",
        clearProps: "maskPosition",
        // Une fois écrit, plus de masque : il rognerait le contour du focus
        onComplete: () => element.classList.remove("ink-writing"),
      },
      ">-0.2",
    );
  }
  return writing.duration(duration);
}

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
 *   deviennent une page blanche (src/lib/flight.ts) où s'écrivent les projets. Elle
 *   repart alors du fond de la vallée, sous les nuages, et remonte le même couloir jusqu'au
 *   sommet, caché dans le nuage : dernière page blanche, « À propos », dont les phrases
 *   défilent latéralement (src/lib/aboutTrack.ts) ;
 * - Statique et sans JS : le rendu Blender en image, sans flocons, puis les compétences
 *   sur des pages blanches à la suite, la vue depuis le sommet, les projets et « À propos ».
 *
 * Les compétences sont de vrais <article> : en Complet / Allégé leur texte est
 * transparent (mise en page et lecteurs d'écran) et redessiné en WebGL. Les projets et « À propos »
 * restent en HTML : le canvas s'efface pour les laisser voir (MountainView).
 */
type Props = { projects: ProjectSummary[] };

export function Depths({ projects }: Props) {
  const level = useEffectsLevel();
  const animated = level === "full" || level === "lite";
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const pagesRef = useRef<HTMLDivElement>(null);
  const projectsRef = useRef<HTMLDivElement>(null);
  const aboutRef = useRef<HTMLDivElement>(null);
  const lenisRef = useLenis();
  /** Vont directement à une étape (retour depuis une autre page, touche Tab). */
  const goToProjectsRef = useRef(() => {});
  const goToAboutRef = useRef(() => {});
  const goToContactRef = useRef(() => {});

  useGSAP(
    () => {
      const section = sectionRef.current;
      const stage = stageRef.current;
      if (!animated || !section || !stage) return;
      const { tour, flight, ascent } = depthsScene;
      const projectsPage = projectsRef.current;
      const aboutPage = aboutRef.current;
      const within = (page: HTMLElement | null, selector: string) =>
        Array.from(page?.querySelectorAll<HTMLElement>(selector) ?? []);
      // « Projets » : la liste et le menu s'écrivent ensemble
      const projectsNav = within(projectsPage, "nav");
      const projectsWritings = [
        within(projectsPage, "[data-ink-write], [data-ink-line]"),
        projectsNav,
      ].map((elements) => inkWriting(elements, durations.projectsWrite));
      // « À propos » : une écriture par phrase ; le titre s'écrit avec la première
      const aboutTrack = within(aboutPage, "[data-about-track]");
      const aboutStroke = within(aboutPage, "[data-about-stroke]");
      const aboutWritings = within(aboutPage, "[data-about-panel]").map((panel, i) => {
        // La phrase et, pour la dernière, son bouton
        const parts = Array.from(panel.children) as HTMLElement[];
        if (i > 0) return inkWriting(parts, durations.phraseWrite);
        return inkWriting(
          [...within(aboutPage, "[data-about-title]"), ...parts],
          durations.aboutWrite,
        );
      });

      // Le menu s'écrit avec la première phrase, puis reste en place
      const aboutNavWriting = inkWriting(within(aboutPage, "nav"), durations.aboutWrite);

      // Phrase d'« À propos » à l'écran
      let phrase = 0;
      // Position précédente dans la scène épinglée et frein en cours
      let previous = 0;
      let releaseBrake = () => {};
      // Arrondi au pixel supérieur : arrêté juste avant la page, on freinerait deux fois
      const scrollOf = (self: ScrollTrigger, scrolled: number) =>
        Math.ceil(self.start + (scrolled / PIN_SCROLL) * (self.end - self.start));
      // Arrivée sur une page blanche en descendant (même d'un seul bond, avec un gros coup de
      // scroll) : on coupe l'élan et on se cale sur la page, pour ne pas la traverser.
      // Renvoie la position à afficher (la page, si l'on a freiné).
      const brakeOnArrival = (self: ScrollTrigger, scrolled: number) => {
        const stop = STOPS.find((at) => previous < at && at <= scrolled);
        if (stop === undefined) return scrolled;
        releaseBrake = brakeScroll(scrollOf(self, stop));
        return stop;
      };
      // Parcours des compétences puis descente : la scène est épinglée, le scroll pilote la caméra
      const update = (progress: number, self?: ScrollTrigger) => {
        let scrolled = progress * PIN_SCROLL;
        if (self) scrolled = brakeOnArrival(self, scrolled);
        previous = scrolled;
        const s = Math.min(TOUR_START + scrolled / SCROLL_PER_PATCH, TOUR_LENGTH);
        Object.assign(tour, { s }, tourState(s));
        flight.f = Math.min(1, Math.max(0, (scrolled - TOUR_SCROLL) / FLIGHT_SCROLL));
        ascent.a = Math.min(
          1,
          Math.max(0, (scrolled - TOUR_SCROLL - FLIGHT_SCROLL) / ASCENT_SCROLL),
        );
        // On quitte la page « Projets » : le texte s'élève et s'efface, il ne reste que le papier
        const leaving = Math.min(1, ascent.a / (ASCENT_LEAVE * 0.85));
        if (projectsPage?.firstElementChild) {
          gsap.set(projectsPage.firstElementChild, {
            yPercent: -18 * leaving * leaving,
            opacity: 1 - leaving,
          });
          gsap.set(projectsNav, { opacity: 1 - leaving });
        }
        // Arrivé sur la page blanche : le texte s'écrit (une fois pour toutes)
        const page = tour.reveal[tour.active];
        if (page && tour.dive >= WRITE_AT && !page.started) {
          page.started = true;
          gsap.to(page, { value: 1, duration: durations.pageWrite, ease: "power1.inOut" });
        }
        if (scrolled >= PROJECTS_SCROLL) projectsWritings.forEach((item) => item.play());
        // « À propos » : le scroll fait glisser les phrases de droite à gauche, une par écran
        phrase = phrasePosition((scrolled - SUMMIT_SCROLL) / (PIN_SCROLL - SUMMIT_SCROLL));
        gsap.set(aboutTrack, { xPercent: (-100 * phrase) / ABOUT_PHRASES.length });
        gsap.set(aboutStroke, { scaleX: (phrase + 1) / ABOUT_PHRASES.length });
        if (scrolled >= SUMMIT_SCROLL) {
          aboutNavWriting.play();
          aboutWritings.forEach((item, i) => isPhraseReached(i, phrase) && item.play());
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

      let moving = false;
      const goTo = (scrolled: number) => {
        if (moving) return;
        moving = true;
        const focused = document.activeElement;
        ScrollTrigger.refresh();
        // Au retour d'une autre page, Lenis connaît encore la hauteur de celle-ci
        lenisRef.current?.resize();
        // Déjà « passées » : pas de coup de frein sur les pages que l'on saute
        previous = scrolled;
        lenisRef.current?.scrollTo(scrollOf(tourTrigger, scrolled), {
          immediate: true,
          force: true,
        });
        // Le refresh déplace la scène épinglée dans la page : l'élément au focus le perd
        if (focused instanceof HTMLElement && focused !== document.activeElement) {
          focused.focus({ preventScroll: true });
        }
        moving = false;
      };
      goToProjectsRef.current = () => {
        if (flight.f < PAGE_AT || ascent.a > 0) goTo(PROJECTS_SCROLL);
      };
      goToAboutRef.current = () => {
        if (ascent.a < ASCENT_PAGE_AT) goTo(SUMMIT_SCROLL);
      };
      goToContactRef.current = () => {
        if (!isPhraseReached(LAST_PHRASE, phrase)) goTo(PIN_SCROLL);
      };
      // Lenis est créé après cet effet : on attend l'image suivante
      const landing = landingHash();
      const opening = landing ? requestAnimationFrame(() => goTo(STEPS[landing].scroll)) : 0;
      // Page en HTML affichée sans attendre le canvas (les compétences, elles, y sont dessinées)
      const showPage = (step: LandingHash) => {
        const page = {
          [SKILLS_HASH]: null,
          [PROJECTS_HASH]: projectsPage,
          [CONTACT_HASH]: aboutPage,
        };
        page[step]?.style.setProperty("opacity", "1");
      };
      if (landing) showPage(landing);
      // Au retour d'une autre page, les textes sont déjà écrits
      if (landing && landing !== SKILLS_HASH) projectsWritings.forEach((item) => item.progress(1));
      if (landing === CONTACT_HASH) {
        for (const item of [aboutNavWriting, ...aboutWritings]) item.progress(1);
      }
      // Menu de l'arrivée : saut immédiat, et le focus suit (le menu disparaît)
      const offStep = onStepRequest((step) => {
        goTo(STEPS[step].scroll);
        showPage(step);
        const title = document.getElementById(STEPS[step].titleId);
        title?.setAttribute("tabindex", "-1");
        title?.focus({ preventScroll: true });
      });
      return () => {
        offStep();
        cancelAnimationFrame(opening);
        goToProjectsRef.current = () => {};
        goToAboutRef.current = () => {};
        goToContactRef.current = () => {};
        for (const page of [projectsPage, aboutPage])
          page
            ?.querySelectorAll(".ink-writing")
            .forEach((element) => element.classList.remove("ink-writing"));
        releaseBrake();
        depthsScene.inDepths = false;
        Object.assign(tour, { s: 0 }, tourState(0));
        flight.f = 0;
        ascent.a = 0;
        if (projectsPage?.firstElementChild)
          gsap.set(projectsPage.firstElementChild, { clearProps: "transform,opacity" });
        gsap.set(projectsNav, { clearProps: "opacity" });
      };
    },
    { dependencies: [animated] },
  );

  const pages = skills.map((skill, i) => (
    <article
      key={i}
      // Sans épinglage, l'ancre du navigateur suffit
      id={!animated && i === 0 ? SKILLS_HASH.slice(1) : undefined}
      data-skill-page
      aria-labelledby={`skill-${i}`}
      className={clsx(
        "@container flex flex-col justify-center",
        animated
          ? "absolute inset-0 text-transparent select-none"
          : "relative min-h-svh bg-paper py-24 text-ink",
      )}
    >
      <SkillText id={`skill-${i}`} index={i} skill={skill} />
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
      <div ref={stageRef} className="relative h-svh overflow-clip">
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
        {animated && (
          /* Dans le nuage : la page « Projets », découverte par MountainView */
          <section
            ref={projectsRef}
            aria-labelledby="projects-title"
            // Au clavier, un lien atteint avant ou après la page y ramène
            onFocus={() => goToProjectsRef.current()}
            className="@container pointer-events-none absolute inset-0 flex flex-col justify-center bg-paper text-ink opacity-0"
          >
            <Projects projects={projects} />
            <SiteNav step={PROJECTS_HASH} />
          </section>
        )}
        {animated && (
          /* Au sommet, dans le nuage : la page « À propos », découverte par MountainView */
          <section
            ref={aboutRef}
            aria-labelledby="about-title"
            // Au clavier, le bouton de contact est sur la dernière phrase ; le menu, sur toutes
            onFocus={({ target }) =>
              (target.closest("nav") ? goToAboutRef : goToContactRef).current()
            }
            className="@container pointer-events-none absolute inset-0 flex flex-col justify-center bg-paper text-ink opacity-0"
          >
            <About lateral />
            <SiteNav step={CONTACT_HASH} />
          </section>
        )}
      </div>
      {/* Hors de la scène épinglée : un parent transformé par l'épinglage casserait le
          `fixed`, et la montagne ne serait plus à l'écran pendant la plongée (Hero) */}
      {animated && (
        <MountainView
          level={level}
          pagesRef={pagesRef}
          projectsRef={projectsRef}
          aboutRef={aboutRef}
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
      {!animated && (
        <section
          id="projets"
          aria-labelledby="projects-title"
          className="@container relative flex min-h-svh flex-col justify-center bg-paper py-24 text-ink"
        >
          <Projects projects={projects} />
          <SiteNav step={PROJECTS_HASH} />
        </section>
      )}
      {!animated && (
        <section
          id="a-propos"
          aria-labelledby="about-title"
          className="@container relative flex min-h-svh flex-col justify-center bg-paper py-24 text-ink"
        >
          <About lateral={false} />
          <SiteNav step={CONTACT_HASH} />
        </section>
      )}
    </section>
  );
}
