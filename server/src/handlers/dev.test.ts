import { after, describe, test } from "node:test";
import assert from "node:assert/strict";
import { Server, Socket } from "socket.io";
import { DevCommand, Event } from "../types";
import { World } from "../World";

process.env.DEV_COMMANDS = "1";

const { handlers } = await import("./index");
const { redis } = await import("../db/redis");
const { pg } = await import("../db/postgres");

describe("dev commands", () => {
  after(() => {
    redis.disconnect();
    void pg.end();
  });

  test("prototype keys are unknown commands", () => {
    for (const name of [
      "valueOf",
      "hasOwnProperty",
      "__proto__",
      "constructor",
      "toString",
    ]) {
      const replies: { lines: string[]; error: boolean }[] = [];
      const socket = {
        emit: (event: Event, data: { lines: string[]; error: boolean }) => {
          if (event === Event.DEV_OUTPUT) replies.push(data);
          return true;
        },
      } as unknown as Socket;

      assert.doesNotThrow(() =>
        handlers.dev.run(
          { name: name as DevCommand },
          socket,
          {} as Server,
          {} as World,
        ),
      );
      assert.equal(replies.length, 1, name);
      assert.equal(replies[0].error, true);
      assert.match(replies[0].lines[0], /unknown command/);
    }
  });
});
