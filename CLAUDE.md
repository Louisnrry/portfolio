# CLAUDE.md

Instructions pour les agents IA (Claude Code et autres) qui travaillent sur ce repo.

## Règle de travail Git (obligatoire)

1. **Après chaque changement, faire un commit immédiatement.** Messages au format Conventional Commits, en français (voir [docs/07-conventions.md](docs/07-conventions.md)).
2. **Ne jamais `git push` sans l'accord explicite de Louis.** Après le commit, demander « On push ? » et attendre sa réponse. Chaque push demande un nouvel accord : un « oui » précédent ne vaut pas pour le suivant.

## Avant de modifier quoi que ce soit

- Lire [docs/README.md](docs/README.md), puis le fichier de doc lié à la tâche.
- Stack : **Next.js (App Router) + TypeScript + Tailwind CSS**, avec **GSAP, Lenis, Motion et Three.js / React Three Fiber** pour les animations et la 3D (voir [docs/03-stack-technique.md](docs/03-stack-technique.md)).
- Direction artistique : **l'encre**, noir et blanc (voir [docs/05-design.md](docs/05-design.md)). Tout effet doit prévoir ses niveaux Allégé et Statique.
- Scroll mixte vertical + horizontal : suivre [docs/10-scroll.md](docs/10-scroll.md) (une seule config Lenis/ScrollTrigger, `useGSAP()` pour tout trigger).
- Ne pas changer de stack, de dépendance majeure ou d'architecture sans ADR validé dans `docs/decisions/`.
- Ne jamais inventer de contenu personnel (bio, projets, dates, chiffres) : laisser un `TODO(contenu)` à la place.
- Si un comportement change, mettre à jour `docs/` dans le même commit.
