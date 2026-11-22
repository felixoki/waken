import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const venv = resolve(ROOT, ".venv/bin/python");
const python = existsSync(venv) ? venv : "python3";

const probe = spawnSync(python, ["-c", "import PIL"], { stdio: "ignore" });
if (probe.status !== 0) {
  console.error(`${python} has no Pillow. Run: npm run setup:python`);
  process.exit(1);
}

const [script, ...args] = process.argv.slice(2);
const run = spawnSync(python, [resolve(ROOT, "scripts", script), ...args], { stdio: "inherit" });
process.exit(run.status ?? 1);
