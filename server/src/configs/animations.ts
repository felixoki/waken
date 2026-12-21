import { AnimationConfig, Direction, EntityName, StateName } from "../types";

export const animations: Partial<
  Record<EntityName, Partial<Record<StateName, AnimationConfig>>>
> = {
  [EntityName.PLAYER]: {
    [StateName.IDLE]: { frameCount: 8, frameRate: 8, repeat: -1 },
    [StateName.WALKING]: { frameCount: 8, frameRate: 8, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 8, frameRate: 8, repeat: -1 },
    [StateName.JUMPING]: { frameCount: 8, frameRate: 10, repeat: 0 },
    [StateName.CASTING]: { frameCount: 8, frameRate: 20, repeat: 0 },
    [StateName.ROLLING]: { frameCount: 8, frameRate: 13.33, repeat: 0 },
    [StateName.FISHING]: { frameCount: 11, frameRate: 10, repeat: -1 },
    [StateName.FELLING]: { frameCount: 6, frameRate: 10, repeat: 0 },
    [StateName.MINING]: { frameCount: 6, frameRate: 10, repeat: 0 },
    [StateName.RAKING]: { frameCount: 6, frameRate: 10, repeat: 0 },
    [StateName.WATERING]: { frameCount: 20, frameRate: 14, repeat: 0 },
  },
  [EntityName.VILLAIN]: {
    [StateName.IDLE]: { frameCount: 8, frameRate: 8, repeat: -1 },
    [StateName.WALKING]: { frameCount: 8, frameRate: 8, repeat: -1 },
  },
  [EntityName.DRAGON]: {
    [StateName.IDLE]: { frameCount: 8, frameRate: 8, repeat: -1 },
    [StateName.WALKING]: { frameCount: 9, frameRate: 9, repeat: -1 },
    [StateName.FLYING]: { frameCount: 9, frameRate: 9, repeat: -1 },
  },
  [EntityName.FROG_CREATURE]: {
    [StateName.IDLE]: { frameCount: 5, frameRate: 5, repeat: -1 },
    [StateName.WALKING]: { frameCount: 10, frameRate: 10, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 10, frameRate: 14, repeat: -1 },
  },
  [EntityName.CARA]: {
    [StateName.IDLE]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.HERBALIST]: {
    [StateName.IDLE]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.GLASSBLOWER]: {
    [StateName.IDLE]: { frameCount: 12, frameRate: 12, repeat: -1 },
  },
  [EntityName.GREENGROCER]: {
    [StateName.IDLE]: { frameCount: 9, frameRate: 9, repeat: -1 },
  },
  [EntityName.FISHWIFE]: {
    [StateName.IDLE]: { frameCount: 12, frameRate: 12, repeat: -1 },
  },
  [EntityName.BLACKSMITH]: {
    [StateName.IDLE]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.TANNER]: {
    [StateName.IDLE]: { frameCount: 12, frameRate: 10, repeat: -1 },
    [StateName.WORKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.BOOKKEEPER]: {
    [StateName.IDLE]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.HELPER1]: {
    [StateName.IDLE]: { frameCount: 24, frameRate: 12, repeat: -1 },
  },
  [EntityName.HELPER2]: {
    [StateName.IDLE]: { frameCount: 24, frameRate: 12, repeat: -1 },
  },
  [EntityName.STUDENT]: {
    [StateName.IDLE]: { frameCount: 12, frameRate: 12, repeat: -1 },
  },
  [EntityName.ORC1]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 8, frameRate: 8, repeat: -1 },
    [StateName.SLASHING]: { frameCount: 8, frameRate: 8, repeat: 0, impact: 2 },
  },
  [EntityName.ORC2]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 8, frameRate: 8, repeat: -1 },
    [StateName.SLASHING]: { frameCount: 8, frameRate: 8, repeat: 0, impact: 2 },
  },
  [EntityName.ORC3]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 8, frameRate: 8, repeat: -1 },
    [StateName.SLASHING]: { frameCount: 8, frameRate: 7, repeat: 0, impact: 2 },
  },
  [EntityName.BEAR]: {
    [StateName.IDLE]: { frameCount: 16, frameRate: 8, repeat: -1 },
    [StateName.WALKING]: { frameCount: 12, frameRate: 8, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 5, frameRate: 8, repeat: -1 },
    [StateName.WARNING]: { frameCount: 14, frameRate: 10.5, repeat: 0 },
    [StateName.SLASHING]: { frameCount: 6, frameRate: 8, repeat: 0, impact: 3 },
  },
  [EntityName.BELLAN]: {
    [StateName.IDLE]: { frameCount: 16, frameRate: 8, repeat: -1 },
    [StateName.WALKING]: { frameCount: 12, frameRate: 8, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 5, frameRate: 8, repeat: -1 },
    [StateName.WARNING]: { frameCount: 14, frameRate: 10.5, repeat: 0 },
    [StateName.SLASHING]: { frameCount: 6, frameRate: 8, repeat: 0, impact: 3 },
  },
  [EntityName.WOLF1]: {
    [StateName.IDLE]: { frameCount: 10, frameRate: 8, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 8, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 5, frameRate: 8, repeat: -1 },
    [StateName.WARNING]: { frameCount: 15, frameRate: 11, repeat: 0 },
    [StateName.SLASHING]: { frameCount: 4, frameRate: 5, repeat: 0, impact: 1 },
  },
  [EntityName.WOLF2]: {
    [StateName.IDLE]: { frameCount: 10, frameRate: 8, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 8, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 5, frameRate: 8, repeat: -1 },
    [StateName.WARNING]: { frameCount: 15, frameRate: 11, repeat: 0 },
    [StateName.SLASHING]: { frameCount: 4, frameRate: 5, repeat: 0, impact: 1 },
  },
  [EntityName.WOLF3]: {
    [StateName.IDLE]: { frameCount: 10, frameRate: 8, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 8, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 5, frameRate: 8, repeat: -1 },
    [StateName.WARNING]: { frameCount: 15, frameRate: 11, repeat: 0 },
    [StateName.SLASHING]: { frameCount: 4, frameRate: 5, repeat: 0, impact: 1 },
  },
  [EntityName.GOBLIN1]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 8, frameRate: 8, repeat: -1 },
    [StateName.SLASHING]: { frameCount: 6, frameRate: 6, repeat: 0, impact: 3 },
  },
  [EntityName.GOBLIN2]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 8, frameRate: 8, repeat: -1 },
    [StateName.SLASHING]: { frameCount: 5, frameRate: 5, repeat: 0, impact: 2 },
  },
  [EntityName.HERON]: {
    [StateName.IDLE]: { frameCount: 10, frameRate: 8, repeat: -1 },
    [StateName.WALKING]: { frameCount: 14, frameRate: 12, repeat: -1 },
    [StateName.SLASHING]: {
      frameCount: 7,
      frameRate: 7,
      repeat: 0,
      impact: {
        [Direction.DOWN]: 4,
        [Direction.UP]: 3,
        [Direction.LEFT]: 2,
        [Direction.RIGHT]: 2,
      },
    },
  },
  [EntityName.SHADOW_WANDERER]: {
    [StateName.IDLE]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.WALKING]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.DASHING]: { frameCount: 5, frameRate: 20, repeat: 0, from: 2 },
    [StateName.CASTING]: { frameCount: 6, frameRate: 6, repeat: 0 },
  },
  [EntityName.GRANDMOTHER]: {
    [StateName.IDLE]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.WALKING]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.DASHING]: { frameCount: 5, frameRate: 20, repeat: 0, from: 2 },
    [StateName.CASTING]: { frameCount: 6, frameRate: 6, repeat: 0 },
  },
  [EntityName.BLOODGEIST1]: {
    [StateName.IDLE]: { frameCount: 12, frameRate: 8, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.CASTING]: { frameCount: 12, frameRate: 14, repeat: 0 },
  },
  [EntityName.APPRENTICE]: {
    [StateName.IDLE]: { frameCount: 12, frameRate: 8, repeat: -1 },
    [StateName.WALKING]: { frameCount: 12, frameRate: 8, repeat: -1 },
    [StateName.CASTING]: { frameCount: 12, frameRate: 14, repeat: 0 },
  },
  [EntityName.VISITOR1]: {
    [StateName.IDLE]: { frameCount: 12, frameRate: 8, repeat: -1 },
  },
  [EntityName.VISITOR2]: {
    [StateName.IDLE]: { frameCount: 12, frameRate: 8, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.BLADE]: {
    [StateName.IDLE]: { frameCount: 12, frameRate: 8, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 8, frameRate: 10, repeat: -1 },
    [StateName.SLASHING]: {
      frameCount: 8,
      frameRate: 12,
      repeat: 0,
      impact: 3,
    },
  },
  [EntityName.MAGE]: {
    [StateName.IDLE]: { frameCount: 12, frameRate: 8, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 8, frameRate: 10, repeat: -1 },
    [StateName.CASTING]: { frameCount: 7, frameRate: 12, repeat: 0 },
  },
  [EntityName.HEXGEIST]: {
    [StateName.IDLE]: { frameCount: 12, frameRate: 8, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.CASTING]: { frameCount: 14, frameRate: 14, repeat: 0 },
  },
  [EntityName.TROLL]: {
    [StateName.IDLE]: { frameCount: 7, frameRate: 7, repeat: -1 },
    [StateName.WALKING]: { frameCount: 8, frameRate: 8, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.SLASHING]: { frameCount: 6, frameRate: 6, repeat: 0, impact: 3 },
    [StateName.THROWING]: { frameCount: 10, frameRate: 10, repeat: 0 },
  },
  [EntityName.ANCIENT_TROLL]: {
    [StateName.IDLE]: { frameCount: 7, frameRate: 7, repeat: -1 },
    [StateName.WALKING]: { frameCount: 8, frameRate: 8, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.SLASHING]: { frameCount: 6, frameRate: 6, repeat: 0, impact: 3 },
    [StateName.THROWING]: { frameCount: 10, frameRate: 10, repeat: 0 },
  },
  [EntityName.GOLEM]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.WALKING]: { frameCount: 8, frameRate: 8, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 8, frameRate: 10, repeat: -1 },
    [StateName.SLASHING]: {
      frameCount: 9,
      frameRate: 10,
      repeat: 0,
      impact: 5,
    },
  },
  [EntityName.DRAKE]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.DUCK]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.DOG]: {
    [StateName.IDLE]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.GOOSE]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.GOSLING]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.PIG]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.PIGLET]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.COW]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.CALF]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.BULL]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.GOAT]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.GOATLING]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.SHEEP]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.LAMB]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.CHICKEN]: {
    [StateName.IDLE]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.ROOSTER]: {
    [StateName.IDLE]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.CHICK]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.EGG]: {
    [StateName.IDLE]: { frameCount: 1, frameRate: 1, repeat: -1 },
  },
  [EntityName.FOX]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.OTTER]: {
    [StateName.IDLE]: { frameCount: 5, frameRate: 5, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 5, frameRate: 8, repeat: -1 },
  },
  [EntityName.HARE]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.WALKING]: { frameCount: 5, frameRate: 5, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.GROUSE]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.FLYING]: { frameCount: 6, frameRate: 8, repeat: -1 },
  },
  [EntityName.DEER]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.STAG]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.BOAR]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 5, frameRate: 5, repeat: -1 },
    [StateName.SLASHING]: { frameCount: 5, frameRate: 5, repeat: 0, impact: 3 },
  },
  [EntityName.IBEX]: {
    [StateName.IDLE]: { frameCount: 5, frameRate: 5, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 5, frameRate: 8, repeat: -1 },
    [StateName.SLASHING]: {
      frameCount: 9,
      frameRate: 12,
      repeat: 0,
      impact: 5,
    },
    [StateName.JUMPING]: {
      frameCount: 13,
      frameRate: 16.25,
      repeat: 0,
      airborne: [3, 10],
    },
  },
  [EntityName.RAT]: {
    [StateName.IDLE]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.SLASHING]: { frameCount: 8, frameRate: 8, repeat: 0, impact: 5 },
  },
  [EntityName.CITIZEN1]: {
    [StateName.IDLE]: { frameCount: 12, frameRate: 12, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.CITIZEN2]: {
    [StateName.IDLE]: { frameCount: 12, frameRate: 12, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.CITIZEN3]: {
    [StateName.IDLE]: { frameCount: 10, frameRate: 10, repeat: -1 },
  },
  [EntityName.CITIZEN4]: {
    [StateName.IDLE]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.CITIZEN5]: {
    [StateName.IDLE]: { frameCount: 12, frameRate: 12, repeat: -1 },
  },
  [EntityName.CITIZEN6]: {
    [StateName.IDLE]: { frameCount: 12, frameRate: 12, repeat: -1 },
  },
  [EntityName.CITIZEN7]: {
    [StateName.IDLE]: { frameCount: 12, frameRate: 12, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.CITIZEN8]: {
    [StateName.IDLE]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.CITIZEN9]: {
    [StateName.IDLE]: { frameCount: 12, frameRate: 12, repeat: -1 },
  },
  [EntityName.CITIZEN10]: {
    [StateName.IDLE]: { frameCount: 8, frameRate: 8, repeat: -1 },
  },
  [EntityName.CITIZEN11]: {
    [StateName.IDLE]: { frameCount: 7, frameRate: 7, repeat: -1 },
  },
  [EntityName.CITIZEN12]: {
    [StateName.IDLE]: { frameCount: 12, frameRate: 12, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.CITIZEN13]: {
    [StateName.IDLE]: { frameCount: 12, frameRate: 12, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.CITIZEN14]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
  },
  [EntityName.CITIZEN15]: {
    [StateName.IDLE]: { frameCount: 8, frameRate: 8, repeat: -1 },
  },
  [EntityName.CITIZEN16]: {
    [StateName.IDLE]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.HOST]: {
    [StateName.IDLE]: { frameCount: 6, frameRate: 6, repeat: -1 },
  },
  [EntityName.BAKER]: {
    [StateName.IDLE]: { frameCount: 12, frameRate: 12, repeat: -1 },
  },
  [EntityName.COOK]: {
    [StateName.IDLE]: { frameCount: 1, frameRate: 1, repeat: -1 },
  },
  [EntityName.WEAVER]: {
    [StateName.IDLE]: { frameCount: 8, frameRate: 8, repeat: -1 },
  },
  [EntityName.BEVERAGE_SALER]: {
    [StateName.IDLE]: { frameCount: 12, frameRate: 12, repeat: -1 },
  },
  [EntityName.ZOMBIE1]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 8, frameRate: 8, repeat: -1 },
    [StateName.SLASHING]: {
      frameCount: 10,
      frameRate: 12,
      repeat: 0,
      impact: 5,
    },
  },
  [EntityName.ZOMBIE2]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 8, frameRate: 8, repeat: -1 },
    [StateName.SLASHING]: {
      frameCount: 10,
      frameRate: 12,
      repeat: 0,
      impact: 5,
    },
  },
  [EntityName.ZOMBIE3]: {
    [StateName.IDLE]: { frameCount: 4, frameRate: 4, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 8, frameRate: 8, repeat: -1 },
    [StateName.SLASHING]: {
      frameCount: 10,
      frameRate: 12,
      repeat: 0,
      impact: 5,
    },
  },
  [EntityName.HOG_WITCH]: {
    [StateName.IDLE]: { frameCount: 12, frameRate: 8, repeat: -1 },
    [StateName.WALKING]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 8, frameRate: 8, repeat: -1 },
    [StateName.CASTING]: { frameCount: 7, frameRate: 8, repeat: 0 },
  },
  [EntityName.BOG_TROLL]: {
    [StateName.IDLE]: { frameCount: 7, frameRate: 7, repeat: -1 },
    [StateName.WALKING]: { frameCount: 8, frameRate: 8, repeat: -1 },
    [StateName.RUNNING]: { frameCount: 6, frameRate: 6, repeat: -1 },
    [StateName.SLASHING]: { frameCount: 6, frameRate: 6, repeat: 0, impact: 3 },
    [StateName.THROWING]: { frameCount: 10, frameRate: 10, repeat: 0 },
  },
};
