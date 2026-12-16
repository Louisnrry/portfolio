import clsx from "clsx";
import Link from "next/link";

import { InkButtonLabel, inkButton } from "@/components/ui/InkButton";
import { about } from "@/data/about";
import { contact } from "@/data/contact";
import { ABOUT_PHRASES, LAST_PHRASE } from "@/lib/aboutTrack";
import { CONTACT_HASH } from "@/lib/landing";

/** Plus la phrase est courte, plus elle est grosse : chacune remplit l'écran. */
function phraseSize(phrase: string, withButton: boolean) {
  // Sur deux lignes, pour laisser sa place au bouton
  if (withButton) return "text-[max(2.75rem,min(8.4cqw,15svh))]";
  if (phrase.length < 45) return "text-[max(2.75rem,min(10.5cqw,19svh))]";
  if (phrase.length < 90) return "text-[max(2.5rem,min(7.6cqw,14svh))]";
  return "text-[max(2.25rem,min(5.8cqw,11svh))]";
}

type Props = {
  /** Complet / Allégé : une phrase par écran, côte à côte. Sinon, à la suite, de haut en bas. */
  lateral: boolean;
};

/**
 * Contenu de la page « À propos », écrite sur la dernière page blanche, au sommet. En
 * Complet / Allégé, Depths fait glisser la bande [data-about-track] au scroll, écrit chaque
 * phrase ([data-about-panel]) à son entrée et tire le trait de pinceau ([data-about-stroke]).
 * À placer dans un `@container` de la taille de l'écran.
 */
export function About({ lateral }: Props) {
  return (
    <div data-ink-water className={clsx(lateral && "absolute inset-0")}>
      <h2
        id="about-title"
        data-about-title
        className={clsx(
          "w-fit font-sf text-[clamp(1.125rem,1.6cqw,1.5rem)] font-bold tracking-[-0.02em]",
          // Sur petit écran, sous le menu
          lateral
            ? "absolute top-[max(9svh,4.75rem)] left-[8cqw] sm:top-[9svh]"
            : "mx-[8cqw] mb-[6svh]",
        )}
      >
        {about.title}
      </h2>
      <div
        data-about-track
        className={clsx(
          "flex",
          lateral ? "h-full w-max items-center will-change-transform" : "flex-col gap-[14svh]",
        )}
      >
        {ABOUT_PHRASES.map((phrase, i) => (
          <div
            key={phrase}
            // Sans défilement latéral, l'ancre du navigateur suffit
            id={!lateral && i === LAST_PHRASE ? CONTACT_HASH.slice(1) : undefined}
            data-about-panel
            className="w-[100cqw] shrink-0 px-[8cqw]"
          >
            <p
              className={clsx(
                "w-fit font-sf leading-[0.98] font-extrabold tracking-[-0.055em] text-balance",
                phraseSize(phrase, i === LAST_PHRASE),
              )}
            >
              {phrase}
            </p>
            {i === LAST_PHRASE && (
              <div className="mt-[clamp(2rem,6svh,4rem)] w-fit">
                <Link
                  href="/contact"
                  className={`${inkButton} text-[clamp(1.25rem,2cqw,1.875rem)]`}
                  // Le retour du navigateur ramène ici, sans refaire tout le parcours
                  onNavigate={() => window.history.replaceState(null, "", CONTACT_HASH)}
                >
                  <InkButtonLabel>{contact.cta}</InkButtonLabel>
                </Link>
              </div>
            )}
          </div>
        ))}
      </div>
      {lateral && (
        <span
          aria-hidden="true"
          data-about-stroke
          className="absolute inset-x-[8cqw] bottom-[9svh] h-2 origin-left scale-x-0 bg-[url(/ink/stroke.svg)] bg-size-[100%_100%] bg-no-repeat"
        />
      )}
    </div>
  );
}
