import { compile } from "@mdx-js/mdx";
import matter from "gray-matter";

import { projectSchema, type Project } from "@/lib/projectSchema";
import { PROJECTS_DIR, projectSlugs, readProject } from "@/lib/projects";

/** Ce que le back-office modifie ; le reste du frontmatter est gardé tel quel. */
export type ProjectTexts = Pick<Project, "slug" | "title" | "summary" | "highlight" | "intro"> & {
  /** Corps de la page, en MDX. */
  body: string;
};

/** Une seule ligne, sans toucher aux espaces insécables (ponctuation française). */
const clean = (text: unknown) =>
  String(text ?? "")
    .replace(/[ \t\r\n]+/g, " ")
    .trim();

export function readProjectTexts(): ProjectTexts[] {
  return projectSlugs()
    .map((slug) => readProject(slug))
    .sort((a, b) => a.project.order - b.project.order)
    .map(({ project: { slug, title, summary, highlight, intro }, body }) => ({
      slug,
      title,
      summary,
      highlight,
      intro,
      body,
    }));
}

/** Vérifie les textes d'un projet et construit son fichier. Lève une erreur lisible sinon. */
export async function buildProjectFile(input: ProjectTexts) {
  // Seuls les projets existants : le slug devient un chemin de fichier
  if (!projectSlugs().includes(input.slug)) throw new Error("Projet inconnu.");
  const { project } = readProject(input.slug);
  const { slug, ...meta } = project;
  const texts = {
    title: clean(input.title),
    summary: clean(input.summary),
    highlight: clean(input.highlight),
    intro: clean(input.intro),
  };
  if (Object.values(texts).some((text) => !text)) {
    throw new Error("Nom, phrase, chiffre fort et résumé sont obligatoires.");
  }
  const body = String(input.body ?? "")
    .replace(/\r\n/g, "\n")
    .trim();
  try {
    await compile(body);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Le texte de la page contient une erreur (souvent un « < » ou « { ») : ${detail}`,
    );
  }
  const data = projectSchema.parse({ ...meta, ...texts });
  return {
    file: `${PROJECTS_DIR}/${slug}.mdx`,
    text: matter.stringify(`\n${body}\n`, data, { lineWidth: -1 } as object),
    texts: { slug, ...texts, body } satisfies ProjectTexts,
  };
}
