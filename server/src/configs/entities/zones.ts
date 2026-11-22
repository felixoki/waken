import { ComponentName, Direction, EntityDefinition, EntityName } from "../../types";

export const zones: Partial<Record<EntityName, EntityDefinition>> = {
  [EntityName.ZONE]: {
    facing: Direction.DOWN,
    moving: [],
    components: [{ name: ComponentName.ZONE }],
    states: [],
  },
  [EntityName.LIGHT]: {
    facing: Direction.DOWN,
    moving: [],
    components: [
      {
        name: ComponentName.LIGHT,
        config: { radius: 90, intensity: 0.8, color: 0xffac58 },
      },
    ],
    states: [],
  },
};
