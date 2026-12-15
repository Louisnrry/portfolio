# 11 — Back-office

> Statut : **accepté** (voir [decisions/0004-back-office-local.md](decisions/0004-back-office-local.md)).

Page `/admin` pour modifier les contenus du site sans toucher au code. Elle n'existe que sur l'ordinateur de Louis, pendant que `pnpm dev` tourne : le site construit (`pnpm build`) ne la contient pas.

## Utilisation

1. `pnpm dev`, puis ouvrir http://localhost:3000/admin
2. Modifier les textes. L'aperçu montre la page à la taille d'un ordinateur (1440 × 900) et d'un téléphone (390 × 664), et prévient si le texte dépasse de l'écran.
3. **Enregistrer** écrit le fichier de contenu et crée un commit avec ce seul fichier. Recharger le site pour voir le nouveau texte.
4. **Publier** liste les commits pas encore sur GitHub (contenu **et** code), puis les envoie (`git push`) sur clic. Rien ne part sans ce clic.

## Contenus modifiables

| Contenu | Page | Fichier | Contraintes |
|---------|------|---------|-------------|
| Compétences | `/admin/competences` | `src/data/skills.json` | Exactement 5 (une par patch de neige), titre et texte obligatoires. Le dessin (`drawing`) n'est pas modifiable, mais il suit sa compétence quand on la déplace |
| Projets | `/admin/projets` | `content/projects/<slug>.mdx` | Nom, phrase, chiffre fort, résumé et texte de la page. Les chiffres, outils et liens se modifient dans le fichier ; un nouveau projet = un nouveau fichier. Pas d'aperçu : liens vers le site |

**Quand un nouveau contenu arrive sur le site, l'ajouter au back-office dans la même tâche.**

## Fonctionnement

- **Routes en `.dev.tsx`** : `next.config.ts` n'ajoute cette extension que pour `next dev`. Au build, `/admin` n'est pas une route (404) et son code n'est pas embarqué.
- **Local seulement** : le serveur de dev est joignable depuis le réseau (test sur téléphone). `isLocalRequest()` refuse toute adresse autre que localhost ; chaque page et chaque Server Action doit l'appeler.
- **Git** : `src/lib/admin/repo.ts` lit, écrit et commite un fichier de contenu, et envoie sur GitHub. Le travail en cours dans d'autres fichiers n'est jamais embarqué dans le commit.
- **Aperçu** : `SkillText` (textes et dessin) est partagé entre le site et l'aperçu. Ses tailles sont en `cqw` : largeur de l'écran sur le site, largeur de l'écran simulé dans l'aperçu.

## Ajouter un contenu

1. Mettre les données dans un fichier JSON de `src/data/`, lu par un module TypeScript typé (modèle : `skills.json` + `skills.ts`).
2. Écrire sa vérification dans `src/lib/admin/` (modèle : `skills.ts`).
3. Créer `src/app/admin/<contenu>/page.dev.tsx` et `actions.ts`, avec `isLocalRequest()` dans les deux.
4. Ajouter le lien dans `sections` (`src/app/admin/layout.dev.tsx`) et la ligne dans le tableau ci-dessus.
