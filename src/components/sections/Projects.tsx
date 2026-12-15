import Link from "next/link";

import { PROJECT_SLOTS, type ProjectSummary } from "@/lib/projectSchema";
import { PROJECTS_HASH } from "@/lib/projectsPage";

type Props = { projects: ProjectSummary[] };

/**
 * Contenu de la page « Projets », écrite dans le nuage (Depths). Du vrai HTML, sans
 * redessin en WebGL : les liens restent cliquables. Les éléments [data-ink-write] (texte)
 * et [data-ink-line] (filets) sont écrits à l'encre dans l'ordre du document par Depths.
 * À placer dans un `@container` de la taille de l'écran.
 */
export function Projects({ projects }: Props) {
  const slots = Array.from(
    { length: Math.max(PROJECT_SLOTS, projects.length) },
    (_, i) => projects[i] ?? null,
  );

  return (
    <div data-ink-water className="px-[8cqw]">
      <h2
        id="projects-title"
        data-ink-write
        className="w-fit font-sf text-[clamp(1.125rem,1.6cqw,1.5rem)] font-bold tracking-[-0.02em]"
      >
        Projets
      </h2>
      <ol className="mt-[clamp(1.25rem,4svh,2.5rem)]">
        {slots.map((project, i) => (
          <li key={project?.slug ?? i} className="relative">
            <span
              aria-hidden="true"
              data-ink-line
              className="absolute inset-x-0 top-0 h-px origin-left bg-ink"
            />
            {project ? (
              <ProjectRow project={project} index={i} />
            ) : (
              <div className="grid grid-cols-[2.5rem_1fr] items-baseline py-[clamp(1rem,3.2svh,2rem)] @xl:grid-cols-[5cqw_1fr] @xl:gap-x-[3cqw]">
                <Index value={i} />
                <p
                  data-ink-write
                  className="w-fit font-sf text-[clamp(1.5rem,3cqw,2.75rem)] leading-none font-extrabold tracking-[-0.05em] text-ink-45"
                >
                  À venir
                </p>
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

function Index({ value }: { value: number }) {
  return (
    <p
      aria-hidden="true"
      data-ink-write
      className="w-fit font-sf text-sm font-bold tracking-[0.2em]"
    >
      {String(value + 1).padStart(2, "0")}
    </p>
  );
}

function ProjectRow({ project, index }: { project: ProjectSummary; index: number }) {
  return (
    <article className="group relative grid grid-cols-[2.5rem_1fr] items-baseline gap-y-5 py-[clamp(1.5rem,5svh,3.25rem)] @xl:grid-cols-[5cqw_1fr_auto] @xl:gap-x-[3cqw]">
      <Index value={index} />
      <div>
        <h3
          data-ink-write
          className="font-sf text-[clamp(2.25rem,5.4cqw,6rem)] leading-[0.95] font-extrabold tracking-[-0.06em]"
        >
          {/* Le lien couvre toute la ligne (::after) */}
          <Link
            href={`/projets/${project.slug}`}
            className="after:absolute after:inset-0"
            // Le retour du navigateur ramène sur cette page, sans refaire toute la descente
            onNavigate={() => window.history.replaceState(null, "", PROJECTS_HASH)}
          >
            <span className="ink-underline">{project.title}</span>
          </Link>
        </h3>
        <p
          data-ink-write
          className="mt-4 max-w-[42ch] text-[clamp(1rem,1.5cqw,1.375rem)] leading-[1.5]"
        >
          {project.summary}
        </p>
      </div>
      <div className="col-start-2 text-[clamp(1rem,1.5cqw,1.375rem)] leading-[1.5] @xl:col-start-3">
        <p data-ink-write className="font-bold">
          {project.highlight}
        </p>
        <p aria-hidden="true" data-ink-write>
          Voir le projet{" "}
          <span className="inline-block transition-transform duration-(--duration-fast) ease-ink group-hover:translate-x-1">
            →
          </span>
        </p>
      </div>
    </article>
  );
}
