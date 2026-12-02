# 0001 — Choix de la stack

- Statut : Proposé
- Date : 2026-12-02

## Contexte

Le portfolio est un site principalement statique (pages de présentation + fiches projets), maintenu par une seule personne. Priorités : performance, SEO, facilité d'ajout de projets, coût d'hébergement nul.

## Décision

Astro + TypeScript + Tailwind CSS, contenu en Markdown/MDX via Content Collections, déployé sur Vercel. Détails dans [03-stack-technique.md](../03-stack-technique.md).

## Conséquences

- ✅ Pages très rapides, quasi pas de JS envoyé au navigateur
- ✅ Ajouter un projet = ajouter un fichier
- ✅ Hébergement gratuit avec previews par PR
- ⚠️ Les interactions riches (3D, animations complexes) demanderont des îlots client explicites
- ⚠️ Pas d'édition de contenu hors du repo (pas de CMS)
