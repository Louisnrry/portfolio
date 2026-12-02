# 0003 — Scroll mixte vertical et horizontal

- Statut : Accepté
- Date : 2026-12-02

## Contexte

Louis veut une expérience de scroll très particulière, qui alterne passages verticaux et horizontaux, en cohérence avec la DA « encre » (ADR 0002).

## Décision

- Le visiteur scrolle toujours verticalement ; certaines sections sont **épinglées** et transforment ce scroll en déplacement **horizontal**.
- Outils : **GSAP ScrollTrigger** (`pin`, `scrub`, `containerAnimation`, `snap`) synchronisé avec **Lenis**, un seul point de configuration (`providers/SmoothScroll.tsx`).
- Chorégraphies adaptées par `gsap.matchMedia()` : desktop, mobile, `prefers-reduced-motion`.
- Avec `prefers-reduced-motion`, le site redevient une page verticale classique.

Détails dans [10-scroll.md](../10-scroll.md).

## Conséquences

- ✅ Navigation mémorable, au service de la narration (galerie de projets horizontale, changements d'axe mis en scène)
- ⚠️ Plus complexe à rendre accessible (clavier, ancres) → règles dédiées dans 10-scroll.md
- ⚠️ Comportement délicat sur mobile (Safari iOS) → tests sur vrais appareils, repli possible en bande glissable CSS
- ⚠️ Chaque page demande un storyboard de scroll avant développement
