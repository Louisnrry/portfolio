# 02 — Contenu

> Les textes rédigés sont dans [12-textes.md](12-textes.md). Ce fichier décrit leur place et leur format.

## Plan du site

```
/                → Accueil : tout le parcours (arrivée, compétences, projets, à propos, contact)
/projets/[slug]  → Page d'un projet
/404             → Page introuvable
```

« Projets », « À propos » et « Contact » sont des **étapes du parcours de l'accueil**, pas des pages à part : le menu, toujours visible, y mène.

## Accueil

Dans l'ordre du scroll (voir [10-scroll.md](10-scroll.md)) :

1. **Arrivée** : nom, fleurs et phrase d'accroche sous le nom
2. **Compétences** : 5 compétences (titre + court paragraphe) écrites sur la neige de la montagne, dans `src/data/skills.json`, modifiables depuis le [back-office](11-back-office.md) (voir [05-design.md](05-design.md), « Le parcours des compétences »)
3. **Projets** : sur la page blanche **dans le nuage**, en descendant. 3 projets numérotés : nom, une phrase, un chiffre fort, lien « Voir le projet ». Seul le premier est rédigé
4. **À propos** : sur la dernière page blanche, au sommet
5. **Contact** : juste après « À propos ». Formulaire de 3 champs (nom, e-mail, tâche à ne plus faire), message de confirmation et autres moyens de contact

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

Corps de la page (structure du premier projet, « Veille IA automatisée ») :

1. **Résumé**
2. **En chiffres** : 3 ou 4 chiffres forts
3. **Le problème**
4. **La solution**
5. **Un exemple réel**, daté et chiffré
6. **En cas de panne**
7. **Ce que ça peut devenir pour vous** : ouvrir vers les besoins du visiteur
8. **Mon rôle** et **outils**
9. **Visuels** et **liens**
10. **Fin de page** : renvoi vers le contact

Le frontmatter ci-dessus date d'avant ce texte : il reste à l'adapter (chiffre fort affiché sur l'accueil, catégorie « automatisation ») au moment de construire les projets.

## Contenus à fournir par Louis

- [x] Texte d'accroche et présentation
- [x] Textes du projet 1, « Veille IA automatisée »
- [ ] Projets 2 et 3
- [ ] Visuels du projet 1 : calendrier Notion, fiche article, workflow n8n, vidéo de démonstration
- [ ] Lien du post LinkedIn du projet 1
- [ ] Formation
- [x] GitHub
- [ ] LinkedIn et adresse e-mail de contact publique
- [ ] Photo et CV PDF (absents des textes fournis : à confirmer s'ils sont toujours voulus)

## Questions ouvertes

- [ ] Envoi du formulaire de contact : le site est statique, il faut choisir un service ou une route serveur (ADR à écrire)
