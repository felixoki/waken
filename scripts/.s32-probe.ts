import { generateBiome } from "../server/src/biomes/index";
import { BiomeName } from "../server/src/types/generation";
const rows: string[] = [];
for (let s = 0; s < 10; s++) {
  const g = generateBiome([{ biome: BiomeName.CAVE, spawn: true }], `probe${s}`, Infinity);
  if (!g) continue;
  const chests = g.entities.filter((e: any) => e.name === "chest1");
  rows.push(`seed ${s}: chests ${chests.length}, with loot ${chests.filter((e: any) => e.loot?.length).length}`);
}
console.log(rows.join("\n"));
