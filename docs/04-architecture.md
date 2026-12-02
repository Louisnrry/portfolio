# 04 — Architecture

> Arborescence cible une fois le projet Astro initialisé (proposée).

```
portfolio/
├── docs/                    # Cette documentation
├── public/                  # Fichiers servis tels quels (favicon, CV, robots.txt)
├── src/
│   ├── assets/              # Images optimisées par Astro
│   ├── components/
│   │   ├── ui/              # Briques génériques (Button, Tag, Card…)
│   │   └── sections/        # Sections de page (Hero, ProjectGrid, Footer…)
│   ├── content/
│   │   └── projects/        # Un dossier par projet : index.mdx + images
│   ├── content.config.ts    # Schémas Zod des collections
│   ├── data/                # Données statiques (site.ts : nom, liens sociaux, nav)
│   ├── layouts/             # BaseLayout (head, SEO, header, footer)
│   ├── pages/               # Routes (index, projets, a-propos, contact, 404)
│   ├── styles/              # global.css + design tokens
│   └── utils/               # Fonctions utilitaires (tri, formatage de dates…)
├── .github/workflows/       # CI
├── astro.config.mjs
├── package.json
├── tsconfig.json
└── README.md
```

## Principes

1. **Le contenu est séparé du code.** Textes et projets dans `src/content/` et `src/data/`, jamais en dur dans les composants.
2. **Composants petits et prévisibles.** Un composant = un rôle. Props typées.
3. **Zéro JS par défaut.** Ajouter un îlot client (`client:visible`, etc.) seulement quand c'est indispensable, et le justifier dans la PR.
4. **SEO centralisé.** Titre, description, Open Graph et URL canonique gérés dans `BaseLayout` via des props.
5. **Accessibilité native.** HTML sémantique d'abord (`header`, `main`, `nav`, `article`), ARIA seulement en complément.

## Ajouter un projet

1. Créer `src/content/projects/<slug>/index.mdx`
2. Remplir le frontmatter (voir [02-contenu.md](02-contenu.md))
3. Placer les images dans le même dossier
4. `pnpm dev` → vérifier `/projets/<slug>`
