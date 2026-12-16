"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, type CSSProperties } from "react";

import { SiteNav } from "@/components/ui/SiteNav";
import flower from "@/data/flower.json";
import { site } from "@/data/site";
import { useEffectsLevel } from "@/hooks/useEffectsLevel";
import { findGlyphDot } from "@/lib/glyphDot";
import {
  FLOWER_DRAWN,
  heroZoom,
  INTRO_RESET,
  introEvents,
  nameReveal,
  ZOOM_BLACK,
  ZOOM_COVER,
} from "@/lib/intro";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { landingHash, onStepRequest } from "@/lib/landing";
import { setScrollLocked } from "@/lib/scrollLock";
import { colors, durations } from "@/lib/tokens";

import { HeroFlower } from "./HeroFlower";

const NameView = dynamic(() => import("@/components/canvas/name/NameView"), { ssr: false });

const FLOWER_COUNT = 2;
/** Hauteur max d'une fleur ; la largeur suit les proportions du dessin. */
const FLOWER_MAX_HEIGHT = "78svh";
/** Si une fleur ne signale jamais sa fin (texture en échec…), on ouvre quand même. */
const SAFETY_DELAY = durations.draw + 4;
/** Lettre dont on traverse le point au scroll. */
const DOT_LETTER = "i";
/**
 * Longueur de scroll de la plongée, en hauteurs d'écran : 198 % pour le zoom lui-même,
 * puis un court verrouillage du noir (ZOOM_COVER).
 */
const ZOOM_SCROLL = "+=206%";
/** Marge pour que le point couvre l'écran jusque dans les coins. */
const ZOOM_OVERSHOOT = 1.25;
/** Zoom à partir duquel le texte HTML prend le relais du nom WebGL. */
const NAME_SWAP_SCALE = 1.03;

/** Avancement de la plongée où le menu et l'invitation à scroller ont fini de s'effacer. */
const NAV_GONE = 0.06;

/** Découpe une ligne du nom pour isoler la première lettre à point (repère de la plongée). */
function splitOnDot(line: string) {
  const at = line.indexOf(DOT_LETTER);
  if (at < 0) return line;
  return (
    <>
      {line.slice(0, at)}
      <span data-dot>{DOT_LETTER}</span>
      {line.slice(at + 1)}
    </>
  );
}

/**
 * Accueil : deux fleurs collées (l'originale et son miroir) se dessinent,
 * puis s'écartent et laissent apparaître « Louis Nourry » écrit à l'encre,
 * avec ce qu'il fait en petit dessous (site.title) et une invitation à scroller en bas.
 * Le nom est un vrai <h1> ; en Complet / Allégé il est redessiné en WebGL (NameView).
 * Au scroll (Complet / Allégé), on plonge dans le point du « i » jusqu'au noir complet.
 */
export function Hero() {
  const level = useEffectsLevel();
  const animated = level === "full" || level === "lite";
  const sectionRef = useRef<HTMLElement>(null);
  const zoomRef = useRef<HTMLDivElement>(null);
  const blackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLHeadingElement>(null);
  const titleRef = useRef<HTMLParagraphElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const hintTextRef = useRef<HTMLParagraphElement>(null);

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

  // Écartement des fleurs puis écriture du nom, quand les deux fleurs sont dessinées.
  // Le scroll reste bloqué jusqu'à ce que le nom soit entièrement écrit.
  useGSAP(
    () => {
      const title = titleRef.current;
      const hintText = hintTextRef.current;
      const nav = navRef.current;
      if (!animated || !stageRef.current || !title || !hintText || !nav) return;
      const texts = [title, hintText, nav];
      // Retour sur une étape du parcours : pas d'arrivée à jouer ni de scroll à bloquer
      if (landingHash()) {
        nameReveal.value = 1;
        gsap.set(stageRef.current, { "--parted": 1 });
        gsap.set(texts, { opacity: 1 });
        return;
      }
      nameReveal.value = 0;
      // Textes masqués par le front d'encre (.ink-writing) jusqu'à leur écriture ; d'ici là,
      // le menu n'est ni cliquable ni atteignable au clavier
      const setMasked = (masked: boolean) => {
        texts.forEach((text) => text.classList.toggle("ink-writing", masked));
        nav.inert = masked;
      };
      setMasked(true);
      gsap.set(texts, { opacity: 1 });
      setScrollLocked(true);
      const timeline = gsap
        .timeline({
          paused: true,
          onComplete: () => {
            setMasked(false);
            setScrollLocked(false);
          },
        })
        .to(stageRef.current, { "--parted": 1, duration: durations.part, ease: "power3.inOut" })
        .to(
          nameReveal,
          { value: 1, duration: durations.nameWrite, ease: "power1.inOut" },
          durations.part * 0.45,
        )
        // La mention, l'invitation et le menu s'écrivent en même temps que le nom : l'invitation
        // est lisible pile quand le scroll se débloque
        .fromTo(
          texts,
          { maskPosition: "500% 0" },
          {
            maskPosition: "0% 0",
            duration: durations.nameWrite,
            ease: "power1.inOut",
            onStart: () => {
              nav.inert = false;
            },
          },
          "<",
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
        setMasked(true);
        setScrollLocked(true);
      };
      const safety = gsap.delayedCall(SAFETY_DELAY, open);

      introEvents.addEventListener(FLOWER_DRAWN, onDrawn);
      introEvents.addEventListener(INTRO_RESET, onReset);
      // Le menu mène ailleurs sans attendre la fin de l'arrivée : elle se termine d'un coup,
      // ce qui débloque le scroll
      const offStep = onStepRequest(() => {
        safety.kill();
        timeline.progress(1);
      });
      return () => {
        offStep();
        safety.kill();
        setScrollLocked(false);
        setMasked(false);
        introEvents.removeEventListener(FLOWER_DRAWN, onDrawn);
        introEvents.removeEventListener(INTRO_RESET, onReset);
      };
    },
    { dependencies: [animated] },
  );

  // Plongée dans le point du « i » : la scène entière grossit autour du point,
  // qui glisse au centre de l'écran, jusqu'à ce que son encre remplisse tout.
  useGSAP(
    () => {
      const section = sectionRef.current;
      const zoom = zoomRef.current;
      const black = blackRef.current;
      const name = nameRef.current;
      const nav = navRef.current;
      const hint = hintRef.current;
      const dot = name?.querySelector<HTMLElement>("[data-dot]");
      if (!animated || !section || !zoom || !black || !name || !nav || !hint || !dot) return;

      const centerEase = gsap.parseEase("power2.inOut");
      const zoomEase = gsap.parseEase("power1.in");
      // Point dans le calque zoomé (origine du zoom) et décalage pour l'amener au centre
      let origin = { x: 0, y: 0 };
      let shift = { x: 0, y: 0 };
      let maxScale = 1;
      // Point du « i » dans la section, avant zoom (px CSS) : la montagne y apparaît
      let dotSpot = { x: 0, y: 0, radius: 0 };

      const apply = (progress: number) => {
        // Sous un seuil infime, on reste sur l'accueil (arrondis de ScrollTrigger en haut de page)
        const p = progress < 0.002 ? 0 : progress;
        const centered = centerEase(Math.min(1, p / 0.5));
        // Zoom exponentiel : la vitesse perçue reste régulière ; le point couvre tout
        // l'écran à ZOOM_COVER, la fin ne fait que verrouiller le noir
        const scale = Math.exp(Math.log(maxScale) * zoomEase(Math.min(1, p / ZOOM_COVER)));
        gsap.set(zoom, {
          transformOrigin: `${origin.x}px ${origin.y}px`,
          x: shift.x * centered,
          y: shift.y * centered,
          scale,
        });
        // Le <h1> HTML (net à tous les zooms) ne remplace le nom WebGL qu'une fois le zoom
        // visible : avant, le nom WebGL reste affiché et garde sa coupure au curseur
        const swapped = scale > NAME_SWAP_SCALE;
        heroZoom.progress = p;
        heroZoom.swapped = swapped;
        // Le point ne bouge que par la translation : l'origine du zoom est sur lui.
        // Section épinglée en haut de l'écran : repère de la section = repère de l'écran
        heroZoom.dotX = dotSpot.x + shift.x * centered;
        heroZoom.dotY = dotSpot.y + shift.y * centered;
        heroZoom.dotRadius = dotSpot.radius * scale;
        name.style.color = swapped ? colors.ink : "";
        // Menu et invitation n'appartiennent qu'à l'arrivée : effacé, le menu n'est plus cliquable ni au clavier
        const navOpacity = Math.max(0, 1 - p / NAV_GONE);
        gsap.set([nav, hint], {
          opacity: navOpacity,
          visibility: navOpacity > 0 ? "visible" : "hidden",
        });
        // L'encre dans l'eau redessine les textes sans zoom : la mention n'y réagit qu'à l'arrêt
        titleRef.current?.parentElement?.toggleAttribute("data-ink-water", !swapped);
        // Fin : le point couvre déjà l'écran, on verrouille un noir parfait (bords anticrénelés)
        black.style.opacity = String(
          gsap.utils.clamp(0, 1, (p - ZOOM_COVER) / (ZOOM_BLACK - ZOOM_COVER)),
        );
      };

      const measure = () => {
        gsap.set(zoom, { x: 0, y: 0, scale: 1 });
        const style = getComputedStyle(name);
        const found = findGlyphDot(
          DOT_LETTER,
          `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`,
          parseFloat(style.fontSize),
        );
        if (!found) return;
        const line = dot.closest<HTMLElement>("[data-line]") ?? name;
        const lineBox = line.getBoundingClientRect();
        // Ligne de base : même calcul que le nom WebGL (NameMesh)
        const baseline = lineBox.top + lineBox.height / 2 + (found.ascent - found.descent) / 2;
        const dotX = dot.getBoundingClientRect().left + found.x;
        const dotY = baseline - found.y;

        const zoomBox = zoom.getBoundingClientRect();
        const sectionBox = section.getBoundingClientRect();
        origin = { x: dotX - zoomBox.left, y: dotY - zoomBox.top };
        shift = {
          x: sectionBox.width / 2 - (dotX - sectionBox.left),
          y: sectionBox.height / 2 - (dotY - sectionBox.top),
        };
        dotSpot = { x: dotX - sectionBox.left, y: dotY - sectionBox.top, radius: found.radius };
        maxScale =
          (Math.hypot(sectionBox.width, sectionBox.height) / 2 / found.radius) * ZOOM_OVERSHOOT;
      };

      measure();
      const trigger = ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: ZOOM_SCROLL,
        pin: true,
        scrub: true,
        onUpdate: (self) => apply(self.progress),
        onRefresh: (self) => {
          measure();
          apply(self.progress);
        },
      });
      apply(trigger.progress);
      // La police système peut arriver après coup : on remesure le point
      document.fonts?.ready.then(() => ScrollTrigger.refresh());

      return () => {
        heroZoom.progress = 0;
        heroZoom.swapped = false;
        name.style.color = "";
        gsap.set([nav, hint], { clearProps: "opacity,visibility" });
      };
    },
    { dependencies: [animated] },
  );

  const flowerWidth = `min(46vw, calc(${FLOWER_MAX_HEIGHT} * ${flower.width} / ${flower.height}))`;

  return (
    <section
      ref={sectionRef}
      aria-labelledby="hero-title"
      className="hero-section relative z-[1] grid min-h-svh place-items-center overflow-hidden bg-paper"
    >
      <SiteNav ref={navRef} className="hero-nav" />
      <div ref={zoomRef} className="relative">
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
                    {splitOnDot(line)}
                  </span>
                ))}
              </h1>
              {animated && (
                <NameView
                  textRef={nameRef}
                  className="absolute -inset-x-[0.6em] -inset-y-[0.45em]"
                />
              )}
              {/* Hors du flux : le nom reste centré entre les fleurs. Le décalage passe sous le « y » */}
              <div
                data-ink-water
                className="absolute top-full left-1/2 -translate-x-1/2 pt-[0.34em] whitespace-nowrap"
              >
                <p
                  ref={titleRef}
                  className="hero-title text-[clamp(0.875rem,1.5vw,1.375rem)] leading-normal"
                >
                  <span aria-hidden="true">· </span>
                  {site.title}
                  <span aria-hidden="true"> ·</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div
        ref={hintRef}
        data-ink-water
        className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap sm:bottom-7"
      >
        <p
          ref={hintTextRef}
          lang="en"
          className="hero-scroll-hint font-sf text-xs leading-normal sm:text-sm"
        >
          {site.scrollHint}
        </p>
      </div>
      {/* Fin de la plongée : noir plein, raccord avec la section suivante */}
      <div
        ref={blackRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-ink opacity-0"
      />
    </section>
  );
}
