import "dotenv/config";
import { ChildProcess, fork } from "child_process";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { LOBBY_PORT, DATABASE_URL, REDIS_URL } from "./server.js";
import { randomBytes, randomUUID } from "crypto";
import { pg } from "./db/postgres.js";
import { redis } from "./db/redis.js";
import { migrate } from "./db/migrate.js";
import { members } from "./db/members.js";
import { session } from "./session.js";
import { proxy } from "./proxy.js";
import {
  HEARTBEAT_INTERVAL,
  MAX_WORLDS,
  SESSION_EXPIRED,
  STEAM_DOWN,
  STEAM_REQUIRED,
  VERSION,
  WORLD_INACTIVITY_TIMEOUT,
  WORLD_NAME_MAX,
} from "./globals.js";
import { tryCatch } from "./utils/tryCatch.js";

type World = {
  child: ChildProcess;
  port: number;
  ready: Promise<void>;
  lastActiveAt: number;
};

process.env.SESSION_SECRET ||= randomBytes(32).toString("base64url");

const app = express();

app.use(express.json());

app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header(
    "Access-Control-Allow-Methods",
    "GET, POST, PATCH, DELETE, OPTIONS",
  );
  res.header(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, X-Waken-Version",
  );

  if (req.method === "OPTIONS") return res.sendStatus(200);

  next();
});

const running = new Map<string, World>();

const ports = { next: 3001, freed: [] as number[] };
const allocate = () =>
  ports.freed.length > 0 ? ports.freed.pop()! : ports.next++;
const release = (port: number) => ports.freed.push(port);

const getEntryPath = () => {
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);
  const ext = __filename.endsWith(".ts") ? "ts" : "js";
  return path.join(__dirname, `index.${ext}`);
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const named = (value: unknown) => {
  const name = String(value ?? "").trim();
  return name.length > 0 && name.length <= WORLD_NAME_MAX ? name : null;
};

const stop = (id: string) => {
  const world = running.get(id);
  if (!world) return Promise.resolve();

  return new Promise<void>((resolve) => {
    world.child.once("exit", () => resolve());
    world.child.kill("SIGTERM");
  });
};

const owner = async (worldId: string) => {
  const result = await pg.query<{ owner_id: string }>(
    "SELECT owner_id FROM worlds WHERE id = $1",
    [worldId],
  );
  return result.rows[0]?.owner_id ?? null;
};

const start = (id: string) => {
  const existing = running.get(id);

  if (existing) {
    existing.lastActiveAt = Date.now();
    return existing;
  }

  if (running.size >= MAX_WORLDS) {
    console.warn("World cap reached", { id, running: running.size });
    return null;
  }

  const port = allocate();
  const entry = getEntryPath();
  console.log("Starting world", {
    id,
    port,
    entry,
    execArgv: process.execArgv,
  });

  const child = fork(entry, [], {
    env: {
      ...process.env,
      PORT: String(port),
      WORLD_ID: id,
      DATABASE_URL,
      REDIS_URL,
    },
    stdio: "inherit",
  });

  let resolve = () => {};
  let reject = (_error: Error) => {};

  const ready = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });

  ready.catch(() => {});

  const info: World = { child, port, ready, lastActiveAt: Date.now() };
  running.set(id, info);

  child.on("message", (msg: unknown) => {
    const type =
      typeof msg === "object" && msg !== null && "type" in msg
        ? msg.type
        : undefined;
    if (type === "heartbeat") info.lastActiveAt = Date.now();
    if (type === "ready") resolve();
  });

  child.on("exit", (code, signal) => {
    if (code !== 0) console.error("World exited", { id, port, code, signal });
    running.delete(id);
    release(port);
    reject(new Error("World exited before it was ready"));
  });

  child.on("error", (error) => {
    console.error("World process spawn error", { id, port, error });
  });

  return info;
};

app.get("/health", (_req, res) => res.status(200).json({ ok: true }));

app.use(["/session", "/worlds"], (req, res, next) => {
  if (req.get("X-Waken-Version") !== VERSION)
    return res.status(426).json({ error: "version", server: VERSION });

  next();
});

app.post("/session", async (req, res) => {
  const { data: identity, error } = await tryCatch(session.login(req.body));

  if (error) {
    console.error("POST /session failed:", error);
    return res.status(502).json({ error: STEAM_DOWN });
  }

  if (!identity) return res.status(401).json({ error: STEAM_REQUIRED });

  res.json({ ...identity, token: session.issue(identity) });
});

app.use("/worlds", (req, res, next) => {
  const identity = session.verify(
    req.get("Authorization")?.replace(/^Bearer /, ""),
  );
  if (!identity) return res.status(401).json({ error: SESSION_EXPIRED });

  res.locals.player = identity.id;
  next();
});

const me = (res: express.Response): string => String(res.locals.player);

app.post("/worlds", async (req, res) => {
  const playerId = me(res);
  const name = named(req.body.name);

  if (!name)
    return res
      .status(400)
      .json({ error: `World names are 1 to ${WORLD_NAME_MAX} characters` });
  if (running.size >= MAX_WORLDS)
    return res.status(503).json({ error: "Server full" });

  const worldId = randomUUID();

  const { error } = await tryCatch(
    (async () => {
      await pg.query(
        "INSERT INTO worlds (id, name, owner_id) VALUES ($1, $2, $3)",
        [worldId, name, playerId],
      );
      await pg.query(
        "INSERT INTO world_members (world_id, player_id) VALUES ($1, $2)",
        [worldId, playerId],
      );
    })(),
  );

  if (error) {
    console.error("POST /worlds failed:", error);
    return res.status(500).json({ error: "Internal server error" });
  }

  const world = start(worldId);
  if (!world) return res.status(503).json({ error: "Server full" });

  const { error: startError } = await tryCatch(world.ready);
  if (startError) {
    console.error("World failed to start", { worldId, error: startError });
    return res.status(500).json({ error: "World failed to start" });
  }

  return res.json({ worldId });
});

app.get("/worlds", async (_req, res) => {
  const id = me(res);

  const { data: result, error } = await tryCatch(
    pg.query(
      `SELECT w.id, w.name, w.owner_id, w.created_at
       FROM worlds w
       JOIN world_members wm ON wm.world_id = w.id
       WHERE wm.player_id = $1
       ORDER BY w.created_at DESC`,
      [id],
    ),
  );

  if (error) {
    console.error("GET /worlds failed:", error);
    return res.status(500).json({ error: "Internal server error" });
  }

  res.json(result.rows);
});

app.post("/worlds/:id/start", async (req, res) => {
  const worldId = req.params.id;

  if (!UUID.test(worldId))
    return res.status(404).json({ error: "World not found" });

  const { data: member, error } = await tryCatch(members.has(worldId, me(res)));

  if (error) {
    console.error("POST /worlds/:id/start failed:", error);
    return res.status(500).json({ error: "Internal server error" });
  }

  if (!member) return res.status(404).json({ error: "World not found" });

  const world = start(worldId);
  if (!world) return res.status(503).json({ error: "Server full" });

  const { error: startError } = await tryCatch(world.ready);
  if (startError) {
    console.error("World failed to start", { worldId, error: startError });
    return res.status(500).json({ error: "World failed to start" });
  }

  res.json({ worldId });
});

app.post("/worlds/:id/join", async (req, res) => {
  const worldId = req.params.id;

  if (!UUID.test(worldId))
    return res.status(404).json({ error: "World not found" });

  const { data: result, error } = await tryCatch(
    pg.query(
      `INSERT INTO world_members (world_id, player_id)
       SELECT id, $2 FROM worlds WHERE id = $1
       ON CONFLICT DO NOTHING`,
      [worldId, me(res)],
    ),
  );

  if (error) {
    console.error("POST /worlds/:id/join failed:", error);
    return res.status(500).json({ error: "Internal server error" });
  }

  const { data: member, error: memberError } = await tryCatch(
    result.rowCount ? Promise.resolve(true) : members.has(worldId, me(res)),
  );

  if (memberError) {
    console.error("POST /worlds/:id/join failed:", memberError);
    return res.status(500).json({ error: "Internal server error" });
  }

  if (!member) return res.status(404).json({ error: "World not found" });

  const world = start(worldId);
  if (!world) return res.status(503).json({ error: "Server full" });

  const { error: startError } = await tryCatch(world.ready);
  if (startError) {
    console.error("World failed to start", { worldId, error: startError });
    return res.status(500).json({ error: "World failed to start" });
  }

  res.json({ worldId });
});

app.patch("/worlds/:id", async (req, res) => {
  const worldId = req.params.id;
  const playerId = me(res);
  const name = named(req.body.name);

  if (!name)
    return res
      .status(400)
      .json({ error: `World names are 1 to ${WORLD_NAME_MAX} characters` });
  if (!UUID.test(worldId))
    return res.status(404).json({ error: "World not found" });

  const { data: ownerId, error } = await tryCatch(owner(worldId));

  if (error) {
    console.error("PATCH /worlds/:id failed:", error);
    return res.status(500).json({ error: "Internal server error" });
  }

  if (!ownerId) return res.status(404).json({ error: "World not found" });
  if (ownerId !== playerId)
    return res.status(403).json({ error: "Only the owner can rename" });

  const { error: updateError } = await tryCatch(
    pg.query("UPDATE worlds SET name = $1 WHERE id = $2", [name, worldId]),
  );

  if (updateError) {
    console.error("PATCH /worlds/:id failed:", updateError);
    return res.status(500).json({ error: "Internal server error" });
  }

  res.json({ name });
});

app.delete("/worlds/:id", async (req, res) => {
  const worldId = req.params.id;
  const playerId = me(res);

  if (!UUID.test(worldId))
    return res.status(404).json({ error: "World not found" });

  const { data: ownerId, error } = await tryCatch(owner(worldId));

  if (error) {
    console.error("DELETE /worlds/:id failed:", error);
    return res.status(500).json({ error: "Internal server error" });
  }

  if (!ownerId) return res.status(404).json({ error: "World not found" });

  if (ownerId !== playerId) {
    const { error: leaveError } = await tryCatch(
      (async () => {
        await pg.query(
          "DELETE FROM world_members WHERE world_id = $1 AND player_id = $2",
          [worldId, playerId],
        );
        await pg.query(
          "DELETE FROM player_data WHERE world_id = $1 AND player_id = $2",
          [worldId, playerId],
        );
        await redis.del(`player:${worldId}:${playerId}`);
      })(),
    );

    if (leaveError) {
      console.error("DELETE /worlds/:id failed:", leaveError);
      return res.status(500).json({ error: "Internal server error" });
    }

    return res.json({ left: true });
  }

  await stop(worldId);

  const { error: deleteError } = await tryCatch(
    (async () => {
      const members = await pg.query<{ player_id: string }>(
        "SELECT player_id FROM world_members WHERE world_id = $1",
        [worldId],
      );
      await pg.query("DELETE FROM worlds WHERE id = $1", [worldId]);
      await redis.del(
        `world:${worldId}`,
        ...members.rows.map((m) => `player:${worldId}:${m.player_id}`),
      );
    })(),
  );

  if (deleteError) {
    console.error("DELETE /worlds/:id failed:", deleteError);
    return res.status(500).json({ error: "Internal server error" });
  }

  res.json({ deleted: true });
});

const reaper = setInterval(() => {
  const now = Date.now();

  for (const [_, world] of running)
    if (now - world.lastActiveAt > WORLD_INACTIVITY_TIMEOUT)
      world.child.kill("SIGTERM");
}, HEARTBEAT_INTERVAL);

const shutdown = () => {
  clearInterval(reaper);
  for (const [_, world] of running) world.child.kill("SIGTERM");
  process.exit(0);
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

await migrate();

const server = app.listen(LOBBY_PORT, "0.0.0.0", () => {
  console.log(`Lobby running on ${LOBBY_PORT}`);
});

server.on("upgrade", (req, socket, head) =>
  proxy.upgrade(req, socket, head, (id) => running.get(id)?.port),
);
