"use server";

import { refresh } from "next/cache";

import { isLocalRequest } from "@/lib/admin/local";
import { errorMessage, push } from "@/lib/admin/repo";

/** Envoie les commits sur GitHub. Renvoie le message d'erreur, ou null. */
export async function publish(): Promise<string | null> {
  if (!(await isLocalRequest())) return "Back-office accessible en local uniquement.";
  try {
    await push();
  } catch (error) {
    return errorMessage(error);
  }
  refresh();
  return null;
}
