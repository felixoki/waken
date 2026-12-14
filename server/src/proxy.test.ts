import { after, test } from "node:test";
import assert from "node:assert/strict";
import { createServer, Server as Http } from "node:http";
import { AddressInfo } from "node:net";
import { Server } from "socket.io";
import { io as connect, Socket } from "socket.io-client";
import { proxy } from "./proxy";

const WORLD = "3f2b8c1e-5d4a-4e6f-9b7c-1a2b3c4d5e6f";

const servers: Http[] = [];
const clients: Socket[] = [];

const listen = async (http: Http) => {
  servers.push(http);
  await new Promise<void>((resolve) => http.listen(0, "127.0.0.1", resolve));
  return (http.address() as AddressInfo).port;
};

const world = async () => {
  const http = createServer();
  const io = new Server(http, { path: proxy.path(WORLD) });
  io.use((socket, next) =>
    next(
      socket.handshake.auth.token === "ok" ? undefined : new Error("refused"),
    ),
  );
  io.on("connection", (socket) =>
    socket.on("echo", (value: string, reply: (value: string) => void) =>
      reply(value),
    ),
  );
  return listen(http);
};

const lobby = async (ports: Map<string, number>) => {
  const http = createServer((_req, res) => res.end("lobby"));
  http.on("upgrade", (req, socket, head) =>
    proxy.upgrade(req, socket, head, (id) => ports.get(id)),
  );
  return listen(http);
};

const open = (port: number, worldId: string, token = "ok") =>
  new Promise<Socket | Error>((resolve) => {
    const client = connect(`http://127.0.0.1:${port}`, {
      path: proxy.path(worldId),
      transports: ["websocket"],
      reconnection: false,
      auth: { token },
    });
    clients.push(client);
    client.on("connect", () => resolve(client));
    client.on("connect_error", resolve);
  });

after(() => {
  for (const client of clients) client.disconnect();
  for (const server of servers) server.close();
});

test("a socket reaches its world through the lobby port", async () => {
  const port = await lobby(new Map([[WORLD, await world()]]));
  const client = await open(port, WORLD);

  assert.ok(!(client instanceof Error), String(client));
  assert.equal(await client.emitWithAck("echo", "hello"), "hello");
});

test("the world still refuses a socket it doesn't accept", async () => {
  const port = await lobby(new Map([[WORLD, await world()]]));
  const client = await open(port, WORLD, "bad");

  assert.ok(client instanceof Error);
  assert.equal(client.message, "refused");
});

test("a world that isn't running is refused", async () => {
  const port = await lobby(new Map());
  const client = await open(port, WORLD);

  assert.ok(client instanceof Error);
});
