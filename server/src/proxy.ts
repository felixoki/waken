import { IncomingMessage } from "http";
import net from "net";
import { Duplex } from "stream";

const PATH = /^\/world\/([0-9a-f-]{36})\/socket\.io\//i;

const refuse = (socket: Duplex, status: string) => {
  socket.end(
    `HTTP/1.1 ${status}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`,
  );
};

export const proxy = {
  path: (worldId: string) => `/world/${worldId}/socket.io`,

  upgrade(
    req: IncomingMessage,
    socket: Duplex,
    head: Buffer,
    port: (worldId: string) => number | undefined,
  ): void {
    const id = req.url?.match(PATH)?.[1];
    const target = id ? port(id.toLowerCase()) : undefined;
    if (!target) return refuse(socket, "404 Not Found");

    const upstream = net.connect(target, "127.0.0.1");
    const close = () => {
      upstream.destroy();
      socket.destroy();
    };

    upstream.on("error", close);
    socket.on("error", close);
    upstream.on("close", close);
    socket.on("close", close);

    upstream.on("connect", () => {
      const headers = Object.entries(req.headers).flatMap(([name, value]) =>
        (Array.isArray(value) ? value : [value]).map(
          (v) => `${name}: ${v}\r\n`,
        ),
      );

      upstream.write(
        `${req.method} ${req.url} HTTP/${req.httpVersion}\r\n${headers.join("")}\r\n`,
      );
      if (head.length) upstream.write(head);

      upstream.pipe(socket);
      socket.pipe(upstream);
    });
  },
};
