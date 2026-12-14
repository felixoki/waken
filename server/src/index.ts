import "dotenv/config";
import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { registerHandlers } from "./socket/index.js";
import { SERVER_PORT, WORLD_ID } from "./server.js";
import {
  AUTOSAVE_INTERVAL,
  HEARTBEAT_INTERVAL,
  MAX_PLAYERS,
  MAX_TICK_DELTA,
  RESTORE_RETRIES,
  TICK_RATE,
  NOT_MEMBER,
  SESSION_EXPIRED,
  WORLD_FULL,
} from "./globals.js";
import { World } from "./World.js";
import { handlers } from "./handlers/index.js";
import { tryCatch } from "./utils/tryCatch.js";
import { Event } from "./types/index.js";
import { session } from "./session.js";
import { members } from "./db/members.js";
import { proxy } from "./proxy.js";

const app = express();
const server = createServer(app);

app.get("/health", (_req, res) => {
  res.status(200).json({ ok: true, worldId: WORLD_ID });
});

const io = new Server(server, {
  path: proxy.path(WORLD_ID),
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

const world = new World(io);
world.loadSpots();

const restore = async (id: string, attempt = 0): Promise<boolean> => {
  const { data, error } = await tryCatch(handlers.world.restore(id, world));
  if (!error) return data;

  if (attempt >= RESTORE_RETRIES) {
    console.error(`World ${id} restore failed, exiting:`, error);
    process.exit(1);
  }

  await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** attempt));
  return restore(id, attempt + 1);
};

const restored = WORLD_ID ? await restore(WORLD_ID) : false;

if (!restored) world.load();

const intervals: NodeJS.Timeout[] = [];

let last = performance.now();

intervals.push(
  setInterval(() => {
    const now = performance.now();
    world.update(Math.min(now - last, MAX_TICK_DELTA));
    last = now;
  }, TICK_RATE),
);

intervals.push(
  setInterval(() => {
    if (io.engine.clientsCount > 0) process.send?.({ type: "heartbeat" });
  }, HEARTBEAT_INTERVAL),
);

io.use((_socket, next) =>
  next(
    io.of("/").sockets.size >= MAX_PLAYERS ? new Error(WORLD_FULL) : undefined,
  ),
);

io.use(async (socket, next) => {
  const identity = session.verify(socket.handshake.auth.token);
  if (!identity) return next(new Error(SESSION_EXPIRED));

  if (WORLD_ID) {
    const { data: member, error } = await tryCatch(
      members.has(WORLD_ID, identity.id),
    );
    if (error) {
      console.error("Membership check failed:", error);
      return next(new Error("Internal server error"));
    }
    if (!member) return next(new Error(NOT_MEMBER));
  }

  socket.data.playerId = identity.id;
  socket.data.name = identity.name;
  next();
});

io.on("connection", (socket) => {
  registerHandlers(io, socket, world);
});

let saving = false;

if (WORLD_ID)
  intervals.push(
    setInterval(async () => {
      if (saving) return;
      saving = true;

      const { error } = await tryCatch(handlers.world.save(WORLD_ID, world));
      saving = false;

      if (error) console.error("Autosave failed:", error);
      else io.emit(Event.WORLD_SAVED);
    }, AUTOSAVE_INTERVAL),
  );

const shutdown = () => {
  intervals.forEach((id) => clearInterval(id));
  io.close();
  server.close(() => process.exit(0));
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

server.listen(SERVER_PORT, "127.0.0.1", () => {
  console.log(`World ${WORLD_ID} running on port ${SERVER_PORT}`);
  process.send?.({ type: "ready" });
});
