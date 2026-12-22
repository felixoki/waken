import { Outfit, SpotName, StateName } from "../types";

const bathing = (skin: string): Outfit => ({
  skin,
  animations: {
    [StateName.IDLE]: { frameCount: 12, frameRate: 6.67, repeat: -1 },
  },
});

export const outfits: Partial<Record<SpotName, Outfit>> = {
  [SpotName.BATHHOUSE_ENNOR]: bathing("citizen4-bathing"),
  [SpotName.BATHHOUSE_ELLIN]: bathing("citizen8-bathing"),
  [SpotName.BATHHOUSE_AURIN]: bathing("greengrocer-bathing"),
};
