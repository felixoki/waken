import {
  CritterName,
  ComponentName,
  Direction,
  EntityDefinition,
  EntityName,
} from "../../types";

export const flora: Partial<Record<EntityName, EntityDefinition>> = {
  [EntityName.GLOWSHROOM1]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.LIGHT,
        config: {
          radius: 40,
          intensity: 0.7,
          color: 0x7fe8c4,
        },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 7, start: 5, end: 6 },
            { row: 8, start: 5, end: 6 },
          ],
        },
        key: "glowshroom1_texture",
      },
      {
        name: ComponentName.BODY,
        config: {
          width: 10,
          height: 6,
          offsetX: 11,
          offsetY: 16,
          collides: false,
          static: true,
        },
      },
      { name: ComponentName.BOUNCE },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Glowshroom",
      description: "A cluster of small mushrooms that glows faintly green.",
      stackable: true,
      icon: { spritesheet: "nature", row: 8, col: 4 },
      weight: 0.05,
    },
  },
  [EntityName.GLOWSHROOM2]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.LIGHT,
        config: {
          radius: 56,
          intensity: 0.8,
          color: 0x7fe8c4,
        },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 7, start: 7, end: 8 },
            { row: 8, start: 7, end: 8 },
          ],
        },
        key: "glowshroom2_texture",
      },
      {
        name: ComponentName.BODY,
        config: {
          width: 17,
          height: 8,
          offsetX: 6,
          offsetY: 16,
          collides: false,
          static: true,
        },
      },
      { name: ComponentName.BOUNCE },
      { name: ComponentName.POINTABLE },
      {
        name: ComponentName.PICKABLE,
        config: { item: EntityName.GLOWSHROOM1, quantity: 2 },
      },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Glowshroom",
      description: "A cluster of small mushrooms that glows faintly green.",
    },
  },
  [EntityName.GLOWSHROOM3]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.LIGHT,
        config: {
          radius: 72,
          intensity: 0.9,
          color: 0x7fe8c4,
        },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 7, start: 9, end: 10 },
            { row: 8, start: 9, end: 10 },
          ],
        },
        key: "glowshroom3_texture",
      },
      {
        name: ComponentName.BODY,
        config: {
          width: 24,
          height: 16,
          offsetX: 4,
          offsetY: 14,
          collides: false,
          static: true,
        },
      },
      { name: ComponentName.BOUNCE },
      { name: ComponentName.POINTABLE },
      {
        name: ComponentName.PICKABLE,
        config: { item: EntityName.GLOWSHROOM1, quantity: 3 },
      },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Glowshroom",
      description: "A cluster of small mushrooms that glows faintly green.",
    },
  },
  [EntityName.TREE1]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.BIRDS] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 23, start: 5, end: 8 },
            { row: 24, start: 5, end: 8 },
            { row: 25, start: 5, end: 8 },
            { row: 26, start: 5, end: 8 },
            { row: 27, start: 5, end: 8 },
          ],
        },
        key: "tree1_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 25,
          offsetX: 24,
          offsetY: 47,
          static: true,
        },
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      {
        name: ComponentName.FELLABLE,
        config: {
          drop: { name: EntityName.WOOD, quantity: 1 },
          bonus: { name: EntityName.HAZELNUT, quantity: 1, chance: 0.25 },
          hive: { x: -15, y: 3 },
        },
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.TREE2]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.BIRDS] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 23, start: 9, end: 12 },
            { row: 24, start: 9, end: 12 },
            { row: 25, start: 9, end: 12 },
            { row: 26, start: 9, end: 12 },
          ],
        },
        key: "tree2_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 24,
          offsetX: 24,
          offsetY: 32,
          static: true,
        },
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      {
        name: ComponentName.FELLABLE,
        config: {
          drop: { name: EntityName.WOOD, quantity: 1 },
          bonus: { name: EntityName.HAZELNUT, quantity: 1, chance: 0.25 },
          hive: { x: -15, y: 2 },
        },
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.TREE4]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.BIRDS] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 23, start: 13, end: 18 },
            { row: 24, start: 13, end: 18 },
            { row: 25, start: 13, end: 18 },
            { row: 26, start: 13, end: 18 },
            { row: 27, start: 13, end: 18 },
          ],
        },
        key: "tree4_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 25,
          offsetX: 36,
          offsetY: 47,
          static: true,
        },
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      {
        name: ComponentName.FELLABLE,
        config: {
          drop: { name: EntityName.WOOD, quantity: 1 },
          bonus: { name: EntityName.HAZELNUT, quantity: 1, chance: 0.25 },
          hive: { x: -24, y: 4 },
        },
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.TREE5]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.BIRDS] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 23, start: 19, end: 22 },
            { row: 24, start: 19, end: 22 },
            { row: 25, start: 19, end: 22 },
            { row: 26, start: 19, end: 22 },
            { row: 27, start: 19, end: 22 },
          ],
        },
        key: "tree5_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 25,
          offsetX: 24,
          offsetY: 47,
          static: true,
        },
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      {
        name: ComponentName.FELLABLE,
        config: {
          drop: { name: EntityName.WOOD, quantity: 1 },
          bonus: { name: EntityName.HAZELNUT, quantity: 1, chance: 0.25 },
          hive: { x: -17, y: 4 },
        },
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.TREE6]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.BIRDS] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 23, start: 23, end: 27 },
            { row: 24, start: 23, end: 27 },
            { row: 25, start: 23, end: 27 },
            { row: 26, start: 23, end: 27 },
            { row: 27, start: 23, end: 27 },
          ],
        },
        key: "tree6_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 25,
          offsetX: 28,
          offsetY: 47,
          static: true,
        },
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      {
        name: ComponentName.FELLABLE,
        config: {
          drop: { name: EntityName.WOOD, quantity: 1 },
          bonus: { name: EntityName.HAZELNUT, quantity: 1, chance: 0.25 },
        },
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.TREE7]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.BIRDS] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 23, start: 28, end: 32 },
            { row: 24, start: 28, end: 32 },
            { row: 25, start: 28, end: 32 },
            { row: 26, start: 28, end: 32 },
            { row: 27, start: 28, end: 32 },
            { row: 28, start: 28, end: 32 },
          ],
        },
        key: "tree7_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 33,
          offsetX: 32,
          offsetY: 55,
          static: true,
        },
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      {
        name: ComponentName.FELLABLE,
        config: {
          drop: { name: EntityName.WOOD, quantity: 1 },
          bonus: { name: EntityName.HAZELNUT, quantity: 1, chance: 0.25 },
        },
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.TREE8]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.BIRDS] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 28, start: 1, end: 5 },
            { row: 29, start: 1, end: 5 },
            { row: 30, start: 1, end: 5 },
            { row: 31, start: 1, end: 5 },
            { row: 32, start: 1, end: 5 },
          ],
        },
        key: "tree8_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 25,
          offsetX: 32,
          offsetY: 47,
          static: true,
        },
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      {
        name: ComponentName.FELLABLE,
        config: {
          drop: { name: EntityName.WOOD, quantity: 1 },
          bonus: { name: EntityName.HAZELNUT, quantity: 1, chance: 0.25 },
        },
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.APPLETREE2]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 23, start: 1, end: 4 },
            { row: 24, start: 1, end: 4 },
            { row: 25, start: 1, end: 4 },
            { row: 26, start: 1, end: 4 },
          ],
        },
        key: "appletree2_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 24,
          offsetX: 24,
          offsetY: 32,
          static: true,
        },
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      {
        name: ComponentName.FELLABLE,
        config: {
          drop: { name: EntityName.WOOD, quantity: 1 },
          bonus: { name: EntityName.HAZELNUT, quantity: 1, chance: 0.25 },
        },
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.STUMP1]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 21, start: 1, end: 3 },
            { row: 22, start: 1, end: 3 },
          ],
        },
        key: "stump1_texture",
      },
      {
        name: ComponentName.BODY,
        config: { width: 28, height: 8, offsetX: 12, offsetY: 8, static: true },
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.STUMP2]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 21, start: 4, end: 5 },
            { row: 22, start: 4, end: 5 },
          ],
        },
        key: "stump2_texture",
      },
      {
        name: ComponentName.BODY,
        config: { width: 12, height: 8, offsetX: 12, offsetY: 8, static: true },
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.BUSH1]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.FIREFLIES] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 1, start: 1, end: 3 },
            { row: 2, start: 1, end: 3 },
            { row: 3, start: 1, end: 3 },
          ],
        },
        key: "bush1_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 24,
          height: 12,
          offsetX: 12,
          offsetY: 24,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.BUSH2]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.FIREFLIES] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 1, start: 4, end: 5 },
            { row: 2, start: 4, end: 5 },
          ],
        },
        key: "bush2_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 12,
          offsetX: 8,
          offsetY: 16,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.BUSH3]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.FIREFLIES] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 1, start: 6, end: 8 },
            { row: 2, start: 6, end: 8 },
            { row: 3, start: 6, end: 8 },
          ],
        },
        key: "bush3_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 27,
          height: 14,
          offsetX: 10,
          offsetY: 24,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.BUSH4]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.FIREFLIES] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 1, start: 9, end: 10 },
            { row: 2, start: 9, end: 10 },
          ],
        },
        key: "bush4_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 15,
          height: 8,
          offsetX: 8,
          offsetY: 16,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.REED1]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.FIREFLIES] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 15, start: 1, end: 1 },
          ],
        },
        key: "reed1_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 16,
          offsetX: 0,
          offsetY: 0,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.REED2]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.FIREFLIES] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 15, start: 2, end: 2 },
          ],
        },
        key: "reed2_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 16,
          offsetX: 0,
          offsetY: 0,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.REED3]: {
    facing: Direction.DOWN,
    moving: [],
    offset: { y: -8 },
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.FIREFLIES] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 15, start: 3, end: 3 },
            { row: 16, start: 3, end: 3 },
          ],
        },
        key: "reed3_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 24,
          offsetX: 0,
          offsetY: 8,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.REED7]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.FIREFLIES] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 15, start: 24, end: 24 },
          ],
        },
        key: "reed7_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 16,
          offsetX: 0,
          offsetY: 0,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.REED8]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.FIREFLIES] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 15, start: 25, end: 25 },
          ],
        },
        key: "reed8_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 16,
          offsetX: 0,
          offsetY: 0,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.REED9]: {
    facing: Direction.DOWN,
    moving: [],
    offset: { y: -8 },
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.FIREFLIES] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 15, start: 26, end: 26 },
            { row: 16, start: 26, end: 26 },
          ],
        },
        key: "reed9_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 24,
          offsetX: 0,
          offsetY: 8,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.REED13]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.FIREFLIES] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 15, start: 30, end: 30 },
          ],
        },
        key: "reed13_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 16,
          offsetX: 0,
          offsetY: 0,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.REED14]: {
    facing: Direction.DOWN,
    moving: [],
    offset: { y: -8 },
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.FIREFLIES] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 15, start: 31, end: 31 },
            { row: 16, start: 31, end: 31 },
          ],
        },
        key: "reed14_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 24,
          offsetX: 0,
          offsetY: 8,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.REED15]: {
    facing: Direction.DOWN,
    moving: [],
    offset: { y: -8 },
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.FIREFLIES] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 15, start: 32, end: 32 },
            { row: 16, start: 32, end: 32 },
          ],
        },
        key: "reed15_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 24,
          offsetX: 0,
          offsetY: 8,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.CATTAIL1]: {
    sinks: true,
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 15, start: 4, end: 5 },
            { row: 16, start: 4, end: 5 },
          ],
        },
        key: "cattail1_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 12,
          offsetX: 8,
          offsetY: 18,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.CATTAIL2]: {
    sinks: true,
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 15, start: 6, end: 7 },
            { row: 16, start: 6, end: 7 },
          ],
        },
        key: "cattail2_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 12,
          offsetX: 8,
          offsetY: 18,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.CATTAIL3]: {
    sinks: true,
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 15, start: 8, end: 9 },
            { row: 16, start: 8, end: 9 },
          ],
        },
        key: "cattail3_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 12,
          offsetX: 8,
          offsetY: 18,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.CATTAIL4]: {
    sinks: true,
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 15, start: 10, end: 11 },
            { row: 16, start: 10, end: 11 },
          ],
        },
        key: "cattail4_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 12,
          offsetX: 8,
          offsetY: 18,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.SEDGE1]: {
    sinks: true,
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 15, start: 12, end: 13 },
            { row: 16, start: 12, end: 13 },
          ],
        },
        key: "sedge1_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 12,
          offsetX: 8,
          offsetY: 18,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.SEDGE2]: {
    sinks: true,
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 15, start: 14, end: 15 },
            { row: 16, start: 14, end: 15 },
          ],
        },
        key: "sedge2_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 12,
          offsetX: 8,
          offsetY: 18,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.SEDGE3]: {
    sinks: true,
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 15, start: 16, end: 17 },
            { row: 16, start: 16, end: 17 },
          ],
        },
        key: "sedge3_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 12,
          offsetX: 8,
          offsetY: 18,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.SEDGE4]: {
    sinks: true,
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 15, start: 18, end: 19 },
            { row: 16, start: 18, end: 19 },
          ],
        },
        key: "sedge4_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 12,
          offsetX: 8,
          offsetY: 18,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.SEDGE5]: {
    sinks: true,
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 15, start: 20, end: 20 },
            { row: 16, start: 20, end: 20 },
          ],
        },
        key: "sedge5_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 12,
          height: 12,
          offsetX: 2,
          offsetY: 18,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.WATER_LILY1]: {
    floats: true,
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE_ANIMATION,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 54, start: 1, end: 3 },
            { row: 55, start: 1, end: 3 },
          ],
          frames: 6,
          direction: "vertical",
          frameRate: 10,
          repeat: -1,
          autoplay: true,
        },
      },
      {
        name: ComponentName.BODY,
        config: {
          width: 32,
          height: 16,
          offsetX: 8,
          offsetY: 8,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
        config: { quiet: true },
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Water lily",
      description: "A pale lily bloom on its pad, plucked from still water.",
      stackable: true,
      icon: { spritesheet: "items", row: 39, col: 24 },
      weight: 0.05,
    },
  },
  [EntityName.WATER_LILY2]: {
    floats: true,
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE_ANIMATION,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 54, start: 4, end: 6 },
            { row: 55, start: 4, end: 6 },
          ],
          frames: 6,
          direction: "vertical",
          frameRate: 10,
          repeat: -1,
          autoplay: true,
        },
      },
      {
        name: ComponentName.BODY,
        config: {
          width: 32,
          height: 16,
          offsetX: 8,
          offsetY: 8,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
        config: { quiet: true },
      },
      { name: ComponentName.POINTABLE },
      {
        name: ComponentName.PICKABLE,
        config: { item: EntityName.WATER_LILY1, quantity: 1 },
      },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Water lily",
    },
  },
  [EntityName.TREE9]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.BIRDS] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 43, start: 1, end: 6 },
            { row: 44, start: 1, end: 6 },
            { row: 45, start: 1, end: 6 },
            { row: 46, start: 1, end: 6 },
            { row: 47, start: 1, end: 6 },
            { row: 48, start: 1, end: 6 },
            { row: 49, start: 1, end: 6 },
          ],
        },
        key: "tree9_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 24,
          height: 33,
          offsetX: 40,
          offsetY: 63,
          static: true,
        },
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      {
        name: ComponentName.FELLABLE,
        config: {
          drop: { name: EntityName.WOOD, quantity: 1 },
          bonus: { name: EntityName.HAZELNUT, quantity: 1, chance: 0.25 },
        },
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.TREE10]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.BIRDS] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 43, start: 7, end: 11 },
            { row: 44, start: 7, end: 11 },
            { row: 45, start: 7, end: 11 },
            { row: 46, start: 7, end: 11 },
            { row: 47, start: 7, end: 11 },
            { row: 48, start: 7, end: 11 },
          ],
        },
        key: "tree10_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 18,
          height: 25,
          offsetX: 24,
          offsetY: 55,
          static: true,
        },
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      {
        name: ComponentName.FELLABLE,
        config: {
          drop: { name: EntityName.WOOD, quantity: 1 },
          bonus: { name: EntityName.HAZELNUT, quantity: 1, chance: 0.25 },
        },
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.TREE11]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.BIRDS] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 27, start: 9, end: 12 },
            { row: 28, start: 9, end: 12 },
            { row: 29, start: 9, end: 12 },
            { row: 30, start: 9, end: 12 },
          ],
        },
        key: "tree11_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 9,
          offsetX: 29,
          offsetY: 39,
          static: true,
        },
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      {
        name: ComponentName.FELLABLE,
        config: {
          drop: { name: EntityName.WOOD, quantity: 1 },
          bonus: { name: EntityName.HAZELNUT, quantity: 1, chance: 0.25 },
        },
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.BUSH5]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 1, start: 18, end: 20 },
            { row: 2, start: 18, end: 20 },
            { row: 3, start: 18, end: 20 },
          ],
        },
        key: "bush5_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 34,
          height: 10,
          offsetX: 7,
          offsetY: 20,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.BUSH6]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 1, start: 21, end: 23 },
            { row: 2, start: 21, end: 23 },
            { row: 3, start: 21, end: 23 },
          ],
        },
        key: "bush6_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 30,
          height: 9,
          offsetX: 9,
          offsetY: 22,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.BUSH7]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 1, start: 24, end: 25 },
            { row: 2, start: 24, end: 25 },
            { row: 3, start: 24, end: 25 },
          ],
        },
        key: "bush7_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 18,
          height: 5,
          offsetX: 6,
          offsetY: 16,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.TREE12]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.BIRDS] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 28, start: 13, end: 16 },
            { row: 29, start: 13, end: 16 },
            { row: 30, start: 13, end: 16 },
            { row: 31, start: 13, end: 16 },
            { row: 32, start: 13, end: 16 },
          ],
        },
        key: "tree12_texture",
      },
      { name: ComponentName.WINDSWAY },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      {
        name: ComponentName.FELLABLE,
        config: { drop: { name: EntityName.WOOD, quantity: 1 } },
      },
      {
        name: ComponentName.BODY,
        config: { width: 16, height: 30, offsetX: 24, offsetY: 36, static: true },
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.TREE13]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.BIRDS] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 28, start: 6, end: 8 },
            { row: 29, start: 6, end: 8 },
            { row: 30, start: 6, end: 8 },
          ],
        },
        key: "tree13_texture",
      },
      { name: ComponentName.WINDSWAY },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      {
        name: ComponentName.FELLABLE,
        config: { drop: { name: EntityName.WOOD, quantity: 1 } },
      },
      {
        name: ComponentName.BODY,
        config: { width: 14, height: 18, offsetX: 17, offsetY: 22, static: true },
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.TREE14]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.BIRDS] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 28, start: 17, end: 19 },
            { row: 29, start: 17, end: 19 },
            { row: 30, start: 17, end: 19 },
            { row: 31, start: 17, end: 19 },
          ],
        },
        key: "tree14_texture",
      },
      { name: ComponentName.WINDSWAY },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      {
        name: ComponentName.FELLABLE,
        config: { drop: { name: EntityName.WOOD, quantity: 1 } },
      },
      {
        name: ComponentName.BODY,
        config: { width: 14, height: 22, offsetX: 17, offsetY: 30, static: true },
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.DEAD_TREE1]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 66, start: 1, end: 8 },
            { row: 67, start: 1, end: 8 },
            { row: 68, start: 1, end: 8 },
            { row: 69, start: 1, end: 8 },
            { row: 70, start: 1, end: 8 },
            { row: 71, start: 1, end: 8 },
            { row: 72, start: 1, end: 8 },
          ],
        },
        key: "dead_tree1_texture",
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      {
        name: ComponentName.FELLABLE,
        config: { drop: { name: EntityName.WOOD, quantity: 1 } },
      },
      {
        name: ComponentName.BODY,
        config: { width: 40, height: 22, offsetX: 41, offsetY: 54, static: true },
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.DEAD_TREE2]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 66, start: 9, end: 13 },
            { row: 67, start: 9, end: 13 },
            { row: 68, start: 9, end: 13 },
            { row: 69, start: 9, end: 13 },
            { row: 70, start: 9, end: 13 },
          ],
        },
        key: "dead_tree2_texture",
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      {
        name: ComponentName.FELLABLE,
        config: { drop: { name: EntityName.WOOD, quantity: 1 } },
      },
      {
        name: ComponentName.BODY,
        config: { width: 28, height: 18, offsetX: 28, offsetY: 38, static: true },
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.STUMP3]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 21, start: 6, end: 8 },
            { row: 22, start: 6, end: 8 },
          ],
        },
        key: "stump3_texture",
      },
      {
        name: ComponentName.BODY,
        config: { width: 34, height: 10, offsetX: 7, offsetY: 10, static: true },
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.STUMP4]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 21, start: 9, end: 10 },
            { row: 22, start: 9, end: 10 },
          ],
        },
        key: "stump4_texture",
      },
      {
        name: ComponentName.BODY,
        config: { width: 26, height: 8, offsetX: 3, offsetY: 12, static: true },
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.STUMP5]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 21, start: 11, end: 12 },
            { row: 22, start: 11, end: 12 },
          ],
        },
        key: "stump5_texture",
      },
      {
        name: ComponentName.BODY,
        config: { width: 19, height: 6, offsetX: 7, offsetY: 14, static: true },
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.TREE15]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.BIRDS] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 28, start: 20, end: 23 },
            { row: 29, start: 20, end: 23 },
            { row: 30, start: 20, end: 23 },
            { row: 31, start: 20, end: 23 },
            { row: 32, start: 20, end: 23 },
          ],
        },
        key: "tree15_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 25,
          offsetX: 24,
          offsetY: 47,
          static: true,
        },
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      {
        name: ComponentName.FELLABLE,
        config: {
          drop: { name: EntityName.WOOD, quantity: 1 },
          bonus: { name: EntityName.HAZELNUT, quantity: 1, chance: 0.25 },
        },
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.TREE16]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.BIRDS] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 28, start: 24, end: 27 },
            { row: 29, start: 24, end: 27 },
            { row: 30, start: 24, end: 27 },
            { row: 31, start: 24, end: 27 },
          ],
        },
        key: "tree16_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 24,
          offsetX: 24,
          offsetY: 32,
          static: true,
        },
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      {
        name: ComponentName.FELLABLE,
        config: {
          drop: { name: EntityName.WOOD, quantity: 1 },
          bonus: { name: EntityName.HAZELNUT, quantity: 1, chance: 0.25 },
        },
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.TREE17]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.BIRDS] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 43, start: 12, end: 17 },
            { row: 44, start: 12, end: 17 },
            { row: 45, start: 12, end: 17 },
            { row: 46, start: 12, end: 17 },
            { row: 47, start: 12, end: 17 },
          ],
        },
        key: "tree17_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 25,
          offsetX: 36,
          offsetY: 47,
          static: true,
        },
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      {
        name: ComponentName.FELLABLE,
        config: {
          drop: { name: EntityName.WOOD, quantity: 1 },
          bonus: { name: EntityName.HAZELNUT, quantity: 1, chance: 0.25 },
        },
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.TREE18]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.BIRDS] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 43, start: 18, end: 21 },
            { row: 44, start: 18, end: 21 },
            { row: 45, start: 18, end: 21 },
            { row: 46, start: 18, end: 21 },
            { row: 47, start: 18, end: 21 },
          ],
        },
        key: "tree18_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 25,
          offsetX: 24,
          offsetY: 47,
          static: true,
        },
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.HOVERABLE },
      {
        name: ComponentName.FELLABLE,
        config: {
          drop: { name: EntityName.WOOD, quantity: 1 },
          bonus: { name: EntityName.HAZELNUT, quantity: 1, chance: 0.25 },
        },
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.CAVE_FERN1]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 83, start: 1, end: 1 },
          ],
        },
        key: "cave_fern1_texture",
      },
      {
        name: ComponentName.BODY,
        config: {
          width: 5,
          height: 4,
          offsetX: 6,
          offsetY: 1,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.CAVE_FERN2]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 83, start: 2, end: 3 },
            { row: 84, start: 2, end: 3 },
          ],
        },
        key: "cave_fern2_texture",
      },
      {
        name: ComponentName.BODY,
        config: {
          width: 15,
          height: 4,
          offsetX: 8,
          offsetY: 9,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.CAVE_FERN3]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 83, start: 4, end: 5 },
            { row: 84, start: 4, end: 5 },
          ],
        },
        key: "cave_fern3_texture",
      },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 5,
          offsetX: 7,
          offsetY: 8,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.CAVE_FERN4]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 83, start: 6, end: 9 },
            { row: 84, start: 6, end: 9 },
          ],
        },
        key: "cave_fern4_texture",
      },
      {
        name: ComponentName.BODY,
        config: {
          width: 50,
          height: 12,
          offsetX: 7,
          offsetY: 4,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.CAVE_FERN5]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 83, start: 10, end: 12 },
            { row: 84, start: 10, end: 12 },
            { row: 85, start: 10, end: 12 },
          ],
        },
        key: "cave_fern5_texture",
      },
      {
        name: ComponentName.BODY,
        config: {
          width: 28,
          height: 8,
          offsetX: 10,
          offsetY: 15,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.CAVE_FERN6]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 83, start: 13, end: 15 },
            { row: 84, start: 13, end: 15 },
            { row: 85, start: 13, end: 15 },
          ],
        },
        key: "cave_fern6_texture",
      },
      {
        name: ComponentName.BODY,
        config: {
          width: 36,
          height: 11,
          offsetX: 6,
          offsetY: 19,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.CAVE_FERN7]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 83, start: 16, end: 19 },
            { row: 84, start: 16, end: 19 },
            { row: 85, start: 16, end: 19 },
          ],
        },
        key: "cave_fern7_texture",
      },
      {
        name: ComponentName.BODY,
        config: {
          width: 43,
          height: 12,
          offsetX: 10,
          offsetY: 20,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.BUSH8]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 1, start: 26, end: 28 },
            { row: 2, start: 26, end: 28 },
            { row: 3, start: 26, end: 28 },
          ],
        },
        key: "bush8_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 24,
          height: 12,
          offsetX: 12,
          offsetY: 24,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.BUSH9]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 1, start: 29, end: 30 },
            { row: 2, start: 29, end: 30 },
          ],
        },
        key: "bush9_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 12,
          offsetX: 8,
          offsetY: 16,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.BUSH10]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 86, start: 1, end: 3 },
            { row: 87, start: 1, end: 3 },
            { row: 88, start: 1, end: 3 },
          ],
        },
        key: "bush10_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 27,
          height: 14,
          offsetX: 10,
          offsetY: 24,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.BUSH11]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 1, start: 31, end: 32 },
            { row: 2, start: 31, end: 32 },
          ],
        },
        key: "bush11_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 15,
          height: 8,
          offsetX: 8,
          offsetY: 16,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.REED4]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.FLIES, CritterName.FROG, CritterName.FIREFLIES] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 15, start: 21, end: 21 },
          ],
        },
        key: "reed4_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 16,
          offsetX: 0,
          offsetY: 0,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.REED5]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.FLIES, CritterName.FROG, CritterName.FIREFLIES] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 15, start: 22, end: 22 },
          ],
        },
        key: "reed5_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 16,
          offsetX: 0,
          offsetY: 0,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.REED6]: {
    facing: Direction.DOWN,
    moving: [],
    offset: { y: -8 },
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.FLIES, CritterName.FROG, CritterName.FIREFLIES] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 15, start: 23, end: 23 },
            { row: 16, start: 23, end: 23 },
          ],
        },
        key: "reed6_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 24,
          offsetX: 0,
          offsetY: 8,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.REED10]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.FLIES, CritterName.FROG, CritterName.FIREFLIES] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 15, start: 27, end: 27 },
          ],
        },
        key: "reed10_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 16,
          offsetX: 0,
          offsetY: 0,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.REED11]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.FLIES, CritterName.FROG, CritterName.FIREFLIES] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 15, start: 28, end: 28 },
          ],
        },
        key: "reed11_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 16,
          offsetX: 0,
          offsetY: 0,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.REED12]: {
    facing: Direction.DOWN,
    moving: [],
    offset: { y: -8 },
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.FLIES, CritterName.FROG, CritterName.FIREFLIES] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 15, start: 29, end: 29 },
            { row: 16, start: 29, end: 29 },
          ],
        },
        key: "reed12_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 24,
          offsetX: 0,
          offsetY: 8,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.REED16]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.FLIES, CritterName.FROG, CritterName.FIREFLIES] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 16, start: 1, end: 1 },
          ],
        },
        key: "reed16_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 16,
          offsetX: 0,
          offsetY: 0,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.REED17]: {
    facing: Direction.DOWN,
    moving: [],
    offset: { y: -8 },
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.FLIES, CritterName.FROG, CritterName.FIREFLIES] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 89, start: 1, end: 1 },
            { row: 90, start: 1, end: 1 },
          ],
        },
        key: "reed17_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 24,
          offsetX: 0,
          offsetY: 8,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
  [EntityName.REED18]: {
    facing: Direction.DOWN,
    moving: [],
    offset: { y: -8 },
    components: [
      {
        name: ComponentName.CRITTERS,
        config: { hosts: [CritterName.FLIES, CritterName.FROG, CritterName.FIREFLIES] },
      },
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "nature",
          tileSize: 16,
          tiles: [
            { row: 89, start: 2, end: 2 },
            { row: 90, start: 2, end: 2 },
          ],
        },
        key: "reed18_texture",
      },
      { name: ComponentName.WINDSWAY },
      {
        name: ComponentName.BODY,
        config: {
          width: 16,
          height: 24,
          offsetX: 0,
          offsetY: 8,
          collides: false,
          static: true,
        },
      },
      {
        name: ComponentName.BOUNCE,
      },
    ],
    states: [],
    behaviors: [],
  },
};
