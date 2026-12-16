# 12 — Textes du site

> Statut : **textes fournis par Louis** (15 décembre 2026, ancien `portfolio.md`). Ce fichier fait foi pour la rédaction tant qu'un texte n'est pas intégré au site ; ensuite, c'est le fichier de contenu (`src/data/`, `content/`) qui fait foi. Ne rien reformuler ni compléter sans Louis : les manques restent en `TODO(contenu)`.

| Texte | Où sur le site | Intégré |
|-------|----------------|---------|
| Menu | Écran d'arrivée, pages de projet et contact, en haut à droite | Oui (`src/data/site.ts`, `src/data/contact.ts`) |
| Arrivée | Sous le nom | Oui, dans une version plus récente (`src/data/site.ts`) |
| Compétences | 5 pages de neige | Oui, dans une version plus récente (`src/data/skills.json`) |
| Projets | Page blanche dans le nuage, en descendant | Oui (`content/projects/`) |
| À propos | Dernière page blanche, au sommet | Oui, sauf formation, masquée (`src/data/about.ts`) |
| Contact | Dernière phrase d'« À propos » et page `/contact` | Oui (`src/data/contact.ts`) |
| Veille IA automatisée | Page du projet | Oui, sauf visuels et fin de page (`content/projects/veille-ia.mdx`) |

## Menu (arrivée, pages de projet, contact)

Mes compétences · Mes projets · **Me contacter** (bouton)

## Arrivée (avec le nom et les fleurs)

**Sous le nom :** · création d'automatisations ·

**En bas de l'écran :** Scroll to explore

> **Version non retenue**, gardée comme réserve : J'automatise les tâches répétitives, avec n8n et l'IA.

## Compétences (les 5 pages de neige)

> **Version non retenue.** Les textes affichés sur le site sont dans `src/data/skills.json` (Automatiser, Connecter, Déléguer, Fiabiliser, Créer) : ils sont plus récents, et les dessins à l'encre leur correspondent. Ceux-ci sont gardés comme réserve.

### Automatiser
Copier des données, trier, relancer, ranger : ce qui se répète peut souvent se faire tout seul. Je construis des automatisations qui s'en chargent, étape par étape, avec n8n.

### Intégrer l'IA
Lire, trier, résumer, rédiger en français : j'ajoute l'IA là où elle fait vraiment gagner du temps, avec des consignes strictes pour limiter les erreurs.

### Connecter les outils
Sites web, bases Notion, modèles d'IA : je fais circuler l'information d'un outil à l'autre, sans copier-coller.

### Prévoir les pannes
Une automatisation doit tenir sans surveillance. Je prévois des solutions de secours, pour qu'une erreur ne bloque pas tout le reste.

### Expliquer simplement
Je documente ce que je construis, avec des mots clairs. Vous savez ce qui tourne, pourquoi, et quoi faire en cas de problème.

## Projets (la page blanche dans le nuage)

**Titre :** Projets

### 01 — Veille IA automatisée
11 sources lues, triées et résumées chaque matin à 6 h.
**1 h gagnée par jour**
Lien : Voir le projet

### 02 — TODO(contenu) : projet 2

### 03 — TODO(contenu) : projet 3

## À propos (la dernière page blanche, au sommet)

Je m'appelle Louis, je suis étudiant et passionné par l'IA.

Ce qui me plaît dans l'automatisation, c'est le temps qu'elle fait gagner. Et quand on y ajoute l'IA, on peut confier à la machine des tâches qui demandaient encore de lire, de trier ou de résumer.

J'ai commencé par mon propre problème : une heure de veille chaque jour. Aujourd'hui, elle se fait sans moi.

**Formation :** TODO(contenu)

## Contact (fin d'« À propos », puis page `/contact`)

**Titre, et dernière phrase d'« À propos » :** Une tâche vous prend trop de temps ?

**Bouton vers la page :** Me contacter

**Texte :** Décrivez-la-moi en quelques lignes. Je vous dirai si elle peut s'automatiser, et comment.

**Formulaire**
- Votre nom
- Votre e-mail
- La tâche que vous aimeriez ne plus faire
- Bouton : Envoyer

**Message après envoi :** Merci, votre message est bien arrivé. Je vous réponds dès que possible.

**Messages d'erreur** (rédigés par Claude, à relire)
- Indiquez votre nom.
- Indiquez une adresse e-mail valide.
- Décrivez la tâche en quelques mots (5 000 caractères au maximum).
- Le message n'est pas parti. Votre texte est toujours là : réessayez dans un instant.
- Trop de messages ont été envoyés. Votre texte est toujours là : réessayez un peu plus tard.

**Autres moyens de me joindre**
- E-mail : louisnourry07@gmail.com
- LinkedIn : https://www.linkedin.com/in/louis-nourry-a87952292/
- GitHub : https://github.com/Louisnrry

## Page projet : Veille IA automatisée

**Résumé :** Chaque matin à 6 h, 11 sources sont lues, triées et résumées en français. Je gagne une heure par jour.

**En chiffres**
- 1 h gagnée par jour
- 11 sources suivies
- 10 articles retenus au maximum chaque matin
- 0 € d'abonnement IA

**Le problème**
Suivre l'actualité de l'IA me prenait une heure par jour : ouvrir les sites un par un, écarter les doublons, lire des articles qui n'en valaient pas la peine.

**La solution**
Une automatisation lit 11 sources et garde les articles des dernières 24 heures. Une IA les note, retient les meilleurs, les lit en entier et les résume en français. Tout arrive dans un calendrier Notion, prêt à lire.

**Un matin, en vrai** (test du 30 novembre 2026)
1 638 articles lus → 47 publiés dans les dernières 24 h → 10 retenus et résumés, en 14 minutes.

**Si l'IA tombe en panne**
Deux modèles de secours prennent le relais, dont un installé sur mon propre serveur. Si un article pose problème, il est mis de côté et les autres continuent.

**Ce que ça peut devenir pour vous**
La même mécanique peut surveiller vos concurrents, trier vos e-mails ou résumer vos documents.

**Mon rôle :** conception, construction, mise en ligne et documentation.

**Outils :** n8n, Notion, OpenRouter, Ollama, Docker, serveur Linux

**Visuels**
- TODO(contenu) : capture du calendrier Notion
- TODO(contenu) : capture d'une fiche article
- TODO(contenu) : capture du workflow n8n
- TODO(contenu) : vidéo de démonstration

**Liens**
- Code : https://github.com/Louisnrry/veille-ia-n8n
- TODO(contenu) : lien du post LinkedIn

**Fin de page :** Une tâche de ce genre vous prend du temps ? Parlons-en.
Lien : Me contacter
