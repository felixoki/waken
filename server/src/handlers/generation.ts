import { fork } from "child_process";
import { fileURLToPath } from "url";
import { MapName, SurfaceName, TiledProperty, TiledValue } from "../types";
import {
  BiomeConfig,
  BiomeName,
  BorderConfig,
  GeneratedMap,
  LevelBiome,
  Neighbors,
  Range,
  Room,
  RoomConfig,
  RoomDifficulty,
  RoomInterior,
  RoomInteriorOrigin,
  TERRAIN_INDEX,
  TERRAIN_ORDER,
  TerrainName,
  WaterSound,
} from "../types/generation";
import type { WaterResult } from "../biomes/generators/Water";
import { join, dirname } from "path";
import {
  LEDGE_CLEARANCE,
  CONTOUR_GONE,
  CORNERS,
  DIRECTIONS_CARDINAL,
  DUNGEON_LADDER_TORCH_CLEARANCE,
  DUNGEON_RECESS_GAP,
  DUNGEON_RECESS_MARGIN,
  DUNGEON_RECESS_MAX_H,
  DUNGEON_RECESS_MAX_W,
  DUNGEON_RECESS_MIN_H,
  DUNGEON_RECESS_MIN_W,
  DUNGEON_TORCH_STRIDE,
  DUNGEON_WALL_HEADROOM,
} from "../globals";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const __ext = __filename.endsWith(".ts") ? "ts" : "js";

export const generation = {
  toIndex: (x: number, y: number, width: number): number => {
    return y * width + x;
  },

  inBounds: (x: number, y: number, width: number, height: number): boolean => {
    return x >= 0 && x < width && y >= 0 && y < height;
  },

  forEachNeighbor: (
    x: number,
    y: number,
    width: number,
    height: number,
    directions: ReadonlyArray<{ dx: number; dy: number }>,
    callback: (nx: number, ny: number, neighborIndex: number) => void,
  ): void => {
    for (const { dx, dy } of directions) {
      const nx = x + dx;
      const ny = y + dy;

      if (generation.inBounds(nx, ny, width, height))
        callback(nx, ny, generation.toIndex(nx, ny, width));
    }
  },

  getNeighbors: <T>(
    grid: T[],
    x: number,
    y: number,
    width: number,
    height: number,
    fallback: T,
  ): Neighbors<T> => {
    const get = (dx: number, dy: number): T => {
      const nx = x + dx;
      const ny = y + dy;

      return generation.inBounds(nx, ny, width, height)
        ? grid[generation.toIndex(nx, ny, width)]
        : fallback;
    };

    return {
      north: get(0, -1),
      south: get(0, 1),
      west: get(-1, 0),
      east: get(1, 0),
      northwest: get(-1, -1),
      northeast: get(1, -1),
      southeast: get(1, 1),
      southwest: get(-1, 1),
    };
  },

  spiralSearch: (
    centerX: number,
    centerY: number,
    width: number,
    height: number,
    predicate: (x: number, y: number) => boolean,
    maxRadius: number = Math.max(width, height),
  ): { x: number; y: number } | null => {
    for (let radius = 0; radius <= maxRadius; radius++)
      for (let dy = -radius; dy <= radius; dy++)
        for (let dx = -radius; dx <= radius; dx++) {
          if (Math.abs(dx) !== radius && Math.abs(dy) !== radius) continue;

          const x = centerX + dx;
          const y = centerY + dy;

          if (generation.inBounds(x, y, width, height) && predicate(x, y))
            return { x, y };
        }

    return null;
  },

  waters: (grid: TerrainName[], water: WaterResult): string => {
    const bytes = Buffer.alloc(grid.length);

    for (const body of water.bodies)
      if (body.kind === "lake")
        for (const i of body.cells)
          if (grid[i] === TerrainName.WATER) bytes[i] = WaterSound.LAKE;

    for (let i = 0; i < grid.length; i++)
      if (water.owner[i] < 0 && grid[i] === TerrainName.WATER)
        bytes[i] = WaterSound.RIVER;

    return bytes.toString("base64");
  },

  chart: (grid: TerrainName[]): string => {
    const bytes = Buffer.allocUnsafe(grid.length);

    for (let i = 0; i < grid.length; i++) bytes[i] = TERRAIN_INDEX[grid[i]];

    return bytes.toString("base64");
  },

  getTerrainRank: (terrain: TerrainName): number => {
    return TERRAIN_ORDER.indexOf(terrain);
  },

  isTerrainAtOrAbove: (current: TerrainName, target: TerrainName): boolean => {
    return (
      generation.getTerrainRank(current) >= generation.getTerrainRank(target)
    );
  },

  hash: (str: string): number => {
    let hash = 0;

    for (let i = 0; i < str.length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash = hash & hash;
    }

    return hash;
  },

  hashToUnit: (hash: number): number => {
    return (hash >>> 0) / 4294967296;
  },

  mix: (h: number): number => {
    h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
    h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
    return h ^ (h >>> 16);
  },

  spatialHash: (x: number, y: number, seed: number): number => {
    const h = generation.mix(generation.mix(seed + 0x9e3779b9) ^ x);
    return generation.mix(h ^ y) >>> 0;
  },

  seededRandom: (seed: number): (() => number) => {
    let t = (seed >>> 0) + 0x6d2b79f5;
    return () => {
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  },

  tileToWorld: (
    tileX: number,
    tileY: number,
    tileW: number,
    tileH: number,
  ) => ({
    x: tileX * tileW + tileW / 2,
    y: tileY * tileH + tileH / 2,
  }),

  parseProperties: (props?: TiledProperty[]): Record<string, TiledValue> => {
    const result: Record<string, TiledValue> = {};
    if (!props) return result;

    for (const p of props) result[p.name] = p.value;
    return result;
  },

  numeric: (value: TiledValue | undefined): number | undefined =>
    typeof value === "number" ? value : undefined,

  removeProtrusions: (
    terrain: TerrainName[],
    width: number,
    height: number,
  ): TerrainName[] => {
    const result = [...terrain];

    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const index = generation.toIndex(x, y, width);
        const current = result[index];

        const north = y > 0 ? terrain[index - width] : null;
        const south = y < height - 1 ? terrain[index + width] : null;
        const west = x > 0 ? terrain[index - 1] : null;
        const east = x < width - 1 ? terrain[index + 1] : null;

        const con = {
          h: west === current || east === current,
          v: north === current || south === current,
        };

        if (!con.h && !con.v) {
          const neighbors = [north, south, west, east].filter(
            (t): t is TerrainName => t !== null && t !== current,
          );

          if (neighbors.length) result[index] = neighbors[0];
        }

        if (con.v && !con.h) {
          const replacement = west ?? east;

          if (replacement && replacement !== current)
            result[index] = replacement;
        }

        if (con.h && !con.v) {
          const replacement = north ?? south;

          if (replacement && replacement !== current)
            result[index] = replacement;
        }
      }

    return result;
  },

  hasTerrainMargin: (
    x: number,
    y: number,
    margin: number,
    terrain: TerrainName[],
    allowed: TerrainName[],
    width: number,
    height: number,
  ): boolean => {
    for (let dy = -margin; dy <= margin; dy++)
      for (let dx = -margin; dx <= margin; dx++) {
        const nx = x + dx;
        const ny = y + dy;

        if (!generation.inBounds(nx, ny, width, height)) return false;
        if (!allowed.includes(terrain[generation.toIndex(nx, ny, width)]))
          return false;
      }

    return true;
  },

  straightWallCells: (
    terrain: TerrainName[],
    row: TerrainName,
    width: number,
    height: number,
  ): { x: number; y: number }[] => {
    const cells: { x: number; y: number }[] = [];

    for (let y = 0; y < height; y++)
      for (let x = 1; x < width - 1; x++) {
        const i = generation.toIndex(x, y, width);
        if (terrain[i] !== row) continue;
        if (terrain[i - 1] !== row || terrain[i + 1] !== row) continue;

        cells.push({ x, y });
      }

    return cells;
  },

  borderIndices: (width: number, height: number): number[] => {
    const indices: number[] = [];

    for (let x = 0; x < width; x++) indices.push(x, (height - 1) * width + x);
    for (let y = 1; y < height - 1; y++)
      indices.push(y * width, y * width + width - 1);

    return indices;
  },

  flood: (
    width: number,
    height: number,
    passable: (index: number) => boolean,
    seeds: Iterable<number>,
  ): Uint8Array => {
    const visited = new Uint8Array(width * height);
    const stack: number[] = [];

    for (const seed of seeds)
      if (!visited[seed] && passable(seed)) {
        visited[seed] = 1;
        stack.push(seed);
      }

    while (stack.length) {
      const i = stack.pop()!;
      const x = i % width;
      const y = (i / width) | 0;

      const push = (nx: number, ny: number) => {
        if (nx < 0 || nx >= width || ny < 0 || ny >= height) return;
        const ni = ny * width + nx;
        if (visited[ni] || !passable(ni)) return;
        visited[ni] = 1;
        stack.push(ni);
      };

      push(x - 1, y);
      push(x + 1, y);
      push(x, y - 1);
      push(x, y + 1);
    }

    return visited;
  },

  steps: (
    width: number,
    height: number,
    passable: (index: number) => boolean,
    seeds: Iterable<number>,
  ): Int32Array => {
    const dist = new Int32Array(width * height).fill(-1);
    const queue = new Int32Array(width * height);
    let head = 0;
    let tail = 0;

    for (const seed of seeds)
      if (dist[seed] < 0 && passable(seed)) {
        dist[seed] = 0;
        queue[tail++] = seed;
      }

    while (head < tail) {
      const i = queue[head++];
      const x = i % width;
      const d = dist[i] + 1;

      const visit = (ni: number) => {
        if (dist[ni] >= 0 || !passable(ni)) return;
        dist[ni] = d;
        queue[tail++] = ni;
      };

      if (x > 0) visit(i - 1);
      if (x < width - 1) visit(i + 1);
      if (i >= width) visit(i - width);
      if (i < width * (height - 1)) visit(i + width);
    }

    return dist;
  },

  isInBlock: (
    x: number,
    y: number,
    width: number,
    height: number,
    grid: TerrainName[],
    target: TerrainName,
  ) => {
    return CORNERS.some((corners) =>
      corners.every(([dx, dy]) => {
        const nx = x + dx;
        const ny = y + dy;

        return (
          generation.inBounds(nx, ny, width, height) &&
          grid[generation.toIndex(nx, ny, width)] === target
        );
      }),
    );
  },

  enforceMinimumWater: (
    terrain: TerrainName[],
    width: number,
    height: number,
  ): TerrainName[] => {
    const result = [...terrain];

    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const idx = generation.toIndex(x, y, width);
        if (result[idx] !== TerrainName.WATER) continue;

        const inBlock = generation.isInBlock(
          x,
          y,
          width,
          height,
          terrain,
          TerrainName.WATER,
        );

        if (!inBlock) {
          const neighbors: TerrainName[] = [];

          for (const [dx, dy] of [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
          ]) {
            const nx = x + dx;
            const ny = y + dy;

            if (generation.inBounds(nx, ny, width, height)) {
              const t = result[generation.toIndex(nx, ny, width)];
              if (t !== TerrainName.WATER) neighbors.push(t);
            }
          }

          result[idx] = neighbors.length ? neighbors[0] : TerrainName.GRASS;
        }
      }

    return result;
  },

  enforceMinimumBlock: (
    terrain: TerrainName[],
    width: number,
    height: number,
    target: TerrainName,
    replacement: TerrainName,
  ): TerrainName[] => {
    const result = [...terrain];

    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const idx = generation.toIndex(x, y, width);
        if (result[idx] !== target) continue;

        const inBlock = generation.isInBlock(
          x,
          y,
          width,
          height,
          terrain,
          target,
        );

        if (!inBlock) result[idx] = replacement;
      }

    return result;
  },

  unifyShores: (
    terrain: TerrainName[],
    width: number,
    height: number,
  ): TerrainName[] => {
    const result = [...terrain];
    const visited = new Set<number>();

    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const start = generation.toIndex(x, y, width);
        if (result[start] !== TerrainName.WATER || visited.has(start)) continue;

        const region: number[] = [];
        const stack = [start];

        while (stack.length) {
          const idx = stack.pop()!;

          if (visited.has(idx)) continue;
          if (result[idx] !== TerrainName.WATER) continue;

          visited.add(idx);
          region.push(idx);

          const rx = idx % width;
          const ry = Math.floor(idx / width);

          if (rx > 0) stack.push(idx - 1);
          if (rx < width - 1) stack.push(idx + 1);
          if (ry > 0) stack.push(idx - width);
          if (ry < height - 1) stack.push(idx + width);
        }

        const counts = new Map<TerrainName, number>();
        const adjacent = new Set<number>();

        for (const idx of region) {
          const rx = idx % width;
          const ry = Math.floor(idx / width);

          for (const [dx, dy] of [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
          ]) {
            const nx = rx + dx;
            const ny = ry + dy;

            if (!generation.inBounds(nx, ny, width, height)) continue;

            const nIdx = generation.toIndex(nx, ny, width);
            const t = result[nIdx];

            if (t === TerrainName.WATER) continue;

            adjacent.add(nIdx);
            counts.set(t, (counts.get(t) ?? 0) + 1);
          }
        }

        if (!counts.size) continue;

        let dominant = TerrainName.GRASS;
        let maxCount = 0;

        for (const [t, c] of counts)
          if (c > maxCount) {
            maxCount = c;
            dominant = t;
          }

        const buffer = 3;
        const converted = new Set<number>();

        for (const idx of region) {
          const rx = idx % width;
          const ry = Math.floor(idx / width);

          for (let dy = -buffer; dy <= buffer; dy++)
            for (let dx = -buffer; dx <= buffer; dx++) {
              const nx = rx + dx;
              const ny = ry + dy;

              if (!generation.inBounds(nx, ny, width, height)) continue;
              const nIdx = generation.toIndex(nx, ny, width);

              if (result[nIdx] === TerrainName.WATER) continue;
              if (result[nIdx] === dominant) continue;

              converted.add(nIdx);
            }
        }

        for (const nIdx of converted) result[nIdx] = dominant;
      }

    return result;
  },

  nearTerrain: (
    grid: TerrainName[],
    idx: number,
    width: number,
    terrain: TerrainName,
  ): boolean => {
    const x = idx % width;
    const y = (idx - x) / width;

    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || nx >= width || ny < 0) continue;
        if (grid[ny * width + nx] === terrain) return true;
      }

    return false;
  },

  terrainProperties: (
    terrain: TerrainName,
    tileset: string | undefined,
    surface: SurfaceName | undefined,
  ): TiledProperty[] | undefined => {
    const properties: TiledProperty[] = [];

    if (surface) properties.push({ name: "surface", type: "string", value: surface });
    if (terrain === TerrainName.GRASS)
      properties.push({ name: "meadow", type: "bool", value: true });
    if (terrain === TerrainName.WATER) {
      properties.push({ name: "water", type: "bool", value: true });
      if (tileset === "cave_water")
        properties.push({ name: "waterPalette", type: "string", value: "cave" });
    }

    return properties.length ? properties : undefined;
  },

  borderProperties: (border: BorderConfig): TiledProperty[] | undefined => {
    const properties: TiledProperty[] = [];

    if (border.collides) properties.push({ name: "collides", type: "bool", value: true });
    if (border.collides && border.to === TerrainName.WATER)
      properties.push({ name: "clearance", type: "int", value: LEDGE_CLEARANCE });
    if (border.to === TerrainName.WATER)
      properties.push({ name: "shore", type: "bool", value: true });
    if (border.from === TerrainName.GRASS) {
      properties.push({ name: "meadow", type: "bool", value: true });
      properties.push({ name: "meadowEdge", type: "bool", value: true });
    }

    return properties.length ? properties : undefined;
  },

  createLayer: (
    id: number,
    name: string,
    width: number,
    height: number,
    data: number[],
    properties?: TiledProperty[],
  ) => ({
    id,
    name,
    type: "tilelayer" as const,
    visible: true,
    width,
    height,
    data,
    opacity: 1,
    x: 0,
    y: 0,
    ...(properties ? { properties } : {}),
  }),

  start: (
    biomes: LevelBiome[],
    seed: string,
    unlocked = 0,
    cult = 0,
    opened: MapName[] = [],
  ): Promise<GeneratedMap | null> => {
    return new Promise((resolve, reject) => {
      const worker = fork(join(__dirname, `../workers/generate.${__ext}`), [], {
        stdio: ["inherit", "inherit", "inherit", "ipc"],
      });

      const timeout = setTimeout(() => {
        worker.kill("SIGTERM");
        reject(new Error("Worker timed out"));
      }, 30_000);

      const cleanup = () => clearTimeout(timeout);

      worker.on("message", (result: GeneratedMap | null) => {
        cleanup();
        resolve(result);
      });

      worker.on("error", (err) => {
        cleanup();
        reject(err);
      });

      worker.on("exit", (code) => {
        cleanup();
        if (code !== 0) reject(new Error(`Worker exited with code ${code}`));
      });

      worker.send({ biomes, seed, unlocked, cult, opened });
    });
  },

  contours: {
    deneedle: (
      input: number[],
      limit: (x: number) => number,
      cap = 14,
    ): number[] => {
      const t = [...input];

      for (let pass = 0; pass < 3; pass++)
        for (const forward of [true, false])
          for (let i = 0; i < t.length - 1; i++) {
            const x = forward ? i + 1 : t.length - 2 - i;
            const near = x ? t[x - 1] : t[x + 1];

            if (t[x] <= CONTOUR_GONE) continue;

            if (near <= CONTOUR_GONE) {
              if (t[x] > cap) t[x] = Math.min(cap, limit(x));
              continue;
            }

            if (t[x] - near > cap) t[x] = Math.min(near + cap, limit(x));
            else if (near - t[x] > cap) t[x] = Math.min(near - cap, limit(x));
          }

      return t;
    },

    fillGaps: (
      input: number[],
      limit: (x: number) => number,
      widest = 5,
    ): number[] => {
      const t = [...input];
      const live: number[] = [];

      for (let x = 0; x < t.length; x++) if (t[x] > CONTOUR_GONE) live.push(x);

      for (let i = 0; i < live.length - 1; i++) {
        const left = live[i];
        const right = live[i + 1];
        const span = right - left;

        if (span <= 1 || span > widest + 1) continue;

        for (let x = left + 1; x < right; x++) {
          const blend = t[left] + ((t[right] - t[left]) * (x - left)) / span;
          t[x] = Math.max(1, Math.min(Math.round(blend), limit(x)));
        }
      }

      return t;
    },

    smooth: (input: number[], limit: (x: number) => number): number[] => {
      const t = [...input];

      for (let pass = 0; pass < 12; pass++) {
        let done = true;

        for (let x = 1; x < t.length - 1; x++) {
          const left = t[x - 1];
          const right = t[x + 1];

          if (t[x] <= CONTOUR_GONE) continue;

          if (
            left > t[x] &&
            right > t[x] &&
            left > CONTOUR_GONE &&
            right > CONTOUR_GONE
          ) {
            const raise = Math.min(left, right, limit(x));

            if (raise > t[x]) {
              t[x] = raise;
              done = false;
            }
          } else if (left < t[x] && right < t[x]) {
            t[x] = Math.max(left, right);
            done = false;
          }
        }

        if (done) break;
      }

      return t;
    },

    despike: (input: number[], limit: (x: number) => number): number[] => {
      const t = [...input];

      for (let x = 1; x < t.length; x++) {
        if (t[x] <= CONTOUR_GONE || t[x - 1] <= CONTOUR_GONE) continue;

        const step = t[x] - t[x - 1];

        if (step === -2)
          t[x] = t[x - 1] - 1 <= limit(x) ? t[x - 1] - 1 : t[x - 1] - 3;
        else if (step === 2)
          for (const want of [t[x - 1] + 1, t[x - 1] + 3])
            if (want <= limit(x)) {
              t[x] = want;
              break;
            }
      }

      return t;
    },

    treads: (input: number[], length: number): number[] => {
      const t = [...input];
      const steep = (x: number) =>
        t[x] > CONTOUR_GONE &&
        t[x + 1] > CONTOUR_GONE &&
        Math.abs(t[x + 1] - t[x]) >= 2;

      let x = 0;

      while (x < t.length - 1) {
        if (!steep(x) || !steep(x + 1)) {
          x++;
          continue;
        }

        let end = x + 1;
        while (end < t.length - 1 && steep(end)) end++;

        for (let start = x; start <= end; start += length) {
          let stop = Math.min(start + length - 1, end);
          if (end - stop === 1) stop = end;

          let top = Infinity;
          for (let i = start; i <= stop; i++) top = Math.min(top, t[i]);
          for (let i = start; i <= stop; i++) t[i] = top;

          if (stop === end) break;
        }

        x = end + 1;
      }

      return t;
    },

    bridge: (input: number[], limit: (x: number) => number): number[] => {
      const t = [...input];
      const live: number[] = [];

      for (let x = 0; x < t.length; x++) if (t[x] > CONTOUR_GONE) live.push(x);

      for (let i = 0; i < live.length - 1; i++) {
        const left = live[i];
        const right = live[i + 1];
        const span = right - left;

        if (span < 2) continue;

        for (let x = left + 1; x < right; x++) {
          const cap = limit(x);
          const blend = t[left] + ((t[right] - t[left]) * (x - left)) / span;

          t[x] = cap < 1 ? CONTOUR_GONE : Math.max(1, Math.min(Math.round(blend), cap));
        }
      }

      return t;
    },
  },

  masks: {
    erode: (input: Uint8Array, width: number, height: number): Uint8Array => {
      const mask = input.slice();
      const at = (x: number, y: number) =>
        x >= 0 && y >= 0 && x < width && y < height && mask[y * width + x] === 1;

      while (true) {
        const thin: number[] = [];

        for (let y = 0; y < height; y++)
          for (let x = 0; x < width; x++)
            if (
              at(x, y) &&
              ((!at(x, y - 1) && !at(x, y + 1)) || (!at(x - 1, y) && !at(x + 1, y)))
            )
              thin.push(y * width + x);

        if (!thin.length) return mask;
        for (const i of thin) mask[i] = 0;
      }
    },

    fillHoles: (
      input: Uint8Array,
      eligible: Uint8Array,
      width: number,
      height: number,
      most: number,
    ): Uint8Array => {
      const mask = input.slice();
      const seen = new Uint8Array(width * height);

      for (let start = 0; start < mask.length; start++) {
        if (mask[start] || !eligible[start] || seen[start]) continue;

        const stack = [start];
        const blob: number[] = [];
        let open = false;

        seen[start] = 1;

        while (stack.length) {
          const i = stack.pop()!;
          blob.push(i);

          const x = i % width;
          const y = (i / width) | 0;

          for (const { dx, dy } of DIRECTIONS_CARDINAL) {
            const nx = x + dx;
            const ny = y + dy;
            const n = ny * width + nx;

            if (nx < 0 || ny < 0 || nx >= width || ny >= height || !eligible[n]) {
              open = true;
              continue;
            }

            if (input[n] || seen[n]) continue;

            seen[n] = 1;
            stack.push(n);
          }
        }

        if (!open && blob.length <= most) for (const i of blob) mask[i] = 1;
      }

      return mask;
    },

    slivers: (
      input: Uint8Array,
      width: number,
      height: number,
      least: number,
    ): Uint8Array => {
      const mask = input.slice();
      const seen = new Uint8Array(width * height);

      for (let start = 0; start < mask.length; start++) {
        if (!mask[start] || seen[start]) continue;

        const stack = [start];
        const blob: number[] = [];

        seen[start] = 1;

        while (stack.length) {
          const i = stack.pop()!;
          blob.push(i);

          const x = i % width;
          const y = (i / width) | 0;

          for (const { dx, dy } of DIRECTIONS_CARDINAL) {
            const nx = x + dx;
            const ny = y + dy;
            const n = ny * width + nx;

            if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
            if (!mask[n] || seen[n]) continue;

            seen[n] = 1;
            stack.push(n);
          }
        }

        if (blob.length < least) for (const i of blob) mask[i] = 0;
      }

      return mask;
    },
  },

  rooms: {
    assign: (
      rooms: Room[],
      depths: number[],
      config: RoomConfig,
      rng: () => number,
      origin?: BiomeName,
    ) => {
      const { assignment, templates } = config;

      return rooms.map((_, i) => {
        const depth = depths[i];

        const eligible = templates.filter((t) => {
          if (t.origin && t.origin !== origin) return false;
          if (t.excludes && t.excludes === origin) return false;

          if (
            depth <= assignment.easyDepth &&
            t.difficulty !== RoomDifficulty.EASY
          )
            return false;

          if (t.depth?.min !== undefined && depth < t.depth.min) return false;
          if (t.depth?.max !== undefined && depth > t.depth.max) return false;

          return true;
        });

        const weight = eligible.reduce((sum, t) => sum + (t.weight ?? 1), 0);
        let roll = rng() * weight;

        for (const t of eligible) {
          roll -= t.weight ?? 1;
          if (roll <= 0) return t;
        }

        return eligible[eligible.length - 1];
      });
    },

    place: (
      width: number,
      height: number,
      size: { width: Range; height: Range },
      count: number,
      padding: number,
      rooms: Room[],
      rng: () => number,
      range?: Range,
    ) => {
      for (let i = 0; i < count; i++) {
        const w =
          size.width.min +
          Math.floor(rng() * (size.width.max - size.width.min));
        const h =
          size.height.min +
          Math.floor(rng() * (size.height.max - size.height.min));
        const x = 1 + Math.floor(rng() * (width - w - 2));

        const yMin = Math.max(range?.min ?? 1, DUNGEON_WALL_HEADROOM);
        const yMax = Math.min(range?.max ?? height - h - 2, height - h - 2);

        const y = yMin + Math.floor(rng() * (yMax - yMin + 1));

        const candidate: Room = { x, y, width: w, height: h };
        const overlaps = rooms.some(
          (r) =>
            candidate.x - padding < r.x + r.width &&
            candidate.x + candidate.width + padding > r.x &&
            candidate.y - padding < r.y + r.height &&
            candidate.y + candidate.height + padding > r.y,
        );

        if (!overlaps) rooms.push(candidate);
      }
    },

    recess: {
      rect: {
        place: (
          terrain: TerrainName[],
          room: Room,
          innerWidth: number,
          innerHeight: number,
          mapWidth: number,
          mapHeight: number,
          rng: () => number,
        ): { x: number; y: number; w: number; h: number } | null => {
          const maxAttempts = 10;

          for (let attempt = 0; attempt < maxAttempts; attempt++) {
            const rw = Math.min(
              innerWidth,
              DUNGEON_RECESS_MIN_W +
                Math.floor(
                  rng() * (DUNGEON_RECESS_MAX_W - DUNGEON_RECESS_MIN_W),
                ),
            );
            const rh = Math.min(
              innerHeight,
              DUNGEON_RECESS_MIN_H +
                Math.floor(
                  rng() * (DUNGEON_RECESS_MAX_H - DUNGEON_RECESS_MIN_H),
                ),
            );
            const rx =
              room.x +
              DUNGEON_RECESS_MARGIN +
              Math.floor(rng() * Math.max(1, innerWidth - rw));
            const ry =
              room.y +
              DUNGEON_RECESS_MARGIN +
              Math.floor(rng() * Math.max(1, innerHeight - rh));

            let blocked = false;

            for (
              let dy = -DUNGEON_RECESS_GAP;
              dy <= rh + DUNGEON_RECESS_GAP - 1 && !blocked;
              dy++
            )
              for (
                let dx = -DUNGEON_RECESS_GAP;
                dx <= rw + DUNGEON_RECESS_GAP - 1 && !blocked;
                dx++
              ) {
                if (dy >= 0 && dy < rh && dx >= 0 && dx < rw) continue;
                const ci = (ry + dy) * mapWidth + (rx + dx);

                if (
                  ci >= 0 &&
                  ci < mapWidth * mapHeight &&
                  terrain[ci] === TerrainName.RECESSED
                ) {
                  blocked = true;
                }
              }

            if (blocked) continue;

            generation.rooms.recess.rect.fill(
              terrain,
              rx,
              ry,
              rw,
              rh,
              mapWidth,
            );

            return { x: rx, y: ry, w: rw, h: rh };
          }

          return null;
        },

        fill: (
          terrain: TerrainName[],
          rx: number,
          ry: number,
          rw: number,
          rh: number,
          mapWidth: number,
        ) => {
          for (let dy = 0; dy < rh; dy++)
            for (let dx = 0; dx < rw; dx++) {
              const idx = (ry + dy) * mapWidth + (rx + dx);

              if (terrain[idx] === TerrainName.FLOOR)
                terrain[idx] = TerrainName.RECESSED;
            }
        },
      },
    },

    cornerRef: (
      room: Room,
      origin: RoomInteriorOrigin,
      tileWidth: number,
      tileHeight: number,
    ) => {
      const refs = {
        [RoomInteriorOrigin.TOP_RIGHT]: {
          x: (room.x + room.width) * tileWidth,
          y: room.y * tileHeight,
        },
        [RoomInteriorOrigin.TOP_LEFT]: {
          x: room.x * tileWidth,
          y: room.y * tileHeight,
        },
        [RoomInteriorOrigin.BOTTOM_RIGHT]: {
          x: (room.x + room.width) * tileWidth,
          y: (room.y + room.height) * tileHeight,
        },
        [RoomInteriorOrigin.BOTTOM_LEFT]: {
          x: room.x * tileWidth,
          y: (room.y + room.height) * tileHeight,
        },
      };

      return refs[origin];
    },

    isWallIntact: (
      terrain: TerrainName[],
      room: Room,
      piece: RoomInterior,
      mapWidth: number,
      mapHeight: number,
      tileWidth: number,
    ): boolean => {
      const furthestX = Math.min(...piece.entities.map((e) => e.x));
      const span = Math.ceil(Math.abs(furthestX) / tileWidth);

      const walls = {
        [RoomInteriorOrigin.TOP_RIGHT]: {
          along: (dx: number) => ({
            x: room.x + room.width - 1 - dx,
            y: room.y - 1,
          }),
          side: (dy: number) => ({ x: room.x + room.width, y: room.y + dy }),
          sideRange: [0, 1, 2],
        },
        [RoomInteriorOrigin.TOP_LEFT]: {
          along: (dx: number) => ({ x: room.x + dx, y: room.y - 1 }),
          side: (dy: number) => ({ x: room.x - 1, y: room.y + dy }),
          sideRange: [0, 1, 2],
        },
        [RoomInteriorOrigin.BOTTOM_RIGHT]: {
          along: (dx: number) => ({
            x: room.x + room.width - 1 - dx,
            y: room.y + room.height,
          }),
          side: (dy: number) => ({
            x: room.x + room.width,
            y: room.y + room.height - 1 + dy,
          }),
          sideRange: [-2, -1, 0],
        },
        [RoomInteriorOrigin.BOTTOM_LEFT]: {
          along: (dx: number) => ({ x: room.x + dx, y: room.y + room.height }),
          side: (dy: number) => ({
            x: room.x - 1,
            y: room.y + room.height - 1 + dy,
          }),
          sideRange: [-2, -1, 0],
        },
      };

      const { along, side, sideRange } = walls[piece.origin];
      const checks: { x: number; y: number }[] = [];

      for (let dx = 0; dx < span; dx++) checks.push(along(dx));
      for (const dy of sideRange) checks.push(side(dy));

      return checks.every(({ x, y }) => {
        if (x < 0 || y < 0 || x >= mapWidth || y >= mapHeight) return true;
        return terrain[y * mapWidth + x] !== TerrainName.FLOOR;
      });
    },

    fitsInRoom: (
      room: Room,
      piece: RoomInterior,
      tileWidth: number,
    ): boolean => {
      const furthestX = Math.min(...piece.entities.map((e) => e.x));
      return Math.abs(furthestX) <= room.width * tileWidth;
    },

    shuffle: <T>(arr: T[], rng: () => number): T[] => {
      const a = arr.slice();

      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }

      return a;
    },

    overlaps: (
      a: { minX: number; minY: number; maxX: number; maxY: number },
      b: { minX: number; minY: number; maxX: number; maxY: number },
    ) =>
      a.minX < b.maxX && a.maxX > b.minX && a.minY < b.maxY && a.maxY > b.minY,

    doorBounds: (
      terrain: TerrainName[],
      room: Room,
      mapWidth: number,
      mapHeight: number,
      tileWidth: number,
      tileHeight: number,
      clearance = 2,
    ) => {
      const boxes: {
        minX: number;
        minY: number;
        maxX: number;
        maxY: number;
      }[] = [];

      const open = (tx: number, ty: number) =>
        tx >= 0 &&
        ty >= 0 &&
        tx < mapWidth &&
        ty < mapHeight &&
        terrain[ty * mapWidth + tx] === TerrainName.FLOOR;

      const box = (tx: number, ty: number, ex: number, ey: number) => {
        const x0 = Math.min(tx, tx + ex);
        const x1 = Math.max(tx, tx + ex);
        const y0 = Math.min(ty, ty + ey);
        const y1 = Math.max(ty, ty + ey);

        boxes.push({
          minX: x0 * tileWidth,
          minY: y0 * tileHeight,
          maxX: (x1 + 1) * tileWidth,
          maxY: (y1 + 1) * tileHeight,
        });
      };

      for (let tx = room.x; tx < room.x + room.width; tx++) {
        if (open(tx, room.y - 1)) box(tx, room.y - 1, 0, clearance);
        if (open(tx, room.y + room.height))
          box(tx, room.y + room.height, 0, -clearance);
      }

      for (let ty = room.y; ty < room.y + room.height; ty++) {
        if (open(room.x - 1, ty)) box(room.x - 1, ty, clearance, 0);
        if (open(room.x + room.width, ty))
          box(room.x + room.width, ty, -clearance, 0);
      }

      return boxes;
    },
  },

  find: {
    spawn: (
      config: BiomeConfig,
      terrain: TerrainName[],
    ): { x: number; y: number } => {
      const { width, height, tileWidth, tileHeight } = config;

      const centerX = Math.floor(width / 2);
      const centerY = Math.floor(height / 2);

      const found = generation.spiralSearch(
        centerX,
        centerY,
        width,
        height,
        (x, y) =>
          config.terrain.includes(terrain[generation.toIndex(x, y, width)]),
      );

      const tile = found ?? { x: centerX, y: centerY };
      return generation.tileToWorld(tile.x, tile.y, tileWidth, tileHeight);
    },

    positions: {
      well: (
        config: BiomeConfig,
        terrain: TerrainName[],
        spawn: { x: number; y: number },
        count: number,
        seed: string,
        occupied?: Set<number>,
      ): { x: number; y: number }[] => {
        const { width, height, tileWidth, tileHeight } = config;

        const tile = {
          x: Math.floor(spawn.x / tileWidth),
          y: Math.floor(spawn.y / tileHeight),
        };
        const min = 40;
        const clearance = 2;
        const candidates: { x: number; y: number }[] = [];

        for (let y = 0; y < height; y++)
          for (let x = 0; x < width; x++) {
            const index = generation.toIndex(x, y, width);
            if (!config.terrain.includes(terrain[index])) continue;

            const distance = Math.abs(x - tile.x) + Math.abs(y - tile.y);
            if (distance < min) continue;

            if (
              !generation.hasTerrainMargin(
                x,
                y,
                clearance,
                terrain,
                config.terrain,
                width,
                height,
              )
            )
              continue;

            if (occupied) {
              let blocked = false;

              for (let dy = -clearance; dy <= clearance && !blocked; dy++)
                for (let dx = -clearance; dx <= clearance && !blocked; dx++)
                  if (occupied.has(generation.toIndex(x + dx, y + dy, width)))
                    blocked = true;

              if (blocked) continue;
            }

            candidates.push({ x, y });
          }

        const random = generation.seededRandom(generation.hash(`${seed}:wells`));

        for (let i = candidates.length - 1; i > 0; i--) {
          const j = Math.floor(random() * (i + 1));
          [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
        }

        const picks: { x: number; y: number }[] = [];
        const closest = clearance * 2 + 3;
        let spacing = Math.max(closest, Math.floor(Math.sqrt(candidates.length / count)));

        while (picks.length < count && spacing >= closest) {
          for (const c of candidates) {
            if (picks.length === count) break;
            if (picks.some((p) => Math.max(Math.abs(p.x - c.x), Math.abs(p.y - c.y)) < spacing)) continue;
            picks.push(c);
          }

          spacing = Math.floor(spacing * 0.75);
        }

        return picks.map((p) => generation.tileToWorld(p.x, p.y, tileWidth, tileHeight));
      },

      torch: (
        config: BiomeConfig,
        terrain: TerrainName[],
      ): { x: number; y: number }[] => {
        const { width, height, tileWidth, tileHeight } = config;
        const cells = generation.straightWallCells(
          terrain,
          TerrainName.WALL_MID,
          width,
          height,
        );

        const runs: { x: number; y: number }[][] = [];
        let run: { x: number; y: number }[] = [];

        for (const cell of cells) {
          const prev = run[run.length - 1];

          if (prev && (cell.y !== prev.y || cell.x !== prev.x + 1)) {
            runs.push(run);
            run = [];
          }

          run.push(cell);
        }

        if (run.length) runs.push(run);

        const positions: { x: number; y: number }[] = [];

        for (const r of runs) {
          const start = Math.floor((r.length % DUNGEON_TORCH_STRIDE) / 2);

          for (let k = start; k < r.length; k += DUNGEON_TORCH_STRIDE)
            positions.push(
              generation.tileToWorld(r[k].x, r[k].y, tileWidth, tileHeight),
            );
        }

        return positions;
      },

      ladder: (
        config: BiomeConfig,
        terrain: TerrainName[],
        count: number,
        torches: { x: number; y: number }[],
        seed: string,
      ): { x: number; y: number }[] => {
        const { width, height, tileWidth, tileHeight } = config;
        const all = generation.straightWallCells(
          terrain,
          TerrainName.WALL_BASE,
          width,
          height,
        );

        const torchTiles = torches.map((t) => ({
          x: Math.floor(t.x / tileWidth),
          y: Math.floor(t.y / tileHeight),
        }));

        const candidates = all.filter((c) =>
          torchTiles.every(
            (t) =>
              Math.max(Math.abs(c.x - t.x), Math.abs(c.y - t.y)) >=
              DUNGEON_LADDER_TORCH_CLEARANCE,
          ),
        );

        const positions: { x: number; y: number }[] = [];
        if (!candidates.length) return positions;

        for (let i = 0; i < count; i++) {
          const start = Math.floor((i * candidates.length) / count);
          const end = Math.floor(((i + 1) * candidates.length) / count);

          const slice = candidates.slice(start, end);
          if (!slice.length) continue;

          const hash = generation.spatialHash(slice.length, i, seed.length);
          const pick = slice[hash % slice.length];

          positions.push(
            generation.tileToWorld(pick.x, pick.y, tileWidth, tileHeight),
          );
        }

        return positions;
      },
    },
  },
};
