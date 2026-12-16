/** Textes du contact, rédigés par Louis (docs/12-textes.md). */
export const contact = {
  /** Dernière phrase d'« À propos », et titre de la page de contact. */
  title: "Une tâche vous prend trop de temps ?",
  cta: "Me contacter",
  intro:
    "Décrivez-la-moi en quelques lignes. Je vous dirai si elle peut s’automatiser, et comment.",
  fields: {
    name: "Votre nom",
    email: "Votre e-mail",
    task: "La tâche que vous aimeriez ne plus faire",
  },
  submit: "Envoyer",
  pending: "Envoi…",
  sent: "Merci, votre message est bien arrivé. Je vous réponds dès que possible.",
  errors: {
    name: "Indiquez votre nom.",
    email: "Indiquez une adresse e-mail valide.",
    task: "Décrivez la tâche en quelques mots (5 000 caractères au maximum).",
    failed: "Le message n’est pas parti. Votre texte est toujours là : réessayez dans un instant.",
    limited:
      "Trop de messages ont été envoyés. Votre texte est toujours là : réessayez un peu plus tard.",
  },
  /** Autres moyens de joindre Louis, du plus direct au moins direct. */
  links: [
    { label: "louisnourry07@gmail.com", href: "mailto:louisnourry07@gmail.com" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/louis-nourry-a87952292/" },
    { label: "GitHub", href: "https://github.com/Louisnrry" },
  ],
} as const;
