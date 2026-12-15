# 06 — Installation locale

## Prérequis

- [Node.js](https://nodejs.org/) ≥ 22 (conseillé : via `nvm` ou `fnm`)
- [pnpm](https://pnpm.io/) 10 : `corepack enable` (si la commande échoue faute de droits, `npx pnpm@10 <commande>` fonctionne aussi)
- Python 3, seulement pour régénérer les textures de la fleur (`pnpm flower:setup` installe numpy, Pillow, scipy et scikit-image dans `scripts/flower/.venv`). Sur Windows : `winget install Python.Python.3.13` (le raccourci « python » du Microsoft Store ne suffit pas). Les commandes `flower:*` passent par `scripts/flower/run.mjs`, qui trouve le bon Python sur Windows comme sur Mac.
- [Blender](https://www.blender.org/) 5.3, seulement pour modifier la montagne (`assets/mountain/mountain.blend`, voir [05-design](05-design.md#la-montagne))
- Git

## Démarrer

```bash
git clone https://github.com/Louisnrry/portfolio.git
cd portfolio
pnpm install
pnpm dev
```

Le site est accessible sur http://localhost:3000, et le [back-office](11-back-office.md) sur http://localhost:3000/admin.

## Scripts

| Commande | Rôle |
|----------|------|
| `pnpm dev` | Serveur de développement avec rechargement à chaud |
| `pnpm build` | Build de production dans `.next/` |
| `pnpm start` | Sert le build de production en local |
| `pnpm typecheck` | Génère les types des routes (`next typegen`) puis vérifie les types (`tsc --noEmit`) |
| `pnpm lint` | ESLint |
| `pnpm format` | Prettier (écriture) — `pnpm format:check` pour vérifier |
| `pnpm flower:setup` | Une fois : crée l'environnement Python du script de la fleur |
| `pnpm flower:map` | Régénère `public/flower/*` et `src/data/flower.json` depuis `assets/flower/source.webp` |

## Travailler sur Windows et sur Mac

Le projet se travaille sur les deux systèmes ; **GitHub fait le lien** entre les machines : `git pull` avant de commencer, commit + push en finissant.

- **Fins de ligne** : `.gitattributes` impose LF partout (binaires exclus). Rien à régler, même avec `core.autocrlf=true` sur Windows.
- **Ne pas placer le projet dans un dossier synchronisé** (OneDrive, iCloud Drive, Dropbox) : la synchro peut corrompre `.git` et sature sur `node_modules`. Exemple : `C:\Users\<nom>\dev\portfolio` sur Windows, `~/dev/portfolio` sur Mac.
- **pnpm** : à partir de Node 25, corepack n'est plus fourni avec Node ; installer pnpm avec `npm install -g pnpm@10`.

## Aperçu avec Claude Code

`.claude/launch.json` déclare le serveur de dev (`dev`, port 3000, lancé via `npx pnpm@10.34.9 dev`) pour que l'aperçu intégré de Claude Code puisse démarrer le site.

## Dépannage

- Une modification de `src/app/globals.css` n'apparaît pas ? Turbopack garde parfois l'ancienne version en cache : relancer `pnpm dev`.

## Tester les niveaux d'effets

Ajouter `?effects=full`, `?effects=lite` ou `?effects=static` à l'URL pour forcer un niveau (sinon il est choisi automatiquement : `prefers-reduced-motion`, WebGL, taille d'écran, nombre de cœurs).

## Variables d'environnement

Seul le formulaire de contact en a besoin ([ADR 0005](decisions/0005-formulaire-de-contact.md)). Sans elles, le site fonctionne, mais l'envoi affiche « Le message n'est pas parti ».

1. Créer un compte sur [resend.com](https://resend.com) **avec l'adresse qui doit recevoir les messages**, puis une clé API.
2. Copier `.env.example` dans `.env.local` (non versionné) et remplir `RESEND_API_KEY` et `CONTACT_EMAIL` (l'adresse du compte).
3. Relancer `pnpm dev`. En ligne, ajouter les mêmes variables chez l'hébergeur.

 Seules les variables préfixées `NEXT_PUBLIC_` sont exposées au navigateur : ne jamais y mettre de secret.
