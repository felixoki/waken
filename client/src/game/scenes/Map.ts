import { MapName } from "@server/types";
import { Scene } from "./Scene";
import { MapFactory } from "../factory/Map";
import { Texture } from "../loaders/Texture";
import { TileManager } from "../managers/Tile";

export default class MapScene extends Scene {
  private map: MapName;

  constructor(map: MapName) {
    super(map);
    this.map = map;
  }

  preload() {
    Texture.load(this, this.map);
  }

  create() {
    super.create();

    const { tilemap, thresholds, colliders } = MapFactory.create(this, this.map);
    this.setTiles(new TileManager(tilemap, thresholds, colliders));
    this.physics.world.setBounds(0, 0, tilemap.widthInPixels, tilemap.heightInPixels);

    this.cameraManager.fitZoom();
  }
}
