"use client";

import { useEffect, useState, useTransition } from "react";

import { saveProject } from "@/app/admin/projets/actions";
import type { ProjectTexts } from "@/lib/admin/projects";

type Props = { initial: ProjectTexts };

const fieldClass = "mt-2 block w-full border border-ink-30 bg-transparent px-4 py-3 text-lg";

const lines = [
  { key: "title", label: "Nom" },
  { key: "summary", label: "Phrase (liste des projets)" },
  { key: "highlight", label: "Chiffre fort (liste des projets)" },
] as const;

export function ProjectEditor({ initial }: Props) {
  const [project, setProject] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const dirty = JSON.stringify(project) !== JSON.stringify(saved);

  // Fermer l'onglet avec des textes non enregistrés : le navigateur demande confirmation
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const edit = (change: Partial<ProjectTexts>) => {
    setMessage("");
    setProject({ ...project, ...change });
  };

  const save = () =>
    startTransition(async () => {
      const result = await saveProject(project);
      if ("error" in result) {
        setMessage(`Non enregistré : ${result.error}`);
        return;
      }
      setProject(result.project);
      setSaved(result.project);
      setMessage(
        result.committed
          ? "Enregistré. Recharge le site pour voir le nouveau texte."
          : "Aucun changement à enregistrer.",
      );
    });

  return (
    <form
      className="mt-10 max-w-3xl border-t border-ink pt-6"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
        <h2 className="font-sf text-2xl font-extrabold tracking-[-0.04em]">{saved.title}</h2>
        <a href="/#projets" target="_blank" className="underline underline-offset-4">
          Voir la liste ↗
        </a>
        <a
          href={`/projets/${project.slug}`}
          target="_blank"
          className="underline underline-offset-4"
        >
          Voir la page ↗
        </a>
      </div>
      <fieldset disabled={pending}>
        {lines.map(({ key, label }) => (
          <label key={key} className="mt-6 block">
            {label}
            <input
              value={project[key]}
              onChange={(event) => edit({ [key]: event.target.value })}
              className={fieldClass}
            />
          </label>
        ))}
        <label className="mt-6 block">
          Résumé (en tête de la page)
          <textarea
            rows={3}
            value={project.intro}
            onChange={(event) => edit({ intro: event.target.value })}
            className={fieldClass}
          />
        </label>
        <label className="mt-6 block">
          Texte de la page (une ligne « ## » par titre)
          <textarea
            rows={18}
            value={project.body}
            onChange={(event) => edit({ body: event.target.value })}
            className={fieldClass}
          />
        </label>
        <button
          type="submit"
          disabled={!dirty}
          className="mt-6 cursor-pointer bg-ink px-6 py-3 text-paper disabled:opacity-40"
        >
          {pending ? "Enregistrement…" : "Enregistrer"}
        </button>
      </fieldset>
      <p role="status" className="mt-4 min-h-6">
        {message || (dirty && "Modifications non enregistrées.")}
      </p>
    </form>
  );
}
