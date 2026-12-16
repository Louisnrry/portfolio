"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { MouseEvent, Ref } from "react";

import { contact } from "@/data/contact";
import { site } from "@/data/site";
import { requestStep, type LandingHash } from "@/lib/landing";

type Props = {
  ref?: Ref<HTMLElement>;
  className?: string;
  /** Étape du parcours où se trouve le menu : le retour du navigateur y ramène. */
  step?: LandingHash;
};

/**
 * Menu, en haut à droite de l'écran d'arrivée, des pages « Projets » et « À propos » du parcours, des pages de projet et de la page de contact :
 * deux liens en texte vers les étapes du parcours (saut immédiat) et le bouton de contact,
 * plein, mis en avant. Sur l'arrivée, Hero l'écrit à l'encre avec le nom, puis l'efface dès
 * le début de la plongée. Placé par rapport au premier parent positionné.
 */
export function SiteNav({ ref, className, step }: Props) {
  const pathname = usePathname();
  const jump = (event: MouseEvent, step: LandingHash) => {
    // Nouvel onglet, nouvelle fenêtre… : on laisse faire le navigateur
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    // Ailleurs que sur l'accueil, personne n'écoute : le lien ouvre l'accueil à cette étape
    if (!requestStep(step)) return;
    event.preventDefault();
    // Lenis écoute aussi les clics sur les ancres (SmoothScroll)
    event.stopPropagation();
  };

  return (
    <nav
      ref={ref}
      aria-label="Menu principal"
      className={clsx(
        "absolute top-3 right-4 z-10 flex items-center gap-4 font-sf text-sm font-medium tracking-[-0.01em] whitespace-nowrap sm:top-6 sm:right-8 sm:gap-8 sm:text-base",
        className,
      )}
    >
      {site.nav.map(({ prefix, label, href }) => (
        <Link
          key={href}
          href={`/${href}`}
          data-ink-water
          onClick={(event) => jump(event, href)}
          className="py-3"
        >
          <span className="ink-underline">
            {/* Sur petit écran, le mot court suffit ; les lecteurs d'écran gardent tout */}
            <span className="max-sm:sr-only">{prefix} </span>
            <span className="inline-block max-sm:first-letter:uppercase">{label}</span>
          </span>
        </Link>
      ))}
      <Link
        href="/contact"
        onNavigate={() => step && window.history.replaceState(null, "", step)}
        aria-current={pathname === "/contact" ? "page" : undefined}
        className="inline-flex min-h-11 items-center rounded-full bg-ink px-4 font-bold text-paper transition-colors duration-(--duration-fast) ease-ink hover:bg-ink-90 focus-visible:outline-ink sm:px-6"
      >
        {contact.cta}
      </Link>
    </nav>
  );
}
