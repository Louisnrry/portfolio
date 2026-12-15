import { z } from "zod";

/** Nombre de lignes de la section Projets ; celles sans projet affichent « À venir ». */
export const PROJECT_SLOTS = 3;

/** Frontmatter d'un projet (content/projects/<slug>.mdx, voir docs/02-contenu.md). */
export const projectSchema = z.object({
  /** Place dans la liste, à partir de 1. */
  order: z.number().int().positive(),
  title: z.string().trim().min(1),
  /** Une phrase, sous le nom dans la liste. */
  summary: z.string().trim().min(1),
  /** Le bénéfice en quelques mots, à droite dans la liste. */
  highlight: z.string().trim().min(1),
  /** Résumé en tête de la page du projet. */
  intro: z.string().trim().min(1),
  figures: z.array(z.object({ value: z.string(), label: z.string() })),
  role: z.string(),
  tools: z.array(z.string()),
  repo: z.url().optional(),
});

export type ProjectMeta = z.infer<typeof projectSchema>;
export type Project = ProjectMeta & { slug: string };
/** Ce qu'affiche la liste des projets de l'accueil. */
export type ProjectSummary = Pick<Project, "slug" | "title" | "summary" | "highlight">;
