# 04 — Architecture

> Arborescence du projet. Les éléments marqués _(à venir)_ n'existent pas encore.

```
portfolio/
├── docs/                       # Cette documentation
├── assets/                     # Sources des visuels, non servies
│   ├── flower/                 # source.webp : dessin d'origine de la fleur
│   └── mountain/               # mountain.blend : scène Blender de la montagne (voir 05-design)
├── scripts/
│   ├── flower/                 # gen_growth_map.py + requirements.txt : textures de la fleur du hero (voir 05-design)
│   └── mountain/               # heightmap.mjs + flight-path.mjs : trajet de la descente en parapente ; render-summit.py : rendu Statique du sommet
├── content/
│   └── projects/               # Un fichier .mdx par projet (à venir)
├── public/                     # Fichiers servis tels quels (favicon, CV, images de projets)
│   ├── flower/                 # ink.png + growth.png (générés par le script)
│   ├── mountain/               # mountain.glb (Complet), mountain-lite.glb (Allégé), mountain.webp (Statique), summit-view.webp (vue depuis le sommet, Statique), exportés depuis Blender
│   └── projects/<slug>/        # Images d'un projet (à venir)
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
│   ├── components/             # canvas/flower : fleur ; canvas/name : nom à l'encre ; canvas/cursor : curseur d'encre + champ « encre dans l'eau » ; canvas/mountain : montagne + flocons + pages des compétences + descente en parapente, nuages et « Welcome to my world » (section Depths)
│   │   ├── ui/                 # Briques génériques (Button, Tag, Card…)
│   │   ├── sections/           # Sections de page (Hero, ProjectGrid, Footer…)
│   │   ├── canvas/             # Scènes et objets 3D (R3F), tous "use client"
│   │   ├── motion/             # Composants d'animation réutilisables (InkText, InkReveal…)
│   │   └── scroll/             # HorizontalSection, StackedSection, ScrollProgress…
│   ├── shaders/                # Shaders GLSL, en chaînes TypeScript (ex. flower.ts)
│   ├── providers/              # SmoothScroll (Lenis + ScrollTrigger), EffectsLevel, Canvas global
│   ├── hooks/                  # useEffectsLevel, useReducedMotion…
│   ├── data/
│   │   ├── site.ts             # Nom, liens sociaux, navigation
│   │   ├── skills.ts           # Les 5 compétences écrites sur la neige de la montagne
│   │   ├── welcome.ts          # « Welcome to my world », écrit au sommet de la montagne
│   │   └── flower.json         # Dimensions du dessin de la fleur (généré par le script)
│   └── lib/
│       ├── projects.ts         # Lecture + validation (Zod) des fichiers MDX
│       ├── tokens.ts           # Design tokens partagés avec GSAP et les shaders
│       ├── gsap.ts             # Enregistrement unique des plugins GSAP
│       ├── effectsLevel.ts     # Niveaux d'effets + script inline de détection
│       ├── r3fTunnel.ts        # Tunnel vers le canvas global (tunnel-rat)
│       ├── intro.ts            # Séquence d'arrivée sur l'accueil (fleurs → écartement → nom)
│       ├── inkWater.ts         # Champ « encre dans l'eau » partagé (écrit par le curseur, lu par l'encre)
│       ├── depths.ts           # État de la scène de la montagne (à l'écran, éclairage, parcours) partagé DOM ↔ WebGL
│       ├── skillsTour.ts       # Parcours des compétences : patchs de neige et découpage du scroll
│       ├── flight.ts           # Descente en parapente : trajet en ligne droite, mer de nuages, message, vitesse le long du trajet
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
6. **La 3D est isolée.** Le canvas global est au-dessus du contenu (`z-index: 20`) mais ne capte jamais la souris (`pointer-events: none`). Tout le code WebGL vit dans `components/canvas/` et `shaders/`, est chargé via `next/dynamic` (`ssr: false`) et n'est jamais nécessaire pour lire le contenu. Un seul canvas global partagé (`components/canvas/GlobalCanvas.tsx`).
   - Pour placer une scène dans la page : une `<div ref>` repère + `<r3f.In><View track={ref}>…</View></r3f.In>` (voir `components/canvas/flower/FlowerView.tsx`). Ne pas utiliser `<View>` hors du canvas avec `View.Port` : avec les chunks chargés à la demande, son tunnel interne ne transmettait rien.
   - Three.js clone les `uniforms` passés à `<shaderMaterial>` : animer `materialRef.current.uniforms`, pas l'objet d'origine.
7. **Les animations respectent le niveau d'effets.** Tout composant animé lit `useEffectsLevel()` (Complet / Allégé / Statique, voir [05-design.md](05-design.md)). Le niveau est posé sur `<html data-effects>` par un script inline avant le premier rendu ; les classes `effects-static-only` / `effects-animated-only` affichent la bonne version sans flash.
8. **Accessibilité native.** HTML sémantique d'abord (`header`, `main`, `nav`, `article`), ARIA seulement en complément.

## Ajouter un projet

1. Créer `content/projects/<slug>.mdx`
2. Remplir le frontmatter (voir [02-contenu.md](02-contenu.md))
3. Placer les images dans `public/projects/<slug>/`
4. `pnpm dev` → vérifier http://localhost:3000/projets/<slug>
