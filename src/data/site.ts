/**
 * Informations générales du site. Le contenu reste ici, jamais en dur dans les composants.
 * Les champs à null sont à fournir par Louis (docs/02-contenu.md).
 */
export const site = {
  name: "Louis Nourry",
  /** Ce que fait Louis, écrit entre deux points médians sous le nom (Hero). */
  title: "création d’automatisations",
  /** Invitation à scroller, en bas de l’écran d’arrivée (Hero). En anglais, choix de Louis. */
  scrollHint: "Scroll to explore",
  description: "Portfolio de Louis Nourry.",
  /** Menu de l'arrivée (HeroNav), de gauche à droite ; le bouton de contact vient après. */
  nav: [
    { prefix: "Mes", label: "compétences", href: "#competences" },
    { prefix: "Mes", label: "projets", href: "#projets" },
  ],
  /** TODO(contenu) : LinkedIn, GitHub, email public */
  socials: [] as { label: string; href: string }[],
} as const;
