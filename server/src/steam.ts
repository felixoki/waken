import { STEAM_IDENTITY } from "./globals.js";
import type { Identity } from "./session.js";

type Fetch = typeof fetch;

const TICKET = /^[0-9a-f]{2,4096}$/i;
const STEAMID = /^\d{17}$/;

const config = () => {
  const key = process.env.STEAM_WEB_API_KEY;
  const app = process.env.STEAM_APP_ID;
  if (!key || !app) return null;

  return {
    key,
    app,
    api: process.env.STEAM_API || "https://partner.steam-api.com",
  };
};

const get = async (fetcher: Fetch, url: string): Promise<unknown> => {
  const response = await fetcher(url);
  if (!response.ok && response.status !== 403)
    throw new Error(`Steam answered ${response.status}`);

  return response.json();
};

const field = (value: unknown, ...path: string[]): unknown =>
  path.reduce<unknown>(
    (current, key) =>
      current && typeof current === "object" && key in current
        ? (current as Record<string, unknown>)[key]
        : undefined,
    value,
  );

export const steam = {
  configured: () => config() !== null,

  async login(
    ticket: unknown,
    fetcher: Fetch = fetch,
  ): Promise<Identity | null> {
    const steam = config();
    if (!steam) throw new Error("Steam login is not configured");
    if (typeof ticket !== "string" || !TICKET.test(ticket)) return null;

    const auth = await get(
      fetcher,
      `${steam.api}/ISteamUserAuth/AuthenticateUserTicket/v1/?${new URLSearchParams(
        {
          key: steam.key,
          appid: steam.app,
          ticket,
          identity: STEAM_IDENTITY,
        },
      )}`,
    );

    const id = field(auth, "response", "params", "steamid");
    if (field(auth, "response", "params", "result") !== "OK") return null;
    if (typeof id !== "string" || !STEAMID.test(id)) return null;

    const summaries = await get(
      fetcher,
      `${steam.api}/ISteamUser/GetPlayerSummaries/v2/?${new URLSearchParams({
        key: steam.key,
        steamids: id,
      })}`,
    ).catch((error: unknown) => {
      console.error("Steam name lookup failed:", error);
      return null;
    });

    const players = field(summaries, "response", "players");
    const name = Array.isArray(players)
      ? field(players[0], "personaname")
      : undefined;

    return {
      id: `steam:${id}`,
      name: typeof name === "string" && name.trim() ? name.trim() : "Player",
    };
  },
};
