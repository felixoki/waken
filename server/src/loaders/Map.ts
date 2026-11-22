import { readFileSync } from "fs";
import { join } from "path";
import { fileURLToPath } from "url";
import {
  EntityConfig,
  EntityName,
  FishName,
  Item,
  MapName,
  Position,
  SpawnerConfig,
  SpotName,
  TextureSpawnerConfig,
  TiledMap,
  TiledObject,
  ZoneConfig,
  ZoneName,
} from "../types/index.js";
import { randomUUID } from "crypto";
import { configs } from "../configs/index.js";
import { MAX_HEALTH } from "../globals.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = join(__filename, "..");
const __maps = "../../../client/public/assets/maps";
const SPOT = "Spot";

export class MapLoader {
  load(map: string): TiledMap {
    const path = join(__dirname, __maps, map);
    const content = readFileSync(path, "utf-8");
    return JSON.parse(content) as TiledMap;
  }

  parseSpots(id: MapName, data: TiledMap): [SpotName, Position][] {
    const spots: [SpotName, Position][] = [];

    for (const layer of data.layers) {
      if (layer.type !== "objectgroup" || !layer.objects) continue;

      for (const obj of layer.objects) {
        if (obj.name !== SPOT) continue;

        const value = obj.properties?.find((p) => p.name === "spot")?.value;
        const name = Object.values(SpotName).find((spot) => spot === value);
        if (name) spots.push([name, { map: id, x: obj.x, y: obj.y }]);
      }
    }

    return spots;
  }

  parseEntities(id: MapName, data: TiledMap): EntityConfig[] {
    const entities: EntityConfig[] = [];

    const layers = data.layers.filter((layer) => layer.type === "objectgroup");

    for (const layer of layers) {
      if (!layer.objects) continue;

      for (const obj of layer.objects) {
        const config = this._createEntity(id, obj);
        if (config) entities.push(config);
      }
    }

    return entities;
  }

  private _createEntity(id: MapName, obj: TiledObject): EntityConfig | null {
    const name = EntityName[obj.name.toUpperCase() as keyof typeof EntityName];

    if (!name) return null;

    const maxHealth = configs.entities[name]?.maxHealth ?? MAX_HEALTH;
    const zone = this._parseZone(obj);
    const x = zone && obj.width > 1 ? obj.x + obj.width / 2 : obj.x;
    const y = zone && obj.height > 1 ? obj.y + obj.height / 2 : obj.y;

    return {
      id: randomUUID(),
      name,
      health: maxHealth,
      maxHealth,
      map: id,
      x,
      y,
      anchor:
        configs.entities[name]?.dialogue || configs.schedules[name]
          ? { map: id, x, y }
          : undefined,
      createdAt: Date.now(),
      isLocked: false,
      loot: this._parseContents(obj),
      spawner: this._parseSpawner(obj),
      textureSpawner: this._parseTextureSpawner(obj),
      zone,
      link: this._string(obj, "link"),
      quantity: this._number(obj, "quantity"),
    };
  }

  private _string(obj: TiledObject, name: string): string | undefined {
    const value = obj.properties?.find((p) => p.name === name)?.value;
    return typeof value === "string" && value ? value : undefined;
  }

  private _number(obj: TiledObject, name: string): number | undefined {
    const value = obj.properties?.find((p) => p.name === name)?.value;
    return typeof value === "number" ? value : undefined;
  }

  private _parseContents(
    obj: TiledObject,
  ): (Item & { chance: number })[] | undefined {
    const value = this._string(obj, "contents");
    if (!value) return undefined;

    const items = JSON.parse(value) as {
      name: EntityName;
      quantity: number;
    }[];

    return items.map((item) => ({
      ...item,
      stackable: configs.entities[item.name]?.metadata?.stackable ?? false,
      chance: 1,
    }));
  }

  private _parseSpawner(obj: TiledObject): SpawnerConfig | undefined {
    const value = this._string(obj, "spawner");
    return value ? (JSON.parse(value) as SpawnerConfig) : undefined;
  }

  private _parseTextureSpawner(
    obj: TiledObject,
  ): TextureSpawnerConfig | undefined {
    const value = this._string(obj, "textureSpawner");
    return value ? (JSON.parse(value) as TextureSpawnerConfig) : undefined;
  }

  private _parseZone(obj: TiledObject): ZoneConfig | undefined {
    const value = this._string(obj, "zone");
    if (!value) return undefined;

    const parsed = JSON.parse(value) as {
      type?: string;
      fish?: string[];
      width?: number;
      height?: number;
    };

    if (
      !parsed.type ||
      !(Object.values(ZoneName) as string[]).includes(parsed.type)
    )
      return undefined;

    const type = parsed.type as ZoneName;
    const width = parsed.width ?? (obj.width > 1 ? obj.width : 64);
    const height = parsed.height ?? (obj.height > 1 ? obj.height : 64);

    const config: ZoneConfig = { type, width, height };

    if (type === ZoneName.FISH) {
      const valid = Object.values(FishName) as string[];
      const fish = (parsed.fish ?? []).filter((name): name is FishName =>
        valid.includes(name),
      );

      if (!fish.length) return undefined;

      config.fish = fish;
    }

    return config;
  }
}
