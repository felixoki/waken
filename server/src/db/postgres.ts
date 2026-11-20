import { Pool } from "pg";
import { DATABASE_URL, WORLD_ID } from "../server.js";

export const pg = new Pool({
  connectionString: DATABASE_URL,
  max: WORLD_ID ? 3 : 5,
});
