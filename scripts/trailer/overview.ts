import { readdirSync, writeFileSync } from "fs";

const OUT = new URL("../../previews/trailer/", import.meta.url).pathname;

const folders = (path: string) =>
  readdirSync(path, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);

export const overview = () => {
  const runs = folders(`${OUT}runs`).sort().reverse();
  const sections = runs
    .map((run) => {
      const shots = folders(`${OUT}runs/${run}`)
        .map((shot) => {
          const path = `runs/${run}/${shot}`;
          const clips = readdirSync(`${OUT}${path}`)
            .filter((f) => f.endsWith(".mp4"))
            .map(
              (f) =>
                `<figure><video src="${path}/${f}" controls loop muted preload="metadata"></video><figcaption>${shot} / ${f.replace(".mp4", "")}</figcaption></figure>`,
            )
            .join("\n");
          return `<h3><a href="${path}/index.html">${shot}</a></h3><div class="clips">${clips}</div>`;
        })
        .join("\n");
      return `<details${run === runs[0] ? " open" : ""}><summary>${run}</summary>${shots}</details>`;
    })
    .join("\n");

  writeFileSync(
    `${OUT}index.html`,
    `<!DOCTYPE html><meta charset="utf-8"><title>Trailer shots</title>
<style>body{background:#111;color:#ccc;font:14px system-ui;margin:24px}a{color:#9ac3c5}summary{font-size:20px;cursor:pointer;padding:8px 0}
.clips{display:grid;grid-template-columns:repeat(auto-fill,minmax(560px,1fr));gap:16px}
video{width:100%;display:block}figure{margin:0}figcaption{padding:4px 0 12px;color:#888}</style>
<h1>Trailer shots</h1>${sections}`,
  );
};

