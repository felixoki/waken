import { test } from "node:test";
import assert from "node:assert/strict";

process.env.SESSION_SECRET = "test-secret";

const { session } = await import("./session");
const { SESSION_TTL } = await import("./globals");

const DEVICE = "3f2b8c1e-5d4a-4e6f-9b7c-1a2b3c4d5e6f";
const PLAYER = { id: "device:abc", name: "Emy" };

test("a device logs in as a hash, never as its own id", () => {
  const identity = session.device(DEVICE);

  assert.match(identity?.id ?? "", /^device:[0-9a-f]{32}$/);
  assert.ok(!identity?.id.includes(DEVICE));
  assert.match(identity?.name ?? "", /^Player [0-9a-f]{4}$/);
  assert.deepEqual(session.device(DEVICE.toUpperCase()), identity);
});

test("anything but a uuid is refused as a device", () => {
  for (const device of ["", "player1", 42, null, undefined, `${DEVICE}x`])
    assert.equal(session.device(device), null);
});

test("an issued token verifies to its player and name", () => {
  assert.deepEqual(session.verify(session.issue(PLAYER)), PLAYER);
});

test("a token expires after SESSION_TTL", () => {
  const now = 1_000_000;
  const token = session.issue(PLAYER, now);

  assert.deepEqual(session.verify(token, now + SESSION_TTL - 1), PLAYER);
  assert.equal(session.verify(token, now + SESSION_TTL), null);
});

test("a changed or foreign token is refused", () => {
  const token = session.issue(PLAYER);
  const [payload, signature] = token.split(".");
  const forged = Buffer.from(
    JSON.stringify({
      id: "device:other",
      name: "Emy",
      exp: Date.now() + SESSION_TTL,
    }),
  ).toString("base64url");

  assert.equal(session.verify(`${forged}.${signature}`), null);
  assert.equal(session.verify(`${payload}.${signature}x`), null);
  assert.equal(session.verify(`${payload}.`), null);
  assert.equal(session.verify(`${token}.extra`), null);
  assert.equal(session.verify(undefined), null);

  process.env.SESSION_SECRET = "other-secret";
  assert.equal(session.verify(token), null);
  process.env.SESSION_SECRET = "test-secret";
});

test("a Steam ticket falls back to the device when Steam login isn't set up", async () => {
  delete process.env.STEAM_WEB_API_KEY;
  const identity = await session.login({ steam: "14000000", device: DEVICE });
  assert.equal(identity?.id, session.device(DEVICE)?.id);
});

test("a configured server logs in through Steam, not the device", async () => {
  process.env.STEAM_WEB_API_KEY = "key";
  process.env.STEAM_APP_ID = "480";
  const fetcher = (async () =>
    new Response(
      JSON.stringify({ response: { params: { result: "Invalid ticket" } } }),
    )) as typeof fetch;

  assert.equal(
    await session.login({ steam: "14000000", device: DEVICE }, fetcher),
    null,
  );
  delete process.env.STEAM_WEB_API_KEY;
});

test("Steam-only servers refuse devices", async () => {
  process.env.STEAM_LOGIN_ONLY = "1";
  assert.equal(await session.login({ device: DEVICE }), null);
  delete process.env.STEAM_LOGIN_ONLY;
});
