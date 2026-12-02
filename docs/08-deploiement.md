# 08 — Déploiement

> Statut : **proposé**.

## Hébergement

**Vercel** (offre gratuite) relié au repo GitHub :

- Push sur `main` → déploiement en production
- Chaque pull request → URL de preview automatique
- Commande de build : `pnpm build` — dossier de sortie : `dist/`

Alternatives équivalentes : Netlify, Cloudflare Pages, GitHub Pages (via action `withastro/action`).

## Nom de domaine

_À définir._ Une fois acheté : l'ajouter dans Vercel et renseigner `site` dans `astro.config.mjs` (nécessaire pour le sitemap et les URLs canoniques).

## Intégration continue (GitHub Actions)

Workflow `.github/workflows/ci.yml` à créer, déclenché sur chaque PR et push sur `main` :

1. `pnpm install --frozen-lockfile`
2. `pnpm lint`
3. `pnpm check`
4. `pnpm build`

## Checklist avant mise en production

- [ ] Lighthouse ≥ 95 sur les 4 catégories
- [ ] Balises meta + image Open Graph sur chaque page
- [ ] `sitemap.xml` (`@astrojs/sitemap`) et `robots.txt`
- [ ] Favicon et icônes
- [ ] Page 404
- [ ] Aucun lien cassé
- [ ] Testé sur Safari iOS, Chrome Android, Chrome/Firefox/Safari desktop
