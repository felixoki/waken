import { test } from "node:test";
import assert from "node:assert/strict";

process.env.SESSION_SECRET = "test-secret";

const { session } = await import("./session");
const { SESSION_TTL } = await import("./globals");

const DEVICE = "3f2b8c1e-5d4a-4e6f-9b7c-1a2b3c4d5e6f";

test("a device logs in as a hash, never as its own id", () => {
  const id = session.device(DEVICE);

  assert.match(id ?? "", /^device:[0-9a-f]{32}$/);
  assert.ok(!id?.includes(DEVICE));
  assert.equal(session.device(DEVICE.toUpperCase()), id);
});

test("anything but a uuid is refused as a device", () => {
  for (const device of ["", "player1", 42, null, undefined, `${DEVICE}x`])
    assert.equal(session.device(device), null);
});

test("an issued token verifies to its player", () => {
  assert.equal(session.verify(session.issue("device:abc")), "device:abc");
});

test("a token expires after SESSION_TTL", () => {
  const now = 1_000_000;
  const token = session.issue("device:abc", now);

  assert.equal(session.verify(token, now + SESSION_TTL - 1), "device:abc");
  assert.equal(session.verify(token, now + SESSION_TTL), null);
});

test("a changed or foreign token is refused", () => {
  const token = session.issue("device:abc");
  const [payload, signature] = token.split(".");
  const forged = Buffer.from(
    JSON.stringify({ id: "device:other", exp: Date.now() + SESSION_TTL }),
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
