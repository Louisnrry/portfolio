import { CanvasRoot } from "@/providers/CanvasRoot";
import { EffectsLevelProvider } from "@/providers/EffectsLevelProvider";
import { SmoothScroll } from "@/providers/SmoothScroll";

/** Habillage des pages publiques : lien d'évitement, niveau d'effets, scroll et canvas global. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:bg-paper focus:px-4 focus:py-2"
      >
        Aller au contenu
      </a>
      <EffectsLevelProvider>
        <SmoothScroll>
          <CanvasRoot />
          <main id="contenu" className="relative z-10">
            {children}
          </main>
        </SmoothScroll>
      </EffectsLevelProvider>
    </>
  );
}
