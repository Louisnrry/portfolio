# 03 — Stack technique

> Statut : **accepté** (voir [decisions/0001-choix-de-la-stack.md](decisions/0001-choix-de-la-stack.md)).

| Besoin | Choix | Pourquoi |
|--------|-------|----------|
| Framework | **Next.js** (dernière version stable, **App Router**) | Framework React de référence, très recherché en entreprise, gros écosystème. Le site lui-même sert de démonstration de compétence. |
| Langage | **TypeScript** (strict) | Typage du contenu et des composants, moins d'erreurs |
| Styles | **Tailwind CSS 4** + variables CSS | Rapide à écrire, design tokens centralisés via `@theme` |
| Rendu | **Server Components par défaut**, pages générées statiquement (SSG) | HTML pré-généré → rapide et bon pour le SEO. `"use client"` seulement quand c'est indispensable. |
| Animations | CSS d'abord, **Motion** (ex-Framer Motion) pour les animations avancées | Respecter `prefers-reduced-motion` |
| 3D (optionnel) | **React Three Fiber** | Seulement si un besoin réel apparaît, chargé à la demande |
| Contenu | **MDX** avec frontmatter, validé par **Zod** | Contenu versionné dans le repo, typé |
| Images | `next/image` | Redimensionnement, lazy loading et formats modernes automatiques |
| Polices | `next/font` | Auto-hébergées, pas de saut de mise en page |
| Métadonnées / SEO | API `metadata` / `generateMetadata` de Next | Titre, description, Open Graph par page |
| Lint / format | **ESLint** (config Next) + **Prettier** (+ plugin Tailwind pour trier les classes) | Style homogène |
| Gestionnaire de paquets | **pnpm** | Rapide, lockfile fiable |
| Hébergement | **Vercel** | Créateur de Next.js : zéro configuration, previews par PR |
| CI | **GitHub Actions** | Lint + typecheck + build sur chaque PR |

## Versions

- Node.js ≥ 22 LTS (fichier `.nvmrc` à créer à l'initialisation)
- pnpm ≥ 9

## Points de vigilance

- **Limiter le JavaScript client** : un composant ne devient Client Component (`"use client"`) que s'il a besoin d'état, d'effets ou d'événements navigateur. Placer `"use client"` le plus bas possible dans l'arbre.
- **Tout générer statiquement** : utiliser `generateStaticParams` pour les pages projets ; éviter les fonctions qui rendent une page dynamique (`cookies()`, `headers()`…) sans raison.
- **Charger les librairies lourdes à la demande** (`next/dynamic`) : 3D, carrousels, etc.

## Alternatives écartées

- **Astro** : plus léger pour un site vitrine, mais moins valorisant pour montrer une compétence React/Next.
- **Vite + React (SPA)** : mauvais SEO, routing et métadonnées à gérer soi-même.
- **SvelteKit / Nuxt** : bons outils, mais écosystème et marché de l'emploi plus réduits que React.
