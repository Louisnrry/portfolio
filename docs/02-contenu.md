# 02 — Contenu

## Plan du site (proposé)

```
/                → Accueil (hero, aperçu des projets, CTA contact)
/projets         → Liste de tous les projets (filtrables par catégorie)
/projets/[slug]  → Étude de cas d'un projet
/a-propos        → Parcours, compétences, CV
/contact         → Liens et formulaire (ou simple mailto)
/404             → Page introuvable
```

## Accueil

- **Hero** : nom, titre en une ligne, phrase d'accroche, bouton vers les projets et vers le contact
- **Projets mis en avant** : 3 à 4 projets (champ `featured: true`)
- **Compétences clés** : 5 compétences (titre + court paragraphe) écrites sur la neige de la montagne, dans `src/data/skills.ts` (voir [05-design.md](05-design.md), « Le parcours des compétences »)
- **Phrase du sommet** : « Welcome to my world » (texte de Louis), en lettres 3D qui sortent de la mer de nuages au loin à l'arrivée au sommet, dans `src/data/welcome.ts` (si elle change : relancer `pnpm welcome:letters`) (voir [05-design.md](05-design.md), « La descente en parapente »)
- **Pied de page** : liens sociaux, copyright, lien vers le code source du site

## Fiche projet

Chaque projet est un fichier `content/projects/<slug>.mdx` avec ce frontmatter (validé par un schéma Zod dans `src/lib/projects.ts`) :

```yaml
---
title: "Nom du projet"
slug: "nom-du-projet"
date: 2026-01-15          # date de fin ou de publication
category: "web"           # web | design | 3d | autre
tags: ["Next.js", "Figma"]
summary: "Une phrase qui résume le projet."
cover: "/projects/nom-du-projet/cover.jpg"  # image principale (16:9), dans public/
role: "Développeur front-end"
duration: "3 semaines"
links:
  live: "https://..."     # optionnel
  repo: "https://..."     # optionnel
featured: true
draft: false
---
```

Corps de la fiche (structure recommandée) :

1. **Contexte** — le problème ou la demande
2. **Mon rôle** — ce que j'ai fait concrètement
3. **Démarche** — étapes, choix, outils
4. **Résultat** — visuels, chiffres, retours
5. **Ce que j'en retiens**

## À propos

- Photo
- Court texte de présentation (5–8 lignes)
- Parcours (formations, expériences) sous forme de frise
- Compétences groupées (langages, outils, soft skills)
- CV en PDF : `public/cv-louis-nourry.pdf`

## Contenus à fournir par Louis

- [ ] Texte d'accroche et bio
- [ ] Liste des projets (titre, résumé, visuels, liens)
- [ ] Photo
- [ ] CV PDF
- [ ] Liens réseaux (LinkedIn, GitHub, autres)
- [ ] Adresse email de contact publique
