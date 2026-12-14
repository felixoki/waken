import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { steam } from "./steam";
import { STEAM_IDENTITY } from "./globals";

const STEAMID = "76561197960287930";
const TICKET = "14000000a1b2c3d4";

type Reply = { status?: number; body: unknown };

const fake = (
  auth: Reply,
  summaries: Reply | Error = {
    body: { response: { players: [{ personaname: "Emy" }] } },
  },
) => {
  const urls: URL[] = [];
  const fetcher = (async (input: string | URL | Request) => {
    const url = new URL(String(input));
    urls.push(url);
    const reply = url.pathname.includes("AuthenticateUserTicket")
      ? auth
      : summaries;
    if (reply instanceof Error) throw reply;
    return new Response(JSON.stringify(reply.body), {
      status: reply.status ?? 200,
    });
  }) as typeof fetch;

  return { fetcher, urls };
};

const ok = {
  body: {
    response: {
      params: { result: "OK", steamid: STEAMID, ownersteamid: STEAMID },
    },
  },
};

beforeEach(() => {
  process.env.STEAM_WEB_API_KEY = "key";
  process.env.STEAM_APP_ID = "480";
  delete process.env.STEAM_API;
});

test("a valid ticket logs in as the SteamID Valve returns, with the Steam name", async () => {
  const { fetcher, urls } = fake(ok);

  assert.deepEqual(await steam.login(TICKET, fetcher), {
    id: `steam:${STEAMID}`,
    name: "Emy",
  });

  const auth = urls[0];
  assert.equal(auth.origin, "https://partner.steam-api.com");
  assert.equal(auth.searchParams.get("ticket"), TICKET);
  assert.equal(auth.searchParams.get("appid"), "480");
  assert.equal(auth.searchParams.get("identity"), STEAM_IDENTITY);
});

test("a ticket Valve rejects doesn't log in", async () => {
  const { fetcher } = fake({
    body: {
      response: { error: { errorcode: 101, errordesc: "Invalid ticket" } },
    },
  });

  assert.equal(await steam.login(TICKET, fetcher), null);
});

test("a malformed ticket never reaches Valve", async () => {
  const { fetcher, urls } = fake(ok);

  for (const ticket of ["", "xyz", 42, null, "ab".repeat(3000)])
    assert.equal(await steam.login(ticket, fetcher), null);
  assert.equal(urls.length, 0);
});

test("a failed name lookup still logs in", async () => {
  const { fetcher } = fake(ok, new Error("offline"));

  assert.deepEqual(await steam.login(TICKET, fetcher), {
    id: `steam:${STEAMID}`,
    name: "Player",
  });
});

test("Steam being down is an error, not a refused login", async () => {
  const { fetcher } = fake({ status: 503, body: {} });

  await assert.rejects(steam.login(TICKET, fetcher), /503/);
});

test("without a key Steam login is off", async () => {
  delete process.env.STEAM_WEB_API_KEY;

  assert.equal(steam.configured(), false);
  await assert.rejects(steam.login(TICKET, fake(ok).fetcher), /not configured/);
});
