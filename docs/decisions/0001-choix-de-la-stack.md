# 0001 — Choix de la stack

- Statut : Accepté
- Date : 2026-12-02

## Contexte

Le portfolio est un site principalement statique (pages de présentation + fiches projets), maintenu par une seule personne. Priorités : performance, SEO, facilité d'ajout de projets, coût d'hébergement nul — et valoriser une compétence technique recherchée.

Options étudiées : Next.js, Astro, Vite + React (SPA), SvelteKit, Nuxt, React Router 7, générateurs statiques (Hugo, Eleventy).

## Décision

**Next.js (App Router) + TypeScript + Tailwind CSS**, contenu en MDX, déployé sur Vercel. Détails dans [03-stack-technique.md](../03-stack-technique.md).

## Conséquences

- ✅ Le site démontre une maîtrise de React/Next, très demandée
- ✅ Écosystème riche pour les animations (Motion) et la 3D (React Three Fiber)
- ✅ Évolutif : blog, formulaire de contact avec API, i18n possibles sans changer d'outil
- ✅ Hébergement gratuit sur Vercel avec previews par PR
- ⚠️ Plus de JavaScript envoyé que nécessaire si on abuse des Client Components → règle : Server Components par défaut
- ⚠️ App Router plus complexe à apprendre (Server/Client Components, cache)
- ⚠️ Pas d'édition de contenu hors du repo (pas de CMS)
