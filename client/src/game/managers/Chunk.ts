import { CHUNK_PIXEL_SIZE, CHUNK_ACTIVATION_RADIUS } from "@server/globals";
import { MapName } from "@server/types";

export type ChunkPosition = { map: MapName; x: number; y: number };

const OFFSET = 32768;
const SPAN = 65536;

export class ChunkManager {
  private active = new Map<MapName, Set<number>>();
  private maps: MapName[] = [];
  private keys: number[] = [];
  private count = -1;

  updateFromPositions(
    positions: ChunkPosition[],
    count = positions.length,
  ): boolean {
    let same = count === this.count;

    for (let i = 0; i < count; i++) {
      const p = positions[i];
      const key = this._key(
        Math.floor(p.x / CHUNK_PIXEL_SIZE),
        Math.floor(p.y / CHUNK_PIXEL_SIZE),
      );

      if (this.maps[i] !== p.map || this.keys[i] !== key) same = false;
      this.maps[i] = p.map;
      this.keys[i] = key;
    }

    this.count = count;
    if (same) return false;

    for (const chunks of this.active.values()) chunks.clear();
    const r = CHUNK_ACTIVATION_RADIUS;

    for (let i = 0; i < count; i++) {
      const p = positions[i];
      const cx = Math.floor(p.x / CHUNK_PIXEL_SIZE);
      const cy = Math.floor(p.y / CHUNK_PIXEL_SIZE);

      let chunks = this.active.get(p.map);
      if (!chunks) {
        chunks = new Set();
        this.active.set(p.map, chunks);
      }

      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++)
          chunks.add(this._key(cx + dx, cy + dy));
    }

    return true;
  }

  isActive(map: MapName, x: number, y: number): boolean {
    return (
      this.active
        .get(map)
        ?.has(
          this._key(
            Math.floor(x / CHUNK_PIXEL_SIZE),
            Math.floor(y / CHUNK_PIXEL_SIZE),
          ),
        ) ?? false
    );
  }

  private _key(cx: number, cy: number): number {
    return (cx + OFFSET) * SPAN + cy + OFFSET;
  }
}
