import { director } from "./director";
const { browser, page } = await director.open();
await director.dev(page, "phase", "day");
await director.dev(page, "weather", "cloudy");
await director.dev(page, "go", "village", 600, 2050);
await director.settle(page, "village");
await director.place(page, { x: 600, y: 60 }, true);
await director.loaded(page, 2000, 10_000);
await director.cinematic(page);
await director.closer(page, 1);
await director.bound(page);
await director.place(page, { x: 840, y: 176 }, true);
await director.loaded(page, 2000, 60_000);
await page.waitForTimeout(3000);
for (const scale of [1, 1.75, 2.5, 3.5]) {
  await director.overcast(page, scale);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `previews/trailer/clouds/farm-${scale}.png` });
}
await browser.close();
