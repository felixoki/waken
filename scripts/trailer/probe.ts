import { director } from "./director";
const { browser, page } = await director.open();
await director.dev(page, "freecast");
await director.go(page, "forest");
await director.cinematic(page, false);
await director.closer(page, 1);
await director.actor(page);
const at = await director.at(page);
const out = new URL("../../previews/trailer/probe/", import.meta.url).pathname;
await director.shoot(page, `${out}plain.mp4`, () =>
  director.fight(page, [
    { act: "wait", ms: 300 },
    { act: "cast", spell: "sunder", at: { x: at.x + 30, y: at.y }, after: 60 },
    { act: "wait", ms: 2200 },
  ]),
);
await page.waitForTimeout(3000);
await director.shoot(page, `${out}punch.mp4`, () =>
  director.fight(page, [
    { act: "wait", ms: 300 },
    { act: "cast", spell: "sunder", at: { x: at.x + 30, y: at.y }, after: 60 },
    { act: "punch" },
    { act: "wait", ms: 2200 },
  ]),
);
await browser.close();
