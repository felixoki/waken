import {
  ComponentName,
  Direction,
  EntityDefinition,
  EntityName,
} from "../../types";

export const food: Partial<Record<EntityName, EntityDefinition>> = {
  [EntityName.GAME_MEAT]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "items",
          tileSize: 16,
          tiles: [
            { row: 19, start: 5, end: 6 },
            { row: 20, start: 5, end: 6 },
          ],
        },
        key: "game_meat_texture",
      },
      { name: ComponentName.POINTABLE },
      {
        name: ComponentName.PICKABLE,
      },
      {
        name: ComponentName.HOVERABLE,
      },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Game",
      description: "A cut of wild meat from deer or boar.",
      stackable: true,
      icon: { spritesheet: "items", row: 20, col: 4 },
      weight: 1.5,
    },
  },
  [EntityName.CHEESE]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "items",
          tileSize: 16,
          tiles: [
            { row: 19, start: 14, end: 15 },
            { row: 20, start: 14, end: 15 },
          ],
        },
        key: "cheese_texture",
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Cheese",
      description: "A wedge of hard cheese, pressed from milk and left to age.",
      stackable: true,
      icon: { spritesheet: "items", row: 20, col: 13 },
      weight: 0.5,
    },
  },
  [EntityName.HONEY]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "items",
          tileSize: 16,
          tiles: [
            { row: 19, start: 11, end: 12 },
            { row: 20, start: 11, end: 12 },
          ],
        },
        key: "honey_texture",
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Honey",
      description: "Wild honey taken from a hive while the bees slept in smoke.",
      stackable: true,
      icon: { spritesheet: "items", row: 20, col: 10 },
      weight: 0.4,
    },
  },
  [EntityName.RASPBERRY_JAM]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "items",
          tileSize: 16,
          tiles: [
            { row: 17, start: 23, end: 24 },
            { row: 18, start: 23, end: 24 },
          ],
        },
        key: "raspberry_jam_texture",
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Raspberry jam",
      description: "A jar of raspberries boiled down into a sweet preserve.",
      stackable: true,
      icon: { spritesheet: "items", row: 18, col: 22 },
      weight: 0.4,
    },
  },
  [EntityName.STRAWBERRY_JAM]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "items",
          tileSize: 16,
          tiles: [
            { row: 19, start: 2, end: 3 },
            { row: 20, start: 2, end: 3 },
          ],
        },
        key: "strawberry_jam_texture",
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Strawberry jam",
      description: "A jar of strawberries boiled down into a sweet preserve.",
      stackable: true,
      icon: { spritesheet: "items", row: 20, col: 1 },
      weight: 0.4,
    },
  },
  [EntityName.POULTRY]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "items",
          tileSize: 16,
          tiles: [
            { row: 17, start: 14, end: 15 },
            { row: 18, start: 14, end: 15 },
          ],
        },
        key: "poultry_texture",
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Poultry",
      description: "Meat from a chicken or goose.",
      stackable: true,
      icon: { spritesheet: "items", row: 18, col: 13 },
      weight: 1,
    },
  },
  [EntityName.FISH_MEAT]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "items",
          tileSize: 16,
          tiles: [
            { row: 17, start: 8, end: 9 },
            { row: 18, start: 8, end: 9 },
          ],
        },
        key: "fish_meat_texture",
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Fish",
      description: "A cleaned cut of freshwater fish.",
      stackable: true,
      icon: { spritesheet: "items", row: 18, col: 7 },
      weight: 0.5,
    },
  },
  [EntityName.BEEF]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "items",
          tileSize: 16,
          tiles: [
            { row: 17, start: 2, end: 3 },
            { row: 18, start: 2, end: 3 },
          ],
        },
        key: "beef_texture",
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Beef",
      description: "A heavy cut of meat taken from cattle.",
      stackable: true,
      icon: { spritesheet: "items", row: 18, col: 1 },
      weight: 1.5,
    },
  },
  [EntityName.PORK]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "items",
          tileSize: 16,
          tiles: [
            { row: 17, start: 17, end: 18 },
            { row: 18, start: 17, end: 18 },
          ],
        },
        key: "pork_texture",
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Pork",
      description: "A round cut from the leg of a pig.",
      stackable: true,
      icon: { spritesheet: "items", row: 18, col: 16 },
      weight: 1.5,
    },
  },
  [EntityName.MILK]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "items",
          tileSize: 16,
          tiles: [
            { row: 17, start: 20, end: 21 },
            { row: 18, start: 20, end: 21 },
          ],
        },
        key: "milk_texture",
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Milk",
      description: "A pail of fresh, creamy milk.",
      stackable: true,
      icon: { spritesheet: "items", row: 18, col: 19 },
      weight: 1,
    },
  },
  [EntityName.BREAD]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "items",
          tileSize: 16,
          tiles: [
            { row: 17, start: 11, end: 12 },
            { row: 18, start: 11, end: 12 },
          ],
        },
        key: "bread_texture",
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Bread",
      description: "A freshly baked loaf of bread.",
      stackable: true,
      icon: { spritesheet: "items", row: 18, col: 10 },
      weight: 0.5,
    },
  },
  [EntityName.BEER]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "items",
          tileSize: 16,
          tiles: [
            { row: 17, start: 5, end: 6 },
            { row: 18, start: 5, end: 6 },
          ],
        },
        key: "beer_texture",
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      phrase: { one: "a bottle of beer", many: "{n} bottles of beer" },
      displayName: "Beer",
      description: "A frothy mug of home-brewed beer.",
      stackable: true,
      icon: { spritesheet: "items", row: 18, col: 4 },
      weight: 0.5,
    },
  },
  [EntityName.MEAD]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "items",
          tileSize: 16,
          tiles: [
            { row: 19, start: 20, end: 21 },
            { row: 20, start: 20, end: 21 },
          ],
        },
        key: "mead_texture",
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Mead",
      description: "Honey and water, left to ferment in a clay jug.",
      stackable: true,
      icon: { spritesheet: "items", row: 20, col: 19 },
      weight: 0.9,
    },
  },
  [EntityName.BRANDY]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "items",
          tileSize: 16,
          tiles: [
            { row: 19, start: 17, end: 18 },
            { row: 20, start: 17, end: 18 },
          ],
        },
        key: "brandy_texture",
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Brandy",
      description: "Wine distilled down to its strong amber heart.",
      stackable: true,
      icon: { spritesheet: "items", row: 20, col: 16 },
      weight: 0.6,
    },
  },
  [EntityName.WINE]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "items",
          tileSize: 16,
          tiles: [
            { row: 19, start: 8, end: 9 },
            { row: 20, start: 8, end: 9 },
          ],
        },
        key: "wine_texture",
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      phrase: { one: "a bottle of wine", many: "{n} bottles of wine" },
      displayName: "Wine",
      description: "A bottle of fine wine.",
      stackable: true,
      icon: { spritesheet: "items", row: 20, col: 7 },
      weight: 0.75,
    },
  },
  [EntityName.ROAST_GAME]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "items",
          tileSize: 16,
          tiles: [
            { row: 44, start: 23, end: 24 },
            { row: 45, start: 23, end: 24 },
          ],
        },
        key: "roast_game_texture",
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Roast game",
      description: "Roasted game with a sharp berry sauce.",
      stackable: true,
      icon: { spritesheet: "items", row: 45, col: 22 },
      weight: 1.0,
    },
  },
  [EntityName.MUSHROOM_ROAST]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "items",
          tileSize: 16,
          tiles: [
            { row: 44, start: 8, end: 9 },
            { row: 45, start: 8, end: 9 },
          ],
        },
        key: "mushroom_roast_texture",
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Mushroom roast",
      description: "Bearded tooth fungus roasted with hazelnuts.",
      stackable: true,
      icon: { spritesheet: "items", row: 45, col: 7 },
      weight: 1.0,
    },
  },
  [EntityName.FRIED_FISH]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "items",
          tileSize: 16,
          tiles: [
            { row: 44, start: 5, end: 6 },
            { row: 45, start: 5, end: 6 },
          ],
        },
        key: "fried_fish_texture",
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Fried fish",
      description: "Fish fillets dredged in flour and fried.",
      stackable: true,
      icon: { spritesheet: "items", row: 45, col: 4 },
      weight: 1.0,
    },
  },
  [EntityName.POTTAGE]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "items",
          tileSize: 16,
          tiles: [
            { row: 44, start: 17, end: 18 },
            { row: 45, start: 17, end: 18 },
          ],
        },
        key: "pottage_texture",
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Pottage",
      description: "A thick stew of beans, cabbage and carrots.",
      stackable: true,
      icon: { spritesheet: "items", row: 45, col: 16 },
      weight: 1.0,
    },
  },
  [EntityName.BEEF_STEW]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "items",
          tileSize: 16,
          tiles: [
            { row: 19, start: 23, end: 24 },
            { row: 20, start: 23, end: 24 },
          ],
        },
        key: "beef_stew_texture",
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Beef stew",
      description: "Beef and carrots braised until tender.",
      stackable: true,
      icon: { spritesheet: "items", row: 20, col: 22 },
      weight: 1.5,
    },
  },
  [EntityName.ROAST_CHICKEN]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "items",
          tileSize: 16,
          tiles: [
            { row: 44, start: 20, end: 21 },
            { row: 45, start: 20, end: 21 },
          ],
        },
        key: "roast_chicken_texture",
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Roast chicken",
      description: "A whole chicken roasted on bread and carrots.",
      stackable: true,
      icon: { spritesheet: "items", row: 45, col: 19 },
      weight: 1.5,
    },
  },
  [EntityName.PORK_SAUERKRAUT]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "items",
          tileSize: 16,
          tiles: [
            { row: 44, start: 14, end: 15 },
            { row: 45, start: 14, end: 15 },
          ],
        },
        key: "pork_sauerkraut_texture",
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Pork and sauerkraut",
      description: "Pork cooked on a bed of fermented cabbage.",
      stackable: true,
      icon: { spritesheet: "items", row: 45, col: 13 },
      weight: 1.0,
    },
  },
  [EntityName.PANCAKES]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "items",
          tileSize: 16,
          tiles: [
            { row: 44, start: 11, end: 12 },
            { row: 45, start: 11, end: 12 },
          ],
        },
        key: "pancakes_texture",
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Pancakes",
      description: "A stack of pancakes with jam.",
      stackable: true,
      icon: { spritesheet: "items", row: 45, col: 10 },
      weight: 0.5,
    },
  },
  [EntityName.CHEESE_TART]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.TEXTURE,
        config: {
          spritesheet: "items",
          tileSize: 16,
          tiles: [
            { row: 44, start: 2, end: 3 },
            { row: 45, start: 2, end: 3 },
          ],
        },
        key: "cheese_tart_texture",
      },
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Cheese tart",
      description: "A baked tart of eggs and cheese.",
      stackable: true,
      icon: { spritesheet: "items", row: 45, col: 1 },
      weight: 0.5,
    },
  },
  [EntityName.FISH_SOUP]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Fish soup",
      description: "A creamy soup of fish, potatoes and onions.",
      stackable: true,
      weight: 1.0,
    },
  },
  [EntityName.BERRY_PORRIDGE]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Berry and nut porridge",
      description: "Warm porridge topped with berries and hazelnuts.",
      stackable: true,
      weight: 1.0,
    },
  },
  [EntityName.VEGETABLE_HOTPOT]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Vegetable hotpot",
      description: "Potatoes, carrots, onions and tomatoes from one pot.",
      stackable: true,
      weight: 1.0,
    },
  },
  [EntityName.FISH_AND_CHIPS]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Fish and chips",
      description: "Fish fried in beer batter, with thick-cut potatoes.",
      stackable: true,
      weight: 1.0,
    },
  },
  [EntityName.BEER_BRAISED_BEEF]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Beef braised in beer",
      description: "Beef and onions cooked slowly in dark beer.",
      stackable: true,
      weight: 1.0,
    },
  },
  [EntityName.HONEY_HAM]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Honey glazed ham",
      description: "A roasted ham with a sticky honey crust.",
      stackable: true,
      weight: 1.0,
    },
  },
  [EntityName.SMOKED_SAUSAGE]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Smoked sausage",
      description: "Pork and onion sausages hung over wood smoke.",
      stackable: true,
      weight: 1.0,
    },
  },
  [EntityName.POTATO_GRATIN]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      { name: ComponentName.POINTABLE },
      { name: ComponentName.PICKABLE },
      { name: ComponentName.HOVERABLE },
    ],
    states: [],
    behaviors: [],
    metadata: {
      displayName: "Potato gratin",
      description: "Sliced potatoes baked in milk under melted cheese.",
      stackable: true,
      weight: 1.0,
    },
  },
};
