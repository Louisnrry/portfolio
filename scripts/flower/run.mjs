// Lance les scripts Python de la fleur sur Windows comme sur Mac / Linux.
// Usage : node scripts/flower/run.mjs setup | map
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const isWindows = process.platform === "win32";
const venv = join(here, ".venv");
const venvPython = isWindows ? join(venv, "Scripts", "python.exe") : join(venv, "bin", "python");

function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit" });
  if (result.error) return { ok: false, missing: result.error.code === "ENOENT" };
  return { ok: result.status === 0, status: result.status };
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

function setup() {
  // Windows : lanceur « py -3 » puis « python » ; Mac / Linux : « python3 ».
  const candidates = isWindows
    ? [
        ["py", ["-3"]],
        ["python", []],
      ]
    : [["python3", []]];
  for (const [command, prefix] of candidates) {
    // Le raccourci « python » du Microsoft Store existe sans être Python : on vérifie qu'il répond.
    const probe = spawnSync(command, [...prefix, "--version"], { stdio: "ignore" });
    if (probe.error || probe.status !== 0) continue;
    const created = run(command, [...prefix, "-m", "venv", venv]);
    if (!created.ok) fail(`Échec de la création de l'environnement Python (${command}).`);
    const installed = run(venvPython, [
      "-m",
      "pip",
      "install",
      "-r",
      join(here, "requirements.txt"),
    ]);
    process.exit(installed.ok ? 0 : 1);
  }
  fail(
    "Python 3 introuvable : installe-le (voir docs/06-installation.md), puis relance pnpm flower:setup.",
  );
}

function map() {
  if (!existsSync(venvPython))
    fail("Environnement Python absent : lance d'abord pnpm flower:setup.");
  const result = run(venvPython, [join(here, "gen_growth_map.py")]);
  process.exit(result.ok ? 0 : 1);
}

const task = process.argv[2];
if (task === "setup") setup();
else if (task === "map") map();
else fail("Usage : node scripts/flower/run.mjs setup | map");
