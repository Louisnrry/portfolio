# 0005 — Formulaire de contact : Server Action et Resend

- Statut : Proposé
- Date : 2026-12-15

## Contexte

La page `/contact` a un formulaire. Le site est statique : il faut un moyen de transmettre les messages. Louis veut les recevoir **sur son adresse e-mail**.

## Décision

- Une **Server Action** (`src/app/(site)/contact/actions.ts`) vérifie les champs (Zod), puis envoie l'e-mail par l'API de **[Resend](https://resend.com)** avec `fetch`, sans nouvelle dépendance.
- La clé et l'adresse de réception sont des **variables d'environnement** (`.env.example`), jamais dans le code : l'adresse de Louis n'est pas publique.
- Sans nom de domaine, l'expéditeur est celui de test de Resend (`onboarding@resend.dev`), qui n'écrit qu'à l'adresse du compte : c'est exactement le besoin. « Répondre » écrit au visiteur (`reply_to`).

## Conséquences

- ✅ Aucune dépendance ; la page reste générée au build, le formulaire marche aussi sans JavaScript
- ✅ Changer de service ne touche qu'un fichier (`src/lib/contactEmail.ts`)
- ⚠️ L'hébergement doit exécuter du code serveur (Vercel : oui ; export statique : non)
- ⚠️ Protection contre les robots limitée à un champ piège : ajouter une limite d'envois si du spam arrive
- ⚠️ Les messages passent par un tiers (Resend) : à mentionner dans les mentions légales
- Écartés : webhook n8n (Louis préfère un e-mail direct), Formspree (offre gratuite limitée)
