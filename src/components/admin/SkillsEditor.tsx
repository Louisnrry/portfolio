"use client";

import { useEffect, useState, useTransition } from "react";

import { saveSkills } from "@/app/admin/competences/actions";
import { SkillPreview } from "@/components/admin/SkillPreview";
import type { Skill } from "@/data/skills";
import { cn } from "@/lib/utils";

type Props = { initial: Skill[] };

const fieldClass = "mt-2 block w-full border border-ink-30 bg-transparent px-4 py-3 text-lg";

export function SkillsEditor({ initial }: Props) {
  const [skills, setSkills] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [selected, setSelected] = useState(0);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  const dirty = JSON.stringify(skills) !== JSON.stringify(saved);
  const skill = skills[selected];

  // Fermer l'onglet avec des textes non enregistrés : le navigateur demande confirmation
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const edit = (change: Partial<Skill>) => {
    setMessage("");
    setSkills(skills.map((item, i) => (i === selected ? { ...item, ...change } : item)));
  };

  const move = (to: number) => {
    const next = [...skills];
    [next[selected], next[to]] = [next[to], next[selected]];
    setMessage("");
    setSkills(next);
    setSelected(to);
  };

  const save = () =>
    startTransition(async () => {
      const result = await saveSkills(skills);
      if ("error" in result) {
        setMessage(`Non enregistré : ${result.error}`);
        return;
      }
      setSkills(result.skills);
      setSaved(result.skills);
      setMessage(
        result.committed
          ? "Enregistré. Recharge le site pour voir le nouveau texte."
          : "Aucun changement à enregistrer.",
      );
    });

  return (
    <div className="grid gap-12 lg:grid-cols-2">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <h1 className="font-sf text-5xl font-extrabold tracking-[-0.05em]">Compétences</h1>
        <p className="mt-3 max-w-[55ch] text-ink-60">
          Les {skills.length} pages écrites sur la neige, dans l’ordre du parcours. Leur nombre est
          fixe : l’animation est calée dessus.
        </p>

        <fieldset disabled={pending} className="mt-8">
          <ol className="border-t border-ink-30">
            {skills.map((item, i) => (
              <li key={i} className="border-b border-ink-30">
                <button
                  type="button"
                  aria-pressed={i === selected}
                  onClick={() => setSelected(i)}
                  className={cn(
                    "flex w-full cursor-pointer gap-4 px-4 py-3 text-left",
                    i === selected && "bg-ink text-paper",
                  )}
                >
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  <span className="truncate">{item.title || "Sans titre"}</span>
                </button>
              </li>
            ))}
          </ol>

          <div className="mt-3 flex gap-5 text-sm">
            <button
              type="button"
              disabled={selected === 0}
              onClick={() => move(selected - 1)}
              className="cursor-pointer underline underline-offset-4 disabled:opacity-40"
            >
              Monter
            </button>
            <button
              type="button"
              disabled={selected === skills.length - 1}
              onClick={() => move(selected + 1)}
              className="cursor-pointer underline underline-offset-4 disabled:opacity-40"
            >
              Descendre
            </button>
          </div>

          <label className="mt-8 block">
            Titre
            <input
              value={skill.title}
              onChange={(event) => edit({ title: event.target.value })}
              className={fieldClass}
            />
          </label>
          <label className="mt-6 block">
            Texte
            <textarea
              rows={7}
              value={skill.body}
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

      <section aria-label="Aperçu" className="space-y-8 lg:sticky lg:top-8 lg:self-start">
        <SkillPreview skill={skill} index={selected} label="Ordinateur" width={1440} height={900} />
        <div className="w-52">
          <SkillPreview skill={skill} index={selected} label="Téléphone" width={390} height={664} />
        </div>
      </section>
    </div>
  );
}
