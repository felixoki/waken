import {
  MapName,
  TiledLayer,
  TiledProperty,
  TiledTileData,
} from "@server/types";
import { Scene } from "../scenes/Scene";
import { configs } from "@server/configs";
import { Threshold } from "../managers/Tile";
import { handlers } from "../handlers";
import type { MeadowGrade, MeadowPalette, WaterPalette } from "@server/globals";
import type { MeadowBlend } from "../handlers/meadow";
import type { Fall } from "../handlers/water";

export class MapFactory {
  static create(
    scene: Scene,
    map: MapName,
  ): {
    tilemap: Phaser.Tilemaps.Tilemap;
    thresholds: Threshold[];
    colliders: Phaser.GameObjects.Rectangle[];
  } {
    const config = configs.maps[map];

    const tilemap = scene.make.tilemap({ key: map });
    const tilesets = config.spritesheets
      .filter((s) => s.asTileset)
      .map((s) => {
        const tileset = tilemap.addTilesetImage(
          s.key,
          s.key,
          s.frameWidth,
          s.frameHeight,
          0,
          0,
        );

        return tileset;
      })
      .filter((t): t is Phaser.Tilemaps.Tileset => t !== null);

    const rawLayers: TiledLayer[] =
      scene.cache.tilemap.get(map)?.data?.layers ?? [];

    let tileLayerIndex = 0;
    let objectLayerIndex = 0;
    let beach: Phaser.Tilemaps.TilemapLayer | undefined;
    let grading: { grade: MeadowGrade; layer: Phaser.Tilemaps.TilemapLayer } | undefined;
    const meadows = new Map<MeadowPalette, Phaser.Tilemaps.TilemapLayer[]>();
    const edges: Phaser.Tilemaps.TilemapLayer[] = [];
    const overhangs: Phaser.Tilemaps.TilemapLayer[] = [];
    const decks: Phaser.Tilemaps.TilemapLayer[] = [];
    const falls: Fall[] = [];
    let pits: Phaser.Tilemaps.TilemapLayer | undefined;
    let faces: Phaser.Tilemaps.TilemapLayer | undefined;
    const drawn: Phaser.Tilemaps.TilemapLayer[] = [];
    let waters:
      | { layer: Phaser.Tilemaps.TilemapLayer; palette?: WaterPalette; plunge?: number }
      | undefined;

    const thresholds: Threshold[] = [];
    const colliders: Phaser.GameObjects.Rectangle[] = [];

    rawLayers.forEach((rawLayer, overallIndex) => {
      const depth = overallIndex * 10;

      if (rawLayer.type === "tilelayer") {
        const data = tilemap.layers[tileLayerIndex];
        const currentIndex = tileLayerIndex;
        tileLayerIndex++;

        if (!data || data.name === "objects") return;

        const properties = data.properties as TiledProperty[] | undefined;

        const grade = properties?.find((prop) => prop.name === "meadowGrade")
          ?.value as MeadowGrade | undefined;
        if (grade) {
          const mask = tilemap.createLayer(currentIndex, tilesets, 0, 0);
          if (mask) grading = { grade, layer: mask.setVisible(false) };
          return;
        }

        const hasCollision = properties?.some(
          (prop) => prop.name === "collides" && prop.value === true,
        );

        const clearanceProp = properties?.find(
          (prop) => prop.name === "clearance",
        );
        const layerClearance =
          typeof clearanceProp?.value === "number"
            ? clearanceProp.value
            : undefined;

        const rendersAbove = properties?.some(
          (prop) => prop.name === "rendersAbove" && prop.value === true,
        );

        const walkable = properties?.some(
          (prop) => prop.name === "walkable" && prop.value === true,
        );

        const water = properties?.some(
          (prop) => prop.name === "water" && prop.value === true,
        );

        const meadow = properties?.some(
          (prop) => prop.name === "meadow" && prop.value === true,
        );

        const lakebed = properties?.some(
          (prop) => prop.name === "beach" && prop.value === true,
        );

        const layer = tilemap.createLayer(currentIndex, tilesets, 0, 0);

        if (!layer) return;
        if (rawLayer.visible === false) layer.setVisible(false);

        if (lakebed) beach = layer;
        drawn.push(layer);
        if (properties?.some((p) => p.name === "void" && p.value === true))
          pits = layer;
        if (properties?.some((p) => p.name === "faces" && p.value === true))
          faces = layer;
        if (water)
          waters = {
            layer,
            palette: properties?.find((p) => p.name === "waterPalette")
              ?.value as WaterPalette | undefined,
            plunge: properties?.find((p) => p.name === "plunge")?.value as
              | number
              | undefined,
          };
        if (
          properties?.some(
            (p) => (p.name === "deck" || p.name === "shore") && p.value === true,
          )
        )
          decks.push(layer);
        if (properties?.some((p) => p.name === "overhang" && p.value === true))
          overhangs.push(layer);
        if (meadow) {
          const palette = (properties?.find((p) => p.name === "meadowPalette")
            ?.value ?? "grass") as MeadowPalette;
          meadows.set(palette, [...(meadows.get(palette) ?? []), layer]);
          if (
            properties?.some((p) => p.name === "meadowEdge" && p.value === true)
          )
            edges.push(layer);
        }

        if (hasCollision) {
          layer.setCollisionByExclusion([-1, 0]);
          this.createCollisions(
            scene,
            layer,
            thresholds,
            colliders,
            depth,
            layerClearance,
            walkable,
          );
        }

        if (rendersAbove) layer.setDepth(10000 + depth);
        else layer.setDepth(depth);
      }

      if (rawLayer.type === "objectgroup") {
        const layer = tilemap.objects[objectLayerIndex];
        objectLayerIndex++;

        if (!layer) return;

        const properties = layer.properties as TiledProperty[];

        if (!properties || !Array.isArray(properties)) return;

        if (properties.some((p) => p.name === "waterfalls" && p.value === true))
          for (const object of layer.objects)
            falls.push({
              rect: new Phaser.Geom.Rectangle(
                object.x ?? 0,
                object.y ?? 0,
                object.width ?? 0,
                object.height ?? 0,
              ),
              open: ((object.properties ?? []) as TiledProperty[]).some(
                (p) => p.name === "open" && p.value === true,
              ),
            });

        const render = properties.some(
          (prop) => prop.name === "renders" && prop.value === true,
        );

        const rendersAbove = properties.some(
          (prop) => prop.name === "rendersAbove" && prop.value === true,
        );

        const texture = properties.find((prop) => prop.name === "texture");

        const layerDepth = rendersAbove ? 10000 + depth : depth;

        if (render && typeof texture?.value === "string")
          this.createStaticLayer(
            scene,
            tilemap,
            layer,
            texture.value,
            layerDepth,
          );
      }
    });

    const texture = grading && handlers.meadow.blend(scene, grading.layer);
    const blend: MeadowBlend | undefined =
      grading && texture ? { grade: grading.grade, texture } : undefined;

    if (waters)
      handlers.water.apply(
        scene,
        waters.layer,
        beach,
        waters.palette,
        decks,
        overhangs,
        blend,
        waters.plunge,
      );
    handlers.water.falls(scene, falls);
    if (pits && faces)
      handlers.glow.apply(
        scene,
        pits,
        drawn.slice(drawn.indexOf(pits) + 1, drawn.indexOf(faces) + 1).reverse(),
      );
    for (const [palette, layers] of meadows)
      handlers.meadow.apply(scene, layers, palette, edges, blend);
    if (blend) handlers.fog.apply(scene, blend, tilemap.widthInPixels, tilemap.heightInPixels);

    return { tilemap, thresholds, colliders };
  }

  private static createStaticLayer(
    scene: Scene,
    tilemap: Phaser.Tilemaps.Tilemap,
    layer: Phaser.Tilemaps.ObjectLayer,
    texture: string,
    depth: number,
  ): void {
    layer.objects.forEach((obj) => {
      if (!obj.gid) return;

      const tileset = tilemap.tilesets.find((ts) => ts.name === texture);
      if (!tileset) return;

      const id = obj.gid - tileset.firstgid;
      const x = obj.x ?? 0;
      const y = obj.y ?? 0;

      const image = scene.add.image(x, y, texture, id);
      image.setOrigin(0, 1);
      image.setDepth(depth);
    });
  }

  private static createCollisions(
    scene: Scene,
    layer: Phaser.Tilemaps.TilemapLayer,
    thresholds: Threshold[],
    colliders: Phaser.GameObjects.Rectangle[],
    depth: number,
    layerClearance?: number,
    walkable?: boolean,
  ): void {
    const tiles = layer.getTilesWithin().filter((t) => t.collides);

    const walls = scene.managers.physics.groups.walls;

    tiles.forEach((tile) => {
      const tileset = tile.tileset;
      if (!tileset) return;

      const id = tile.index - tileset.firstgid;
      const data = (tileset.tileData as Record<number, TiledTileData>)[id];

      if (!data?.objectgroup?.objects) return;

      let isThreshold = false;
      const tileThresholds: Threshold[] = [];

      data.objectgroup.objects.forEach((obj) => {
        const worldX = tile.pixelX + (obj.x || 0);
        const worldY = tile.pixelY + (obj.y || 0);

        if (!obj.width || !obj.height) return;

        const rendersAbove = obj.properties?.find(
          (p) => p.name === "rendersAbove",
        );

        const rect = scene.add.rectangle(
          worldX + obj.width / 2,
          worldY + obj.height / 2,
          obj.width,
          obj.height,
        );

        rect.setVisible(false);

        const clearance = obj.properties?.find((p) => p.name === "clearance");
        const tileClearance =
          clearance !== undefined ? clearance.value : layerClearance;
        if (typeof tileClearance === "number")
          rect.setData("clearance", tileClearance);
        if (walkable) rect.setData("walkable", true);

        walls.add(rect);

        if (rendersAbove !== undefined) {
          isThreshold = true;

          rect.setData("threshold", {
            tileY: tile.pixelY,
            rendersAbove: rendersAbove.value === true,
          });

          thresholds.push({
            body: rect,
            tileY: tile.pixelY,
            rendersAbove: rendersAbove.value === true,
            clearance:
              typeof tileClearance === "number" ? tileClearance : undefined,
          });

          tileThresholds.push(thresholds[thresholds.length - 1]);

          return;
        }

        colliders.push(rect);
      });

      if (isThreshold) {
        const tileset = tile.tileset!;
        const frame = tile.index - tileset.firstgid;
        const image = scene.add.image(
          tile.pixelX,
          tile.pixelY,
          tileset.name,
          frame,
        );

        image.setOrigin(0, 0);
        image.setDepth(1000 + tile.pixelY);
        tile.setVisible(false);

        for (const t of tileThresholds) {
          t.image = image;
          t.depth = depth;
        }
      }
    });
  }
}
