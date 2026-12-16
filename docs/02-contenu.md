# 02 — Contenu

> Les textes rédigés sont dans [12-textes.md](12-textes.md). Ce fichier décrit leur place et leur format.

## Plan du site

```
/                → Accueil : tout le parcours (arrivée, compétences, projets, à propos, invitation au contact)
/contact         → Formulaire de contact
/projets/[slug]  → Page d'un projet
/404             → Page introuvable
```

« Projets » et « À propos » sont des **étapes du parcours de l'accueil**, pas des pages à part. « Contact » a sa page, où mènent le menu et la dernière phrase d'« À propos ».

## Accueil

Dans l'ordre du scroll (voir [10-scroll.md](10-scroll.md)) :

1. **Arrivée** : nom, fleurs et mention « · création d'automatisations · » sous le nom (`site.title`, dans `src/data/site.ts`). En haut à droite, le menu : « Mes compétences », « Mes projets » (`site.nav`) et le bouton noir « Me contacter » (`contact.cta`). Sur l'accueil, il n'est visible que sur cet écran ; il est aussi sur les pages de projet et sur `/contact`. En bas, en petit : « Scroll to explore » (`site.scrollHint`)
2. **Compétences** : 5 compétences (titre + court paragraphe) écrites sur la neige de la montagne, dans `src/data/skills.json`, modifiables depuis le [back-office](11-back-office.md) (voir [05-design.md](05-design.md), « Le parcours des compétences »)
3. **Projets** : sur la page blanche **dans le nuage**, en descendant. 3 projets numérotés : nom, une phrase, un chiffre fort, lien « Voir le projet ». Seul le premier est rédigé, les deux autres affichent « À venir »
4. **À propos** : sur la dernière page blanche, au sommet
5. **Contact** : dernière phrase d'« À propos », avec un bouton vers la page `/contact`. Formulaire de 3 champs (nom, e-mail, tâche à ne plus faire), message de confirmation et autres moyens de contact

## Fiche projet

Chaque projet est un fichier `content/projects/<slug>.mdx`. Son frontmatter est vérifié par un schéma Zod (`src/lib/projectSchema.ts`) : un champ manquant arrête le build avec un message clair.

```yaml
---
order: 1                        # place dans la liste
title: Nom du projet
summary: Une phrase, sous le nom dans la liste.
highlight: 1 h gagnée par jour  # chiffre fort, à droite dans la liste
intro: Le résumé en tête de la page du projet.
figures:                        # « En chiffres »
  - value: 1 h
    label: gagnée par jour
role: Conception, construction…
tools:
  - n8n
repo: https://github.com/...    # optionnel
---
```

La liste de l'accueil a 3 lignes (`PROJECT_SLOTS`) : celles sans fichier affichent « À venir ». Ajouter un fichier remplit la suivante. Le corps se compose de titres `##` et de paragraphes.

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

Résumé, chiffres, rôle, outils et lien viennent du frontmatter, le reste du corps. La fin de page (« Parlons-en ») reste à ajouter : elle renverra vers `/contact`.

## Contenus à fournir par Louis

- [x] Texte d'accroche et présentation
- [x] Textes du projet 1, « Veille IA automatisée »
- [ ] Projets 2 et 3
- [ ] Visuels du projet 1 : calendrier Notion, fiche article, workflow n8n, vidéo de démonstration
- [ ] Lien du post LinkedIn du projet 1
- [ ] Formation
- [x] GitHub
- [x] LinkedIn et adresse e-mail de contact publique
- [ ] Photo et CV PDF (absents des textes fournis : à confirmer s'ils sont toujours voulus)

## Questions ouvertes

- [x] Envoi du formulaire de contact : par e-mail, avec Resend ([ADR 0005](decisions/0005-formulaire-de-contact.md))
