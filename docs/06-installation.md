# 06 — Installation locale

> Ces commandes s'appliqueront une fois le projet Next.js initialisé (voir [09-roadmap.md](09-roadmap.md), étape 1).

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

Le site est accessible sur http://localhost:3000.

## Scripts

| Commande | Rôle |
|----------|------|
| `pnpm dev` | Serveur de développement avec rechargement à chaud |
| `pnpm build` | Build de production dans `.next/` |
| `pnpm start` | Sert le build de production en local |
| `pnpm typecheck` | Vérification des types (`tsc --noEmit`) |
| `pnpm lint` | ESLint |
| `pnpm format` | Prettier (écriture) |

## Variables d'environnement

Aucune pour l'instant. Si besoin plus tard : `.env.local` (non versionné) + `.env.example` (versionné, sans valeurs secrètes). Seules les variables préfixées `NEXT_PUBLIC_` sont exposées au navigateur : ne jamais y mettre de secret.
