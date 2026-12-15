# 01 — Vision

## Objectif

Créer le portfolio personnel de Louis Nourry : un site qui présente son profil, ses projets et ses compétences, et qui donne envie de le contacter.

## Public visé

- Recruteurs et entreprises (stage, alternance, emploi)
- Clients potentiels (missions freelance)
- Autres développeurs / créatifs

## Ce que le site doit accomplir

1. **Faire comprendre en moins de 10 secondes** qui est Louis et ce qu'il fait.
2. **Montrer des projets concrets** avec contexte, rôle, résultat et visuels.
3. **Faciliter le contact** (email, LinkedIn, GitHub, CV téléchargeable).
4. **Refléter le niveau technique** : le site lui-même est un projet de démonstration (rapide, soigné, accessible).
5. **Marquer les esprits** : une direction artistique forte autour de l'encre, en noir et blanc, avec des animations et de la 3D très poussées (voir [05-design.md](05-design.md)).

## Critères de réussite

- Score Lighthouse ≥ 85 en Performance (3D et animations comprises), ≥ 95 en Accessibilité, Bonnes pratiques et SEO
- 60 FPS sur desktop, ≥ 30 FPS sur mobile milieu de gamme
- Contenu lisible et site utilisable même sans WebGL ni animations
- Lisible et utilisable sur mobile (dès 360 px de large)
- Temps de chargement initial < 2 s en 4G
- Contenu modifiable sans toucher aux composants (fichiers de contenu séparés)

## Hors périmètre (v1)

- Blog (envisageable en v2)
- Back-office en ligne / CMS (un back-office local existe : voir [11-back-office.md](11-back-office.md))
- Comptes utilisateurs
- Multilingue (envisageable en v2 : FR + EN)

## Questions ouvertes

- [x] Positionnement principal : **automatisation des tâches répétitives, avec n8n et l'IA**
- [x] Ton : expérimental / créatif — DA « encre », noir et blanc, animations et 3D poussées
- [ ] Nom de domaine ?
- [x] Langue principale du site : **français** (textes dans [12-textes.md](12-textes.md))
