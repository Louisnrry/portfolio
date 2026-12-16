import { evaluate } from "@mdx-js/mdx";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import * as runtime from "react/jsx-runtime";

import { SiteNav } from "@/components/ui/SiteNav";
import { readProject, projectSlugs } from "@/lib/projects";
import { PROJECTS_HASH } from "@/lib/landing";

type Props = PageProps<"/projets/[slug]">;

// Toutes les pages sont générées au build : rien à afficher en attendant
export const instant = false;

export function generateStaticParams() {
  return projectSlugs().map((slug) => ({ slug }));
}

async function load({ params }: Props) {
  const { slug } = await params;
  if (!projectSlugs().includes(slug)) notFound();
  return readProject(slug);
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { project } = await load(props);
  return { title: project.title, description: project.intro };
}

/** Corps MDX : titre à gauche, texte à droite. */
const mdxComponents = {
  h2: (props: React.ComponentProps<"h2">) => (
    <h2
      className="mt-16 font-sf text-2xl leading-tight font-extrabold tracking-[-0.04em] md:col-start-1 md:text-3xl"
      {...props}
    />
  ),
  p: (props: React.ComponentProps<"p">) => (
    <p
      className="mt-4 max-w-[60ch] text-lg leading-relaxed md:col-start-2 md:text-xl [h2+&]:md:mt-16"
      {...props}
    />
  ),
};

/** Page d'un projet : encre sur papier, sans scène 3D (contenu : content/projects/<slug>.mdx). */
export default async function ProjectPage(props: Props) {
  const { project, body } = await load(props);
  const { default: Body } = await evaluate(body, runtime);

  return (
    <article data-ink-water className="mx-auto max-w-[1500px] px-[8vw] pt-24 pb-28 sm:pt-8">
      <SiteNav />
      <Link data-ink-water href={`/${PROJECTS_HASH}`} className="text-lg">
        <span aria-hidden="true">← </span>
        <span className="ink-underline">Projets</span>
      </Link>

      <header className="mt-[12svh]">
        <h1 className="font-sf text-[clamp(2.75rem,8vw,7.5rem)] leading-[0.9] font-extrabold tracking-[-0.06em]">
          {project.title}
        </h1>
        <p className="mt-8 max-w-[42ch] text-[clamp(1.125rem,1.8vw,1.625rem)] leading-[1.5]">
          {project.intro}
        </p>
      </header>

      <dl className="mt-20 grid grid-cols-2 gap-x-8 gap-y-10 border-t border-ink pt-8 lg:grid-cols-4">
        {project.figures.map(({ value, label }) => (
          <div key={label} className="flex flex-col-reverse justify-end">
            <dt className="mt-3 max-w-[20ch] text-ink-60">{label}</dt>
            <dd className="font-sf text-[clamp(3rem,6vw,5.5rem)] leading-none font-extrabold tracking-[-0.06em]">
              {value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-12 grid md:grid-cols-[1fr_2fr] md:gap-x-12">
        <Body components={mdxComponents} />
        <mdxComponents.h2>Mon rôle</mdxComponents.h2>
        <mdxComponents.p>{project.role}</mdxComponents.p>
        <mdxComponents.h2>Outils</mdxComponents.h2>
        <mdxComponents.p>{project.tools.join(", ")}</mdxComponents.p>
        {project.repo && (
          <p className="mt-16 text-lg md:col-start-2 md:text-xl">
            <a href={project.repo} className="font-bold">
              <span className="ink-underline">Voir le code sur GitHub</span>
              <span aria-hidden="true"> ↗</span>
            </a>
          </p>
        )}
      </div>
    </article>
  );
}
