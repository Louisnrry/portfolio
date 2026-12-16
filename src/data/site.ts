/**
 * Informations générales du site. Le contenu reste ici, jamais en dur dans les composants.
 * Les champs à null sont à fournir par Louis (docs/02-contenu.md).
 */
export const site = {
  name: "Louis Nourry",
  /** Ce que fait Louis, écrit entre deux points médians sous le nom (Hero). */
  title: "création d’automatisations",
  description: "Portfolio de Louis Nourry.",
  nav: [
    { label: "Projets", href: "#projets" },
    { label: "Contact", href: "#contact" },
  ],
  /** TODO(contenu) : LinkedIn, GitHub, email public */
  socials: [] as { label: string; href: string }[],
} as const;
