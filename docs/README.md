# Documentation du portfolio

Point d'entrée de toute la documentation du projet. Avant de contribuer (humain ou agent IA), lis ces fichiers dans l'ordre :

| # | Fichier | Contenu |
|---|---------|---------|
| 1 | [01-vision.md](01-vision.md) | Objectif du portfolio, public visé, périmètre |
| 2 | [02-contenu.md](02-contenu.md) | Pages, sections et contenus attendus |
| 3 | [03-stack-technique.md](03-stack-technique.md) | Technologies choisies et pourquoi |
| 4 | [04-architecture.md](04-architecture.md) | Arborescence du code et organisation |
| 5 | [05-design.md](05-design.md) | Direction artistique, design tokens, accessibilité |
| 6 | [06-installation.md](06-installation.md) | Lancer le projet en local |
| 7 | [07-conventions.md](07-conventions.md) | Code, commits, branches, pull requests |
| 8 | [08-deploiement.md](08-deploiement.md) | Mise en ligne et CI |
| 9 | [09-roadmap.md](09-roadmap.md) | Étapes du projet et tâches à venir |
| 10 | [10-scroll.md](10-scroll.md) | Expérience de scroll (vertical + horizontal) |
| 11 | [11-back-office.md](11-back-office.md) | Modifier les contenus depuis `/admin`, en local |
| 12 | [12-textes.md](12-textes.md) | Textes du site, rédigés par Louis |
| — | [audits/](audits/) | Audits du site (UX, 16 décembre 2026 : [premier](audits/2026-12-16-ux.md), [second](audits/2026-12-16-ux-2.md)) |
| — | [decisions/](decisions/) | Journal des décisions techniques (ADR) |

## Statut

> 🟡 **Socle technique en place, accueil en cours** : arrivée (fleurs dessinées trait par trait, qui s'écartent sur le nom écrit à l'encre), plongée au scroll dans le point du « i », montagne 3D dans le noir et parcours des 5 compétences écrites sur sa neige, puis montée au sommet et descente en parapente dans les nuages. La page « Projets » s'écrit dans le nuage, et le projet 1 a sa page. Puis on repart du pied de la montagne, sous les nuages, et on remonte le couloir jusqu'à la dernière page blanche, « À propos ». Sa dernière phrase mène à la page de contact (formulaire). Pas encore de menu, mais ses textes sont rédigés ([12-textes.md](12-textes.md)). Stack validée : **Next.js + Tailwind**. Les autres choix marqués *« proposé »* ou *« à définir »* ne sont pas encore validés.

## Règle d'or

Les règles Git (commit à chaque changement, push seulement avec accord) sont dans [`CLAUDE.md`](../CLAUDE.md).

Toute décision qui change la stack, l'architecture ou le design doit être documentée **ici** (mise à jour du fichier concerné + nouvel ADR si nécessaire) dans la même pull request que le code.
