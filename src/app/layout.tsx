import type { Metadata } from "next";
import "lenis/dist/lenis.css";
import "./globals.css";

import { site } from "@/data/site";
import { brush } from "./fonts";
import { effectsLevelScript } from "@/lib/effectsLevel";
import { CanvasRoot } from "@/providers/CanvasRoot";
import { EffectsLevelProvider } from "@/providers/EffectsLevelProvider";
import { SmoothScroll } from "@/providers/SmoothScroll";

export const metadata: Metadata = {
  // TODO(contenu) : ajouter metadataBase une fois le nom de domaine choisi (docs/08-deploiement.md)
  title: { default: site.name, template: `%s — ${site.name}` },
  description: site.description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-effects est posé par le script inline avant l'hydratation
    <html lang="fr" className={brush.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: effectsLevelScript }} />
      </head>
      <body className="min-h-svh bg-paper text-ink">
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
      </body>
    </html>
  );
}
