# 0002 — Animations et 3D

- Statut : Accepté
- Date : 2026-12-02

## Contexte

La direction artistique du site est **l'encre** : site majoritairement noir et blanc, avec des animations très poussées et de la 3D (encre qui se diffuse, transitions en lavis, texte qui boit l'encre). Ces effets sont au cœur de l'identité du site, pas un bonus.

Contrainte : rester rapide, accessible et lisible sur mobile.

## Décision

- **3D** : Three.js via React Three Fiber + drei + postprocessing, avec des shaders GLSL maison pour les effets d'encre.
- **Animations** : GSAP (ScrollTrigger, SplitText, `@gsap/react`) pour les timelines et le scroll ; Motion pour les micro-interactions de composants.
- **Défilement** : Lenis synchronisé avec ScrollTrigger.
- **Trois niveaux d'effets** (Complet / Allégé / Statique) choisis automatiquement selon l'appareil, les performances et `prefers-reduced-motion`.

Détails dans [03-stack-technique.md](../03-stack-technique.md) et [05-design.md](../05-design.md).

## Conséquences

- ✅ Rendu unique et mémorable, le site lui-même devient la pièce maîtresse du portfolio
- ✅ Montre des compétences rares (WebGL, shaders, orchestration d'animations)
- ⚠️ Poids JS important → 3D chargée à la demande, budget JS initial < 200 Ko gzip hors 3D
- ⚠️ Score Lighthouse Performance de 95 difficile à garantir → objectif ramené à ≥ 85, les 3 autres catégories restent ≥ 95
- ⚠️ Temps de développement plus long : chaque effet est prototypé avant d'être intégré
- ⚠️ Deux librairies d'animation (GSAP et Motion) → règle stricte de répartition des rôles pour éviter les doublons
