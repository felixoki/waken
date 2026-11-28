import { MapName, TiledMap } from "@server/types";
import { Scene } from "./Scene";
import { configs } from "@server/configs";
import { TileManager } from "../managers/Tile";
import { MapFactory } from "../factory/Map";

export default class SublevelScene extends Scene {
  private map: MapName;

  constructor(map: MapName) {
    super(map);
    this.map = map;
  }

  preload() {
    configs.maps[this.map].spritesheets.forEach((sheet) => {
      if (this.textures.exists(sheet.key)) return;

      if (sheet.image)
        this.load.image(sheet.key, `assets/sprites/${sheet.file}`);
      else
        this.load.spritesheet(sheet.key, `assets/sprites/${sheet.file}`, {
          frameWidth: sheet.frameWidth || 64,
          frameHeight: sheet.frameHeight || 64,
        });
    });
  }

  create() {
    super.create();

    const { tilemap, thresholds, colliders } = MapFactory.create(this, this.map);
    this.setTiles(new TileManager(tilemap, thresholds, colliders));

    this.physics.world.setBounds(
      0,
      0,
      tilemap.widthInPixels,
      tilemap.heightInPixels,
    );
    this.cameraManager.fitZoom();
  }

  teardown(): void {
    super.teardown();
    this.cache.tilemap.remove(this.map);
  }

  rebuild(tilemap: TiledMap): void {
    super.create();

    this.cache.tilemap.add(this.map, {
      format: Phaser.Tilemaps.Formats.TILED_JSON,
      data: tilemap,
    });

    const { tilemap: map, thresholds, colliders } = MapFactory.create(this, this.map);
    this.setTiles(new TileManager(map, thresholds, colliders));
    
    this.physics.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    this.cameraManager.fitZoom();
  }
}
