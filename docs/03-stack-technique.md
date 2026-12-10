# 03 — Stack technique

> Statut : **accepté** (voir [decisions/0001-choix-de-la-stack.md](decisions/0001-choix-de-la-stack.md)).

| Besoin | Choix | Pourquoi |
|--------|-------|----------|
| Framework | **Next.js** (dernière version stable, **App Router**) | Framework React de référence, très recherché en entreprise, gros écosystème. Le site lui-même sert de démonstration de compétence. |
| Langage | **TypeScript** (strict) | Typage du contenu et des composants, moins d'erreurs |
| Styles | **Tailwind CSS 4** + variables CSS | Rapide à écrire, design tokens centralisés via `@theme` |
| Rendu | **Server Components par défaut**, pages générées statiquement (SSG) | HTML pré-généré → rapide et bon pour le SEO. `"use client"` seulement quand c'est indispensable. |
| Animations et 3D | **GSAP**, **Lenis**, **Three.js / React Three Fiber**, **Motion**, shaders GLSL | Cœur de la direction artistique « encre » : voir la section dédiée ci-dessous et [ADR 0002](decisions/0002-animations-et-3d.md) |
| Contenu | **MDX** avec frontmatter, validé par **Zod** | Contenu versionné dans le repo, typé |
| Images | `next/image` | Redimensionnement, lazy loading et formats modernes automatiques |
| Polices | `next/font` | Auto-hébergées, pas de saut de mise en page. Exception : Archivo Black (`@fontsource/archivo-black`, OFL) n'est pas chargée dans la page, ses contours sont extraits au développement (`opentype.js`, `pnpm welcome:letters`) pour les lettres 3D de « Welcome to my world » ; les deux sont des dépendances de développement |
| Métadonnées / SEO | API `metadata` / `generateMetadata` de Next | Titre, description, Open Graph par page |
| Lint / format | **ESLint** (config Next) + **Prettier** (+ plugin Tailwind pour trier les classes) | Style homogène |
| Gestionnaire de paquets | **pnpm** | Rapide, lockfile fiable |
| Hébergement | **Vercel** | Créateur de Next.js : zéro configuration, previews par PR |
| CI | **GitHub Actions** | Lint + typecheck + build sur chaque PR |

## Animations et 3D

La DA « encre » ([05-design.md](05-design.md)) repose sur des animations poussées et de la 3D. Chaque librairie a **un rôle précis** pour éviter que deux outils fassent la même chose.

> **Installé aujourd'hui** : Three.js, R3F, drei, tunnel-rat, GSAP (+ `@gsap/react`), Lenis, `clsx` + `tailwind-merge`. **Prévu, pas encore installé** (à ajouter au moment où il sert) : `@react-three/postprocessing`, Motion, MDX + Zod, leva, r3f-perf, detect-gpu.

| Librairie | Rôle | Point fort | Point faible / vigilance |
|-----------|------|------------|--------------------------|
| **Three.js** | Moteur 3D WebGL | Référence du web 3D, énorme communauté | Lourd (~150 Ko gzip) → toujours chargé à la demande |
| **@react-three/fiber** (R3F) | Écrire la scène Three.js en composants React | S'intègre naturellement à Next.js | Composants client uniquement (`"use client"`) |
| **@react-three/drei** | Helpers R3F (caméras, textures, `PerformanceMonitor`, `View`…) | Évite de réécrire l'existant | N'importer que ce qui sert |
| **@react-three/postprocessing** | Effets d'image (grain, bruit, déformation) | Grain de papier et bavures d'encre en post-traitement | Coûteux sur mobile → désactivé en niveau Allégé |
| **Shaders GLSL** (maison) | Effets d'encre : diffusion, fluide, révélation par bruit | Contrôle total sur le rendu, c'est là que se joue l'identité du site | Demande des compétences shader ; à tester sur GPU faible. Écrits en chaînes TypeScript (`src/shaders/*.ts`) pour éviter un loader GLSL dans Turbopack |
| **Encre dans l'eau** (maison) | Le curseur fend le nom et les fleurs, qui se reforment | Champ partagé en textures demi-flottantes (`WebGLRenderTarget`), aucune dépendance en plus | Désactivé en niveau Allégé |
| **tunnel-rat** | Faire passer les scènes de la page vers le canvas global | Petit, utilisé par le starter officiel `react-three-next` | — |
| **GSAP** (+ ScrollTrigger, SplitText, `@gsap/react`) | Timelines, animations liées au scroll, animation du texte | Le plus puissant et précis pour l'orchestration ; tous les plugins sont gratuits | Impératif (pas déclaratif) → toujours passer par `useGSAP()` pour le nettoyage |
| **Lenis** | Défilement fluide | Léger, se synchronise avec ScrollTrigger | Doit respecter `prefers-reduced-motion` et ne pas casser les ancres |
| **Motion** (ex-Framer Motion) | Micro-interactions de composants (survol, apparition/disparition d'éléments d'UI) | Déclaratif, très simple pour l'état d'UI | Ne pas l'utiliser pour le scroll ou les timelines → c'est le rôle de GSAP |

### Répartition des rôles

- **GSAP** : tout ce qui suit une timeline ou le scroll (sections, titres, transitions de page).
- **Motion** : petites animations d'état d'un composant (menu, bouton, carte au survol).
- **R3F + shaders** : tout ce qui est dessiné dans un `<canvas>`.
- **CSS** : transitions triviales (couleur au survol, focus).

### Outils de développement

- **leva** : panneau de réglages en direct pour ajuster les paramètres des shaders (dev uniquement).
- **r3f-perf** : affiche les FPS, appels de dessin et mémoire GPU (dev uniquement).
- **detect-gpu** ou `PerformanceMonitor` de drei : choisir le niveau d'effets (Complet / Allégé / Statique).

### Règles de performance

- Un **seul `<canvas>` WebGL** partagé pour tout le site (via `View` de drei) plutôt qu'un canvas par section.
- Le code 3D est chargé avec `next/dynamic` (`ssr: false`) **après** l'affichage du contenu texte.
- Budget JS initial (hors 3D) : **< 200 Ko gzip**. Le chunk 3D se charge ensuite.
- Cible : **60 FPS** sur desktop, **≥ 30 FPS** sur mobile milieu de gamme ; sinon on passe en niveau Allégé.
- Textures compressées (KTX2 / WebP), géométries légères, pas de modèle 3D > 1 Mo sans raison.
- Modèles 3D en GLB compressés avec **meshopt** (`EXT_meshopt_compression`, option de l'export glTF de Blender) : `useGLTF` de drei les décode sans CDN ni dépendance en plus. Pas de Draco, dont le décodeur se charge par défaut depuis un CDN externe.
- Mettre le rendu en pause quand le canvas n'est pas visible ou que l'onglet est en arrière-plan.

## Versions

- Node.js ≥ 22 LTS (`.nvmrc`)
- pnpm 10 (champ `packageManager` du `package.json`)
- Next.js 16 (Turbopack, `cacheComponents`), React 19, Tailwind CSS 4, Three.js r187, R3F 9, drei 10, GSAP 3.15, Lenis 1.3
- Next 16 a des API différentes des versions précédentes : sa doc est dans `node_modules/next/dist/docs/` (voir `AGENTS.md`)

## Points de vigilance

- **Limiter le JavaScript client** : un composant ne devient Client Component (`"use client"`) que s'il a besoin d'état, d'effets ou d'événements navigateur. Placer `"use client"` le plus bas possible dans l'arbre.
- **Tout générer statiquement** : utiliser `generateStaticParams` pour les pages projets ; éviter les fonctions qui rendent une page dynamique (`cookies()`, `headers()`…) sans raison.
- **Charger les librairies lourdes à la demande** (`next/dynamic`) : 3D, carrousels, etc.

## Alternatives écartées

- **Astro** : plus léger pour un site vitrine, mais moins valorisant pour montrer une compétence React/Next.
- **Vite + React (SPA)** : mauvais SEO, routing et métadonnées à gérer soi-même.
- **SvelteKit / Nuxt** : bons outils, mais écosystème et marché de l'emploi plus réduits que React.
