# 04 — Architecture

> Arborescence du projet. Les éléments marqués _(à venir)_ n'existent pas encore.

```
portfolio/
├── docs/                       # Cette documentation
├── assets/                     # Sources des visuels, non servies
│   ├── skills/                 # Dessins à l'encre des compétences (PNG 1080 px)
│   ├── flower/                 # source.webp : dessin d'origine de la fleur
│   └── mountain/               # mountain.blend : scène Blender de la montagne (voir 05-design)
├── scripts/
│   ├── skills/drawings.py      # assets/skills → public/skills (WebP transparent, recadré)
│   ├── flower/                 # gen_growth_map.py + requirements.txt + run.mjs (lance Python sur Windows comme sur Mac) : textures de la fleur (voir 05-design)
│   └── mountain/               # hd.py (dans Blender) : montagne haute définition, cartes, matières et GLB ; heightmap.mjs + flight-path.mjs : trajet de la descente en parapente ; render-summit.py : rendu Statique du sommet
├── content/
│   └── projects/               # Un fichier .mdx par projet
├── public/                     # Fichiers servis tels quels (favicon, CV, images de projets)
│   ├── ink/                    # Trait de pinceau et bord de l'écriture à l'encre (SVG)
│   ├── flower/                 # ink.png + growth.png (générés par le script)
│   ├── mountain/               # mountain(-lite).glb, cartes data / normal, matières rock-detail / snow-detail (Complet, -lite = Allégé) ; mountain.webp + summit.webp (Statique) ; générés par hd.py
│   └── projects/<slug>/        # (à venir) images d'un projet
├── src/
│   ├── app/                    # Routes (App Router)
│   │   ├── layout.tsx          # Layout racine : <html>, script du niveau d'effets, metadata par défaut
│   │   ├── (site)/             # Pages publiques : layout.tsx (lien « Aller au contenu », providers, canvas), page.tsx (accueil : <Hero /> puis <Depths />)
│   │   ├── admin/              # Back-office, en dev uniquement (routes en .dev.tsx, voir 11-back-office)
│   │   ├── globals.css         # Tailwind + design tokens + styles des niveaux d'effets et du hero
│   │   ├── (site)/contact/     # page.tsx + actions.ts (Server Action du formulaire)
│   │   ├── (site)/projets/     # [slug]/page.tsx : page d'un projet (generateStaticParams)
│   │   ├── not-found.tsx       # (à venir) page 404
│   │   └── sitemap.ts, robots.ts  # (à venir)
│   ├── components/
│   │   ├── sections/           # Sections de page : Hero (fleurs + nom + plongée dans le « i »), HeroFlower, Depths (section noire + parcours des compétences + descente en parapente), SkillText (textes et dessin d'une compétence), Projects (page « Projets » dans le nuage), About (page « À propos » au sommet)
│   │   ├── admin/              # Back-office : SkillsEditor, SkillPreview, ProjectEditor, PublishPanel
│   │   ├── canvas/             # Tout le WebGL (R3F), tous "use client"
│   │   │   ├── GlobalCanvas.tsx    # Le canvas unique, au-dessus de <main>
│   │   │   ├── useInkWater.ts      # Branche un shader d'encre sur le champ « encre dans l'eau »
│   │   │   ├── flower/             # Fleur du hero
│   │   │   ├── name/               # Nom écrit à l'encre
│   │   │   ├── text/               # Textes HTML fendus par le curseur (zones data-ink-water)
│   │   │   ├── cursor/             # Curseur d'encre (InkTrail) + champ « encre dans l'eau » (InkWater)
│   │   │   └── mountain/           # Montagne, flocons (Snow), pages des compétences (SkillPage, pageTextures), cadre du point (frame), descente en parapente (flightCamera, Clouds)
│   │   ├── ui/                 # Briques génériques : InkButton (bouton en coup de pinceau)
│   │   ├── motion/             # (à venir) composants d'animation réutilisables (InkText, InkReveal…)
│   │   └── scroll/             # (à venir) HorizontalSection, StackedSection, ScrollProgress…
│   ├── shaders/                # Shaders GLSL en chaînes TypeScript : flower, name, text, cursor, water, mountain, snow, page, frame, clouds
│   ├── providers/              # SmoothScroll (Lenis + ScrollTrigger + blocage du scroll), EffectsLevelProvider, CanvasRoot (canvas global chargé à la demande)
│   ├── hooks/                  # useEffectsLevel
│   ├── data/
│   │   ├── site.ts             # Nom, liens sociaux, navigation
│   │   ├── about.ts            # Textes de la page « À propos »
│   │   ├── contact.ts          # Textes du contact (dernière phrase, page, formulaire)
│   │   ├── skills.ts + skills.json  # Les 5 compétences écrites sur la neige de la montagne (type + textes + nom du dessin)
│   │   └── flower.json         # Dimensions du dessin de la fleur (généré par le script)
│   └── lib/
│       ├── admin/              # Back-office : accès local, lecture / écriture / git, vérification des contenus
│       ├── tokens.ts           # Design tokens partagés avec GSAP et les shaders
│       ├── gsap.ts             # Enregistrement unique des plugins GSAP
│       ├── effectsLevel.ts     # Niveaux d'effets + script inline de détection
│       ├── r3fTunnel.ts        # Tunnel vers le canvas global (tunnel-rat)
│       ├── intro.ts            # Séquence d'arrivée sur l'accueil + état de la plongée (heroZoom)
│       ├── scrollLock.ts       # Demande de blocage du scroll (appliquée par SmoothScroll)
│       ├── glyphDot.ts         # Position du point du « i » dans la police réellement utilisée
│       ├── aboutTrack.ts       # Défilement latéral des phrases d'« À propos »
│       ├── inkWords.ts         # Mots d'un texte HTML, placés et redessinés dans un canvas 2D
│       ├── inkWater.ts         # Champ « encre dans l'eau » partagé (écrit par le curseur, lu par l'encre)
│       ├── depths.ts           # État de la scène de la montagne (à l'écran, éclairage, parcours) partagé DOM ↔ WebGL
│       ├── skillsTour.ts       # Parcours des compétences : patchs de neige et découpage du scroll
│       ├── clouds.ts           # Mer de nuages : relief en un point, entrée de la caméra dans le nuage (page blanche)
│       ├── flight.ts           # Descente en parapente : trajet, mer de nuages, vitesse le long du trajet
│       ├── utils.ts            # cn() : fusion des classes Tailwind
│       ├── projectSchema.ts    # Schéma Zod et types d'un projet
│       ├── landing.ts          # Adresses qui ouvrent l'accueil à une étape (/#competences, /#projets, /#contact)
│       ├── contactEmail.ts     # Envoi d'un message de contact (Resend), serveur uniquement
│       ├── sendLimit.ts        # Limite d'envois du formulaire de contact, par visiteur et par jour
│       └── projects.ts         # Lecture des fichiers MDX (serveur)
├── .claude/launch.json         # Serveur de dev pour l'aperçu de Claude Code
├── .github/workflows/          # CI
├── .gitattributes              # Fins de ligne LF partout
├── next.config.ts
├── package.json
├── tsconfig.json
├── AGENTS.md                   # Règles Next 16 pour les agents (réécrit par `next dev`)
├── CLAUDE.md
└── README.md
```

## Principes

1. **Le contenu est séparé du code.** Textes et projets dans `content/` et `src/data/`, jamais en dur dans les composants.
2. **Server Components par défaut.** `"use client"` uniquement pour l'interactivité, dans un petit composant dédié (ex. `MobileMenu.tsx`), jamais sur une page entière.
3. **Tout est statique**, sauf l'envoi du formulaire de contact (Server Action, ADR 0005). Chaque page est générée au build ; les pages projets via `generateStaticParams`.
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
