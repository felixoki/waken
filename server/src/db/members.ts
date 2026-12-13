import { pg } from "./postgres.js";

export const members = {
  has: async (worldId: string, playerId: string): Promise<boolean> => {
    const result = await pg.query(
      "SELECT 1 FROM world_members WHERE world_id = $1 AND player_id = $2",
      [worldId, playerId],
    );

    return (result.rowCount ?? 0) > 0;
  },
};
