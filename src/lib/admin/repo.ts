import { execFile } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);

async function git(...args: string[]) {
  const { stdout } = await run("git", args, {
    cwd: process.cwd(),
    timeout: 60_000,
    // Sans terminal, une demande de mot de passe bloquerait : on préfère une erreur
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
  });
  return stdout.trim();
}

/** Message d'erreur lisible : la sortie de git si elle existe. */
export function errorMessage(error: unknown) {
  if (error && typeof error === "object" && "stderr" in error && error.stderr) {
    return String(error.stderr).trim();
  }
  return error instanceof Error ? error.message : String(error);
}

/** Lit un fichier de contenu JSON (chemin depuis la racine du repo). */
export async function readContent(file: string): Promise<unknown> {
  return JSON.parse(await readFile(join(process.cwd(), file), "utf8"));
}

/**
 * Écrit un fichier de contenu JSON et le commite, lui seul : le reste du travail en cours
 * n'est pas embarqué. Renvoie false si le contenu était déjà commité à l'identique.
 */
export async function saveContent(file: string, data: unknown, message: string) {
  return saveText(file, `${JSON.stringify(data, null, 2)}\n`, message);
}

/** Comme saveContent, pour un fichier de texte (MDX). */
export async function saveText(file: string, text: string, message: string) {
  await writeFile(join(process.cwd(), file), text);
  if (!(await git("status", "--porcelain", "--", file))) return false;
  await git("commit", "-m", message, "--", file);
  return true;
}

/** Titres des commits pas encore sur GitHub ; null si la branche n'est reliée à rien. */
export async function pendingCommits() {
  try {
    const log = await git("log", "@{upstream}..HEAD", "--format=%s");
    return log ? log.split("\n") : [];
  } catch {
    return null;
  }
}

export async function push() {
  await git("push");
}
