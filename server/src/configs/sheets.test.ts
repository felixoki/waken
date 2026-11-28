import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { maps } from "./maps";
import { Spritesheet } from "../types";

const SPRITES = fileURLToPath(
  new URL("../../../client/public/assets/sprites/", import.meta.url),
);

const sheets = new Map<string, Spritesheet>();
for (const map of Object.values(maps))
  for (const sheet of map.spritesheets)
    sheets.set(`${sheet.key} ${sheet.file}`, sheet);

const size = (file: string) => {
  const png = readFileSync(SPRITES + file);
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
};

describe("spritesheets", () => {
  test("frames fit and evenly divide every sheet", () => {
    const wrong: string[] = [];

    for (const sheet of sheets.values()) {
      if (sheet.image) continue;

      const { width, height } = size(sheet.file);
      const frameWidth = sheet.frameWidth || 64;
      const frameHeight = sheet.frameHeight || 64;

      if (
        frameWidth > width ||
        frameHeight > height ||
        width % frameWidth ||
        height % frameHeight
      )
        wrong.push(
          `${sheet.key}: ${width}x${height} with ${frameWidth}x${frameHeight} frames`,
        );
    }

    assert.deepEqual(wrong, []);
  });
});
