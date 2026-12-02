/**
 * Informations générales du site. Le contenu reste ici, jamais en dur dans les composants.
 * Les champs à null sont à fournir par Louis (docs/02-contenu.md).
 */
export const site = {
  name: "Louis Nourry",
  /** TODO(contenu) : titre en une ligne (positionnement : dev, designer, créatif 3D… ?) */
  title: null as string | null,
  /** TODO(contenu) : phrase d'accroche */
  tagline: null as string | null,
  description: "Portfolio de Louis Nourry.",
  nav: [
    { label: "Projets", href: "#projets" },
    { label: "Contact", href: "#contact" },
  ],
  /** TODO(contenu) : LinkedIn, GitHub, email public */
  socials: [] as { label: string; href: string }[],
} as const;
