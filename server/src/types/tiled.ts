export interface TiledMap {
  width: number;
  height: number;
  tilewidth: number;
  tileheight: number;
  layers: TiledLayer[];
  tilesets: TiledTileset[];
  properties?: TiledProperty[];
}

export interface TiledLayer {
  id: number;
  name: string;
  type: "tilelayer" | "objectgroup";
  visible: boolean;
  width?: number;
  height?: number;
  data?: number[];
  objects?: TiledObject[];
  properties?: TiledProperty[];
  opacity?: number;
  x?: number;
  y?: number;
  draworder?: string;
}

export type TiledTileLayer = TiledLayer & {
  type: "tilelayer";
  data: number[];
};

export interface TiledObject {
  id: number;
  name: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  properties?: TiledProperty[];
}

export type TiledValue = string | number | boolean;

export interface TiledProperty {
  name: string;
  type: string;
  value: TiledValue;
}

export interface TiledTilesetData {
  name: string;
  columns: number;
  tilecount: number;
  tilewidth: number;
  tileheight: number;
  image: string;
  imagewidth: number;
  imageheight: number;
  margin: number;
  spacing: number;
  tiles?: TiledTile[];
}

export type TiledTileset =
  | { firstgid: number; source: string }
  | (TiledTilesetData & { firstgid: number });

export interface TiledTile {
  id: number;
  animation?: { tileid: number; duration: number }[];
  objectgroup?: { objects: TiledObject[] };
  properties?: TiledProperty[];
}

export interface TiledTileData {
  animation?: { tileid: number; duration: number }[];
  objectgroup?: { objects: TiledObject[] };
}
