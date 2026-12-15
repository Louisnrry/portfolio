# 0004 — Back-office local sur mesure

- Statut : Accepté
- Date : 2026-12-15

## Contexte

Louis veut modifier les contenus du site sans toucher au code. Le back-office était hors périmètre de la v1 ([01-vision](../01-vision.md)). Le site n'est pas encore déployé et une seule personne le modifie.

## Décision

- Une page `/admin` **sur mesure**, disponible **uniquement en local** avec `pnpm dev`.
- Les contenus restent des **fichiers du repo** : enregistrer crée un commit, publier (`git push`) est un clic séparé.
- Première version : les compétences. Les autres contenus s'ajoutent au fur et à mesure qu'ils arrivent sur le site.

Détails dans [11-back-office.md](../11-back-office.md).

## Conséquences

- ✅ Site toujours statique ; ni base de données, ni connexion à gérer, ni nouvelle dépendance ; historique complet dans git
- ✅ Rien d'exposé en ligne : la page n'existe pas dans le site construit
- ⚠️ Modification impossible sans l'ordinateur et le repo
- ⚠️ Chaque nouveau type de contenu demande son formulaire
- Écartés : CMS existant (interface peu personnalisable), base de données (service à maintenir), accès en ligne (authentification et déploiement nécessaires)
