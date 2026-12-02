# 07 — Conventions

## Branches

- `main` : toujours déployable, protégée. Pas de push direct une fois le projet lancé.
- Branches de travail : `<type>/<description-courte>`
  - `feat/hero-section`
  - `fix/menu-mobile`
  - `docs/ajout-adr-stack`
  - `chore/maj-dependances`

## Commits — [Conventional Commits](https://www.conventionalcommits.org/fr/)

```
<type>(<portée optionnelle>): <description à l'impératif>
```

Types : `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `chore`, `ci`.

Exemples :

```
feat(projets): ajoute la page de liste filtrable
fix(header): corrige le menu qui ne se ferme pas sur mobile
docs: met à jour la roadmap
```

## Pull requests

- Une PR = un sujet.
- Titre au format Conventional Commits.
- Description : **quoi**, **pourquoi**, captures d'écran pour tout changement visuel (mobile + desktop).
- La CI doit être verte (lint, typecheck, build).
- Si la PR change une décision documentée → mettre à jour `docs/` dans la même PR.

## Code

- **Nommage**
  - Composants : `PascalCase.tsx` (`ProjectCard.tsx`)
  - Fichiers de route Next : noms imposés (`page.tsx`, `layout.tsx`, `not-found.tsx`)
  - Fichiers utilitaires : `camelCase.ts`
  - Dossiers et slugs de contenu : `kebab-case`
- **Langue** : code et noms de variables en anglais ; contenu du site et documentation en français.
- **TypeScript strict**, pas de `any` sans commentaire justificatif.
- Props des composants typées via un type `Props` ; Server Components par défaut, `"use client"` seulement si nécessaire.
- Classes Tailwind fusionnées avec `cn()` (`clsx` + `tailwind-merge`) quand elles sont conditionnelles.
- Pas de valeur de style en dur : utiliser les tokens (voir [05-design.md](05-design.md)).
- Formatage géré par Prettier — ne pas en débattre en revue.

## Pour les agents IA

- Lire `CLAUDE.md` à la racine (règles de commit/push), puis `docs/README.md` et le fichier concerné avant toute modification.
- Ne pas changer de stack, de dépendance majeure ou d'architecture sans ADR validé.
- Ne jamais inventer de contenu personnel (bio, projets, dates, chiffres) : laisser un `TODO(contenu)` à la place.
- Garder les changements ciblés ; mettre à jour la doc si un comportement change.
