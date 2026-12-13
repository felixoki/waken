import { VERSION } from "@server/globals";

type Session = { id: string; token: string };

const URL = (import.meta.env.VITE_LOBBY_URL || "http://localhost:3100").replace(
  /\/$/,
  "",
);

const HEADERS = {
  "Content-Type": "application/json",
  "X-Waken-Version": VERSION,
};

let session: Session | null = null;

const device = (): string => {
  const stored = localStorage.getItem("playerId");
  if (stored) return stored;

  const id = crypto.randomUUID();
  localStorage.setItem("playerId", id);
  return id;
};

const login = async (): Promise<Session | Response> => {
  const response = await fetch(`${URL}/session`, {
    method: "POST",
    headers: HEADERS,
    body: JSON.stringify({ device: device() }),
  });
  if (!response.ok) return response;

  const next: Session = await response.json();
  session = next;
  return next;
};

export const lobby = {
  url: URL,

  id: (): string => session?.id ?? "",

  token: (): string => session?.token ?? "",

  async request(path: string, init: RequestInit = {}, retry = true): Promise<Response> {
    const current = session ?? (await login());
    if (current instanceof Response) return current;

    const response = await fetch(`${URL}${path}`, {
      ...init,
      headers: { ...HEADERS, Authorization: `Bearer ${current.token}` },
    });
    if (response.status !== 401 || !retry) return response;

    session = null;
    return lobby.request(path, init, false);
  },
};
