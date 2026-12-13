import { createHash, createHmac, timingSafeEqual } from "crypto";
import { SESSION_TTL } from "./globals.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const secret = () => {
  const value = process.env.SESSION_SECRET;
  if (!value) throw new Error("SESSION_SECRET is not set");
  return value;
};

const sign = (payload: string) =>
  createHmac("sha256", secret()).update(payload).digest("base64url");

export const session = {
  device(device: unknown): string | null {
    if (typeof device !== "string" || !UUID.test(device)) return null;

    const hash = createHash("sha256").update(device.toLowerCase()).digest("hex");
    return `device:${hash.slice(0, 32)}`;
  },

  issue(id: string, now = Date.now()): string {
    const payload = Buffer.from(
      JSON.stringify({ id, exp: now + SESSION_TTL }),
    ).toString("base64url");

    return `${payload}.${sign(payload)}`;
  },

  verify(token: unknown, now = Date.now()): string | null {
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
    if (!("exp" in parsed) || typeof parsed.exp !== "number") return null;

    return parsed.exp > now ? parsed.id : null;
  },
};
