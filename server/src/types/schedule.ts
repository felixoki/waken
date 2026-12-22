import { MapName } from "./maps";
import { TimePhase } from "./time";
import type { Condition } from "./story";

export enum SpotName {
  TAVERN_TARRO = "tavern.tarro",
  TAVERN_ESKEN = "tavern.esken",
  TAVERN_DUNEAS = "tavern.duneas",
  TAVERN_TELLIS = "tavern.tellis",
  TAVERN_GLIMBLID = "tavern.glimblid",
  TAVERN_FAIRE = "tavern.faire",
  TAVERN_EMY = "tavern.emy",
  BATHHOUSE_ENNOR = "bathhouse.ennor",
  BATHHOUSE_ELLIN = "bathhouse.ellin",
  BATHHOUSE_AURIN = "bathhouse.aurin",
  LAKE_GLIMBLID = "lake.glimblid",
  ISLES_ENCOUNTER = "isles.encounter",
  ED_TAR_STALL = "edTar.stall",
  ED_TAR_SQUARE = "edTar.square",
}

export interface Position {
  map: MapName;
  x: number;
  y: number;
}

export const AWAY = "away";
export const ANCHOR = "anchor";

export type Moment = number | [number, number];

export interface Clock {
  phase: TimePhase;
  progress: number;
  day: number;
}

export interface Draw {
  name: string;
  from: number;
  until: number;
}

export interface ScheduleRule {
  phases?: TimePhase[];
  from?: Moment;
  until?: Moment;
  chance?: number;
  draw?: Draw;
  when?: Condition;
  target: SpotName | typeof AWAY | typeof ANCHOR;
}

export type Schedule = ScheduleRule[];

export type Placement =
  | { spot: SpotName }
  | { anchor: true }
  | { away: true };
