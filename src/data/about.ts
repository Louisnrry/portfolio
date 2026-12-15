/**
 * Textes de la page « À propos », rédigés par Louis (docs/12-textes.md) : la première
 * phrase est écrite en très gros, les paragraphes en taille de lecture.
 */
export const about = {
  title: "À propos",
  lead: "Je m’appelle Louis, je suis étudiant et passionné par l’IA.",
  paragraphs: [
    "Ce qui me plaît dans l’automatisation, c’est le temps qu’elle fait gagner. Et quand on y ajoute l’IA, on peut confier à la machine des tâches qui demandaient encore de lire, de trier ou de résumer.",
    "J’ai commencé par mon propre problème : une heure de veille chaque jour. Aujourd’hui, elle se fait sans moi.",
  ],
  /** TODO(contenu) : formation. Masquée sur la page tant qu'elle vaut null. */
  education: null as string | null,
} as const;
