"use client";

import { useState, useTransition } from "react";

import { publish } from "@/app/admin/actions";

type Props = { commits: string[] | null };

/** Commits en attente et envoi sur GitHub, toujours déclenché à la main. */
export function PublishPanel({ commits }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!commits) return <p className="text-ink-60">Branche non reliée à GitHub</p>;
  if (commits.length === 0) return <p className="text-ink-60">À jour sur GitHub</p>;

  return (
    <details className="relative">
      <summary className="cursor-pointer border border-ink px-4 py-2">
        Publier ({commits.length})
      </summary>
      <div className="absolute right-0 z-10 mt-2 w-96 max-w-[85vw] border border-ink bg-paper p-5">
        <p>Tous ces commits partiront sur GitHub, y compris ceux du code :</p>
        <ul className="my-4 max-h-60 list-disc space-y-1 overflow-y-auto pl-5 text-sm">
          {commits.map((title, i) => (
            <li key={i}>{title}</li>
          ))}
        </ul>
        <button
          type="button"
          disabled={pending}
          onClick={() => startTransition(async () => setError(await publish()))}
          className="cursor-pointer bg-ink px-4 py-2 text-paper disabled:opacity-40"
        >
          {pending ? "Envoi…" : "Envoyer sur GitHub"}
        </button>
        {error && (
          <p role="alert" className="mt-4 text-sm break-words whitespace-pre-wrap">
            Échec de l’envoi : {error}
          </p>
        )}
      </div>
    </details>
  );
}
