import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import matter from "gray-matter";

import { projectSchema, type Project } from "./projectSchema";

/** Dossier des projets, depuis la racine du repo : un fichier <slug>.mdx par projet. */
export const PROJECTS_DIR = "content/projects";

/** Lit un projet : frontmatter vérifié et corps MDX. Lève une erreur si un champ manque. */
export function readProject(slug: string): { project: Project; body: string } {
  const source = readFileSync(join(process.cwd(), PROJECTS_DIR, `${slug}.mdx`), "utf8");
  // Options passées pour ne pas lire le cache de gray-matter, gardé entre deux modifications
  const { data, content } = matter(source, {});
  const parsed = projectSchema.safeParse(data);
  if (!parsed.success) {
    const { path, message } = parsed.error.issues[0];
    throw new Error(`${PROJECTS_DIR}/${slug}.mdx, champ « ${path.join(".")} » : ${message}`);
  }
  return { project: { slug, ...parsed.data }, body: content.trim() };
}

export function projectSlugs() {
  return readdirSync(join(process.cwd(), PROJECTS_DIR))
    .filter((file) => file.endsWith(".mdx"))
    .map((file) => file.slice(0, -".mdx".length));
}

/** Tous les projets, dans l'ordre d'affichage. */
export function getProjects() {
  return projectSlugs()
    .map((slug) => readProject(slug).project)
    .sort((a, b) => a.order - b.order);
}
