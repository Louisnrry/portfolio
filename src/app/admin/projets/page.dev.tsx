import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ProjectEditor } from "@/components/admin/ProjectEditor";
import { isLocalRequest } from "@/lib/admin/local";
import { readProjectTexts } from "@/lib/admin/projects";

async function Editors() {
  if (!(await isLocalRequest())) notFound();
  return readProjectTexts().map((project) => (
    <ProjectEditor key={project.slug} initial={project} />
  ));
}

export default function ProjectsAdminPage() {
  return (
    <>
      <h1 className="font-sf text-5xl font-extrabold tracking-[-0.05em]">Projets</h1>
      <p className="mt-3 max-w-[55ch] text-ink-60">
        La liste dans le nuage et la page de chaque projet. Les chiffres, les outils et les liens se
        modifient dans le fichier du projet.
      </p>
      <Suspense fallback={<p>Chargement…</p>}>
        <Editors />
      </Suspense>
    </>
  );
}
