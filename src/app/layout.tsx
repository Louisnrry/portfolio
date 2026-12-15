import type { Metadata } from "next";
import "lenis/dist/lenis.css";
import "./globals.css";

import { site } from "@/data/site";
import { effectsLevelScript } from "@/lib/effectsLevel";

export const metadata: Metadata = {
  // TODO(contenu) : ajouter metadataBase une fois le nom de domaine choisi (docs/08-deploiement.md)
  title: { default: site.name, template: `%s — ${site.name}` },
  description: site.description,
};

/** Commun au site et au back-office. L'habillage du site (canvas, scroll) est dans (site)/layout.tsx. */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-effects est posé par le script inline avant l'hydratation
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: effectsLevelScript }} />
      </head>
      <body className="min-h-svh bg-paper text-ink">{children}</body>
    </html>
  );
}
