# 08 — Déploiement

> Statut : **proposé**.

## Hébergement

**Vercel** (offre gratuite) relié au repo GitHub :

- Push sur `main` → déploiement en production
- Chaque pull request → URL de preview automatique
- Framework détecté automatiquement (Next.js) — commande de build : `pnpm build`

Alternatives : Netlify ou Cloudflare Pages (support Next.js correct mais moins complet que Vercel).

## Nom de domaine

_À définir._ Une fois acheté : l'ajouter dans Vercel et renseigner `metadataBase` dans `src/app/layout.tsx` (nécessaire pour les URLs canoniques et les images Open Graph) et l'URL de base dans `sitemap.ts`.

## Intégration continue (GitHub Actions)

Workflow `.github/workflows/ci.yml` à créer, déclenché sur chaque PR et push sur `main` :

1. `pnpm install --frozen-lockfile`
2. `pnpm lint`
3. `pnpm typecheck`
4. `pnpm build`

## Checklist avant mise en production

- [ ] Lighthouse ≥ 85 en Performance, ≥ 95 en Accessibilité, Bonnes pratiques et SEO
- [ ] 60 FPS sur desktop, ≥ 30 FPS sur un mobile milieu de gamme réel
- [ ] Les 3 niveaux d'effets testés (Complet / Allégé / Statique), y compris WebGL désactivé
- [ ] `prefers-reduced-motion` vérifié
- [ ] Balises meta + image Open Graph sur chaque page
- [ ] `sitemap.xml` et `robots.txt` (via `src/app/sitemap.ts` et `robots.ts`)
- [ ] Favicon et icônes
- [ ] Page 404
- [ ] Aucun lien cassé
- [ ] Testé sur Safari iOS, Chrome Android, Chrome/Firefox/Safari desktop
