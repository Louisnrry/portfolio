"use server";

import { refresh } from "next/cache";

import type { Skill } from "@/data/skills";
import { isLocalRequest } from "@/lib/admin/local";
import { errorMessage, saveContent } from "@/lib/admin/repo";
import { parseSkills, SKILLS_FILE } from "@/lib/admin/skills";

export type SaveResult = { skills: Skill[]; committed: boolean } | { error: string };

export async function saveSkills(input: Skill[]): Promise<SaveResult> {
  if (!(await isLocalRequest())) return { error: "Back-office accessible en local uniquement." };
  try {
    const skills = parseSkills(input);
    const committed = await saveContent(
      SKILLS_FILE,
      skills,
      "chore(contenu): met à jour les compétences",
    );
    refresh();
    return { skills, committed };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}
