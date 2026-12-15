"use server";

import { refresh } from "next/cache";

import { isLocalRequest } from "@/lib/admin/local";
import { buildProjectFile, type ProjectTexts } from "@/lib/admin/projects";
import { errorMessage, saveText } from "@/lib/admin/repo";

export type SaveProjectResult = { project: ProjectTexts; committed: boolean } | { error: string };

export async function saveProject(input: ProjectTexts): Promise<SaveProjectResult> {
  if (!(await isLocalRequest())) return { error: "Back-office accessible en local uniquement." };
  try {
    const { file, text, texts } = await buildProjectFile(input);
    const committed = await saveText(
      file,
      text,
      `chore(contenu): met à jour le projet ${texts.slug}`,
    );
    refresh();
    return { project: texts, committed };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}
