# 03 — Stack technique

> Statut : **proposé** — à valider (voir [decisions/0001-choix-de-la-stack.md](decisions/0001-choix-de-la-stack.md)).

| Besoin | Choix proposé | Pourquoi |
|--------|---------------|----------|
| Framework | **Astro 5** | Site majoritairement statique → HTML généré, quasi zéro JS par défaut, excellentes perfs et SEO. Content Collections idéales pour les projets. |
| Langage | **TypeScript** (strict) | Typage du contenu et des composants, moins d'erreurs |
| Styles | **Tailwind CSS 4** + variables CSS | Rapide à écrire, design tokens centralisés |
| Interactivité | Composants Astro + îlots (React ou vanilla) uniquement si nécessaire | Garder le JS minimal |
| Animations | CSS d'abord, **Motion** ou **GSAP** si besoin avancé | Respecter `prefers-reduced-motion` |
| Contenu | Markdown / MDX via **Astro Content Collections** | Contenu versionné dans le repo, validé par schéma Zod |
| Images | `astro:assets` (`<Image />`) | Redimensionnement et formats modernes (AVIF/WebP) automatiques |
| Lint / format | **ESLint** + **Prettier** | Style homogène |
| Gestionnaire de paquets | **pnpm** | Rapide, lockfile fiable |
| Hébergement | **Vercel** (ou Netlify / GitHub Pages) | Déploiement auto à chaque push, previews par PR |
| CI | **GitHub Actions** | Lint + typecheck + build sur chaque PR |

## Versions

- Node.js ≥ 22 LTS (fichier `.nvmrc` à créer à l'initialisation)
- pnpm ≥ 9

## Alternatives écartées (pour l'instant)

- **Next.js** : plus lourd pour un site statique ; pertinent seulement si besoin d'app/API.
- **HTML/CSS pur** : simple mais pas de gestion de contenu ni de composants.
- **CMS headless** : inutile tant qu'une seule personne édite le contenu.
