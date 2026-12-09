import { MapName } from "./maps";

export enum PartyStatus {
  LOBBY = "lobby",
  IN_GAME = "in_game",
}

export interface Party {
  id: string;
  leader: string;
  members: string[];
  ready: string[];
  status: PartyStatus;
  depth: number;
  unlocked: number;
  opened: MapName[];
}
