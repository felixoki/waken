import { createHash, createHmac, timingSafeEqual } from "crypto";
import { SESSION_TTL } from "./globals.js";
import { steam } from "./steam.js";

export type Identity = { id: string; name: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const secret = () => {
  const value = process.env.SESSION_SECRET;
  if (!value) throw new Error("SESSION_SECRET is not set");
  return value;
};

const sign = (payload: string) =>
  createHmac("sha256", secret()).update(payload).digest("base64url");

export const session = {
  async login(
    body: { steam?: unknown; device?: unknown },
    fetcher: typeof fetch = fetch,
  ): Promise<Identity | null> {
    if (body.steam !== undefined && steam.configured())
      return steam.login(body.steam, fetcher);
    if (process.env.STEAM_LOGIN_ONLY === "1") return null;

    return session.device(body.device);
  },

  device(device: unknown): Identity | null {
    if (typeof device !== "string" || !UUID.test(device)) return null;

    const hash = createHash("sha256")
      .update(device.toLowerCase())
      .digest("hex");
    return {
      id: `device:${hash.slice(0, 32)}`,
      name: `Player ${hash.slice(0, 4)}`,
    };
  },

  issue(identity: Identity, now = Date.now()): string {
    const payload = Buffer.from(
      JSON.stringify({ ...identity, exp: now + SESSION_TTL }),
    ).toString("base64url");

    return `${payload}.${sign(payload)}`;
  },

  verify(token: unknown, now = Date.now()): Identity | null {
    if (typeof token !== "string") return null;

    const [payload, signature, ...rest] = token.split(".");
    if (!payload || !signature || rest.length) return null;

    const expected = Buffer.from(sign(payload));
    const given = Buffer.from(signature);
    if (given.length !== expected.length || !timingSafeEqual(given, expected))
      return null;

    const parsed: unknown = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    );
    if (!parsed || typeof parsed !== "object") return null;
    if (!("id" in parsed) || typeof parsed.id !== "string") return null;
    if (!("name" in parsed) || typeof parsed.name !== "string") return null;
    if (!("exp" in parsed) || typeof parsed.exp !== "number") return null;

    return parsed.exp > now ? { id: parsed.id, name: parsed.name } : null;
  },
};
