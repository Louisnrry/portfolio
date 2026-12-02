# 05 — Design

> Statut : **à définir**. Les maquettes de référence (Figma) seront liées ici.

## Maquettes

- Lien Figma : _à ajouter_

## Design tokens

Toutes les valeurs visuelles passent par des variables CSS dans `src/app/globals.css` (bloc `@theme` de Tailwind 4). Aucune couleur ou taille « en dur » dans les composants.

```css
:root {
  /* Couleurs — à définir */
  --color-bg: #ffffff;
  --color-fg: #111111;
  --color-muted: #6b6b6b;
  --color-accent: #3b5bdb;
  --color-border: #e5e5e5;

  /* Typographie */
  --font-sans: "Inter", system-ui, sans-serif;
  --font-display: var(--font-sans);

  /* Espacements (échelle de 4 px) */
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-4: 1rem;
  --space-8: 2rem;
  --space-16: 4rem;

  /* Rayons */
  --radius-sm: 4px;
  --radius-md: 8px;
}

@media (prefers-color-scheme: dark) {
  :root {
    --color-bg: #0e0e0e;
    --color-fg: #f2f2f2;
    --color-muted: #9a9a9a;
    --color-border: #262626;
  }
}
```

## Points de rupture (responsive)

| Nom | Largeur min |
|-----|-------------|
| `sm` (Tailwind) | 640 px |
| `md` | 768 px |
| `lg` | 1024 px |
| `xl` | 1280 px |

Conception **mobile first**.

## Accessibilité (obligatoire)

- Contraste texte ≥ 4.5:1 (AA)
- Navigation complète au clavier, focus visible
- Toutes les images informatives ont un `alt` ; décoratives : `alt=""`
- Animations désactivées ou réduites si `prefers-reduced-motion: reduce`
- Un seul `<h1>` par page, hiérarchie de titres respectée
- Lien « Aller au contenu » en début de page

## Questions ouvertes

- [ ] Palette de couleurs
- [ ] Typographies (titres / texte)
- [ ] Mode sombre : automatique, bouton de bascule, ou les deux ?
- [ ] Style des visuels de projets (mockups, captures brutes, rendus 3D…)
