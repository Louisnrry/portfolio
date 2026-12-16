import Link from "next/link";
import type { MouseEvent, Ref } from "react";

import { contact } from "@/data/contact";
import { site } from "@/data/site";
import { requestStep, type LandingHash } from "@/lib/landing";

/**
 * Menu de l'écran d'arrivée, en haut à droite : deux liens en texte vers les étapes du
 * parcours (saut immédiat) et le bouton de contact, plein, mis en avant.
 * Hero l'écrit à l'encre avec le nom, puis l'efface dès le début de la plongée.
 */
export function HeroNav({ ref }: { ref: Ref<HTMLElement> }) {
  const jump = (event: MouseEvent, step: LandingHash) => {
    // Nouvel onglet, nouvelle fenêtre… : on laisse faire le navigateur
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!requestStep(step)) return;
    event.preventDefault();
    // Lenis écoute aussi les clics sur les ancres (SmoothScroll)
    event.stopPropagation();
  };

  return (
    <nav
      ref={ref}
      aria-label="Menu principal"
      className="hero-nav absolute top-3 right-4 z-10 flex items-center gap-4 font-sf text-sm font-medium tracking-[-0.01em] whitespace-nowrap sm:top-6 sm:right-8 sm:gap-8 sm:text-base"
    >
      {site.nav.map(({ prefix, label, href }) => (
        <a
          key={href}
          href={href}
          data-ink-water
          onClick={(event) => jump(event, href)}
          className="py-3"
        >
          <span className="ink-underline">
            {/* Sur petit écran, le mot court suffit ; les lecteurs d'écran gardent tout */}
            <span className="max-sm:sr-only">{prefix} </span>
            <span className="inline-block max-sm:first-letter:uppercase">{label}</span>
          </span>
        </a>
      ))}
      <Link
        href="/contact"
        className="inline-flex min-h-11 items-center rounded-full bg-ink px-4 font-bold text-paper transition-colors duration-(--duration-fast) ease-ink hover:bg-ink-90 focus-visible:outline-ink sm:px-6"
      >
        {contact.cta}
      </Link>
    </nav>
  );
}
