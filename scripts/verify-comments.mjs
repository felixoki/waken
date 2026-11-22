import { readFileSync, readdirSync } from "node:fs";
import { resolve, relative, join } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const DIRS = ["client/src", "server/src"].map((d) => resolve(ROOT, d));
const SOURCE = /\.(ts|tsx)$/;
const QUOTED = /'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"/g;
const LINE = /(^|[^:\\/*\w])\/\/(?!\/)/;
const TODO = /\b(TODO|FIXME)\b|@todo/;

const files = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? files(join(dir, e.name))
      : SOURCE.test(e.name) && !e.name.includes(".test.")
        ? [join(dir, e.name)]
        : [],
  );

const problems = [];

for (const file of DIRS.flatMap(files)) {
  const lines = readFileSync(file, "utf8").split("\n");

  lines.forEach((text, i) => {
    const where = `${relative(ROOT, file)}:${i + 1}`;
    const code = text.replace(QUOTED, '""');

    if (LINE.test(code)) problems.push(`${where} // comment: ${text.trim()}`);
    else if (TODO.test(text)) problems.push(`${where} TODO: ${text.trim()}`);
  });
}

if (problems.length) {
  console.error(problems.join("\n"));
  console.error(
    `\n${problems.length} comment(s). No // comments or TODOs; section markers use /** Name */.`,
  );
  process.exit(1);
}
