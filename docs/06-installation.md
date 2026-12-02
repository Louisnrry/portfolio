# 06 — Installation locale

> Ces commandes s'appliqueront une fois le projet Astro initialisé (voir [09-roadmap.md](09-roadmap.md), étape 1).

## Prérequis

- [Node.js](https://nodejs.org/) ≥ 22 (conseillé : via `nvm` ou `fnm`)
- [pnpm](https://pnpm.io/) ≥ 9 : `corepack enable`
- Git

## Démarrer

```bash
git clone https://github.com/Louisnrry/portfolio.git
cd portfolio
pnpm install
pnpm dev
```

Le site est accessible sur http://localhost:4321.

## Scripts

| Commande | Rôle |
|----------|------|
| `pnpm dev` | Serveur de développement avec rechargement à chaud |
| `pnpm build` | Build de production dans `dist/` |
| `pnpm preview` | Sert le build de production en local |
| `pnpm check` | Vérification des types Astro/TypeScript |
| `pnpm lint` | ESLint |
| `pnpm format` | Prettier (écriture) |

## Variables d'environnement

Aucune pour l'instant. Si besoin plus tard : `.env` (non versionné) + `.env.example` (versionné, sans valeurs secrètes).
