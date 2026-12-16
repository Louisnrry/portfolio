# 09 — Roadmap

## Étape 0 — Cadrage (en cours)

- [x] Création du repo GitHub
- [x] Documentation initiale (`docs/`)
- [ ] Répondre aux questions ouvertes ([01-vision](01-vision.md), [05-design](05-design.md))
- [x] Valider la stack : Next.js + Tailwind (ADR 0001)
- [x] Direction artistique : l'encre, noir et blanc, animations et 3D (ADR 0002)
- [x] Scroll mixte vertical + horizontal (ADR 0003)

## Étape 1 — Socle technique

- [x] Initialiser Next.js (App Router) + TypeScript strict + Tailwind
- [x] ESLint, Prettier, `.nvmrc`
- [x] CI GitHub Actions
- [ ] Connexion Vercel + premier déploiement
- [x] `layout.tsx` racine avec metadata SEO par défaut
- [x] Socle animation : GSAP + `useGSAP`, Lenis synchronisé avec ScrollTrigger
- [x] Socle 3D : canvas global R3F chargé à la demande, `useEffectsLevel()`
- [ ] Baisse automatique du niveau d'effets si les FPS chutent (`PerformanceMonitor`)

## Étape 2 — Design et prototypes d'encre

- [ ] Maquettes Figma (mobile + desktop) des pages principales
- [ ] Choix des typographies
- [ ] Design tokens définitifs (couleurs encre/papier, courbes et durées)
- [x] Hero : fleur dessinée trait par trait, branches puis pétales (découpage en traits + carte de tracé + shader)
- [ ] Fleur : régler le rythme (durée, ordre des traits) et décider si elle suit le scroll
- [x] Nom « Louis Nourry » écrit à l'encre (SF Pro, d'après la maquette Figma), fendu par le curseur comme de l'encre dans l'eau
- [x] Plongée au scroll dans le point du « i » jusqu'au noir, scroll bloqué pendant l'arrivée
- [x] Montagne 3D noir et blanc (type Everest) : modèle Blender + exports GLB Complet / Allégé + rendu Statique
- [x] Montagne intégrée dans la section noire (Depths), avec ses flocons (voir [05-design](05-design.md#la-montagne))
- [x] Montagne haute définition : relief fin, cartes de relief et de données 2048 px, matières roche / neige Poly Haven, plus de facettes de près
- [x] Parcours des compétences sur la montagne : plongée dans 5 patchs de neige, pages écrites à l'encre (voir [05-design](05-design.md#le-parcours-des-compétences))
- [x] Un dessin à l'encre par compétence, peint avec le texte
- [x] Descente en parapente après les compétences : montée au sommet, descente du couloir à la première personne, mer de nuages qui finit en page blanche (voir [05-design](05-design.md#la-descente-en-parapente))
- [x] Section **Projets** dans le nuage, sur la page blanche (voir [05-design](05-design.md#la-page--projets--dans-le-nuage))
- [ ] Projets 2 et 3, et visuels du projet 1
- [x] Départ au pied de la montagne, sous les nuages, et remontée du couloir de la descente jusqu'à la page blanche du sommet (voir [05-design](05-design.md#la-remontée-sous-les-nuages))
- [x] **À propos** sur la dernière page blanche, au sommet (voir [05-design](05-design.md#la-page--à-propos--au-sommet))
- [x] **Contact** : dernière phrase d'« À propos » et page `/contact`
- [x] Textes des 5 compétences (dans le [back-office](11-back-office.md))
- [ ] Prototype : encre qui se diffuse
- [ ] Prototype : texte qui boit l'encre
- [ ] Prototype : transition de page en lavis
- [x] Tous les textes fendus par le curseur comme le nom (fente plus fine sur les petits textes)
- [x] Curseur d'encre : rond + petite traînée (shaders maison)
- [ ] Storyboard de scroll de chaque page (axes, longueurs, transitions — voir [10-scroll](10-scroll.md))
- [ ] Prototype : section horizontale épinglée + changement d'axe en lavis (desktop et mobile)
- [ ] Composants UI de base

## Étape 3 — Pages et contenu

- [ ] Accueil — arrivée en place (fleurs collées → écartement → nom écrit à l'encre ; nom et fleurs fendus par le curseur comme de l'encre dans l'eau) ; reste du contenu à venir (nom en `<h1>` masqué pour les lecteurs d'écran) ; textes, projets et contact à remettre plus tard
- [x] Chargement des projets MDX (`src/lib/projects.ts`) + page de chaque projet
- [x] Menu : Mes compétences, Mes projets, Me contacter (premier écran de l'accueil, étapes « Projets » et « À propos », pages de projet et contact, choix de Louis)
- [x] Mention de l'activité sous le nom
- [x] Invitation à scroller en bas de l'arrivée
- [x] À propos (étape de l'accueil) ; formation à fournir
- [x] Contact : page et formulaire
- [x] Contact : limite d'envois du formulaire
- [x] Contact : compte Resend et variables d'environnement en local
- [ ] Contact : variables d'environnement et serveur web devant Next.js sur l'hébergement (ADR 0005)
- [ ] 404
- [x] Back-office local `/admin` : compétences et projets (ADR 0004)
- [ ] Back-office : ajouter chaque nouveau contenu quand il arrive sur le site
- [x] Rédaction des textes ([12-textes](12-textes.md)), hors `TODO(contenu)`
- [ ] Intégration des vrais contenus

## Étape 4 — Finitions

- [ ] Intégration des animations et effets validés sur toutes les pages
- [ ] Niveaux Allégé et Statique (mobile, GPU faible, `prefers-reduced-motion`, sans WebGL)
- [ ] Audit accessibilité et performance (FPS sur appareils réels)
- [ ] Checklist de mise en production ([08-deploiement](08-deploiement.md))
- [ ] Nom de domaine

## Plus tard (v2)

- Version anglaise
- Blog
- Effets sonores discrets (pinceau, goutte), désactivés par défaut
