# 04 — Architecture

> Arborescence cible une fois le projet Next.js initialisé.

```
portfolio/
├── docs/                       # Cette documentation
├── content/
│   └── projects/               # Un fichier .mdx par projet
├── public/                     # Fichiers servis tels quels (favicon, CV, images de projets)
│   └── projects/<slug>/        # Images d'un projet
├── src/
│   ├── app/                    # Routes (App Router)
│   │   ├── layout.tsx          # Layout racine : <html>, polices, header, footer, metadata par défaut
│   │   ├── page.tsx            # Accueil
│   │   ├── projets/
│   │   │   ├── page.tsx        # Liste des projets
│   │   │   └── [slug]/page.tsx # Détail d'un projet (generateStaticParams)
│   │   ├── a-propos/page.tsx
│   │   ├── contact/page.tsx
│   │   ├── not-found.tsx       # Page 404
│   │   ├── sitemap.ts          # sitemap.xml généré
│   │   ├── robots.ts           # robots.txt généré
│   │   └── globals.css         # Tailwind + design tokens
│   ├── components/
│   │   ├── ui/                 # Briques génériques (Button, Tag, Card…)
│   │   ├── sections/           # Sections de page (Hero, ProjectGrid, Footer…)
│   │   ├── canvas/             # Scènes et objets 3D (R3F), tous "use client"
│   │   ├── motion/             # Composants d'animation réutilisables (InkText, InkReveal…)
│   │   └── scroll/             # HorizontalSection, StackedSection, ScrollProgress…
│   ├── shaders/                # Shaders GLSL (.vert / .frag) : diffusion, fluide, grain
│   ├── providers/              # SmoothScroll (Lenis + ScrollTrigger), EffectsLevel, Canvas global
│   ├── hooks/                  # useEffectsLevel, useReducedMotion…
│   ├── data/
│   │   └── site.ts             # Nom, liens sociaux, navigation
│   └── lib/
│       ├── projects.ts         # Lecture + validation (Zod) des fichiers MDX
│       ├── tokens.ts           # Design tokens partagés avec GSAP et les shaders
│       ├── gsap.ts             # Enregistrement unique des plugins GSAP
│       └── utils.ts            # Fonctions utilitaires (cn(), formatage de dates…)
├── .github/workflows/          # CI
├── next.config.ts
├── package.json
├── tsconfig.json
├── CLAUDE.md
└── README.md
```

## Principes

1. **Le contenu est séparé du code.** Textes et projets dans `content/` et `src/data/`, jamais en dur dans les composants.
2. **Server Components par défaut.** `"use client"` uniquement pour l'interactivité, dans un petit composant dédié (ex. `MobileMenu.tsx`), jamais sur une page entière.
3. **Tout est statique.** Chaque page est générée au build ; les pages projets via `generateStaticParams`.
4. **Composants petits et prévisibles.** Un composant = un rôle. Props typées.
5. **SEO par page.** Chaque `page.tsx` exporte `metadata` ou `generateMetadata` ; les valeurs par défaut sont dans `layout.tsx`.
6. **La 3D est isolée.** Tout le code WebGL vit dans `components/canvas/` et `shaders/`, est chargé via `next/dynamic` (`ssr: false`) et n'est jamais nécessaire pour lire le contenu. Un seul canvas global partagé (drei `View`).
7. **Les animations respectent le niveau d'effets.** Tout composant animé lit `useEffectsLevel()` (Complet / Allégé / Statique, voir [05-design.md](05-design.md)).
8. **Accessibilité native.** HTML sémantique d'abord (`header`, `main`, `nav`, `article`), ARIA seulement en complément.

## Ajouter un projet

1. Créer `content/projects/<slug>.mdx`
2. Remplir le frontmatter (voir [02-contenu.md](02-contenu.md))
3. Placer les images dans `public/projects/<slug>/`
4. `pnpm dev` → vérifier http://localhost:3000/projets/<slug>
