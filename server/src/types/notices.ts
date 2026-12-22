import { EntityName } from "./entities.js";
import { ImprovementName } from "./improvements.js";
import { SpellName } from "./spells.js";
import { TimePhase } from "./time.js";

export enum NoticeKind {
  ITEM = "item",
  TAKEN = "taken",
  LEDGER = "ledger",
  SPELL = "spell",
  PLAYER = "player",
  PARTY = "party",
  TIER = "tier",
  IMPROVEMENT = "improvement",
  TIME = "time",
  WARN = "warn",
}

export enum Warning {
  INVENTORY_FULL = "inventory_full",
  CANNOT_ENTER = "cannot_enter",
  CANNOT_USE = "cannot_use",
  TOO_SHALLOW = "too_shallow",
  ENTER_FAILED = "enter_failed",
  IN_USE = "in_use",
  BUSY = "busy",
  PARTY_CLOSED = "party_closed",
  NO_MANA = "no_mana",
  SACRED = "sacred",
  STORE_FULL = "store_full",
  NOT_NEEDED = "not_needed",
  NEEDS_TOOL = "needs_tool",
  NO_FISH = "no_fish",
  NO_BUILD = "no_build",
}

export type Notice =
  | {
      kind: NoticeKind.ITEM;
      name: EntityName;
      quantity: number;
      soul?: EntityName;
      from?: EntityName;
    }
  | { kind: NoticeKind.TAKEN; name: EntityName; quantity: number }
  | { kind: NoticeKind.LEDGER; total: number }
  | { kind: NoticeKind.SPELL; name: SpellName }
  | { kind: NoticeKind.PLAYER | NoticeKind.PARTY; id: string; joined: boolean }
  | { kind: NoticeKind.TIER; tier: number }
  | { kind: NoticeKind.IMPROVEMENT; name: ImprovementName }
  | { kind: NoticeKind.TIME; phase: TimePhase; minutes: number }
  | {
      kind: NoticeKind.WARN;
      warning:
        | Warning.INVENTORY_FULL
        | Warning.TOO_SHALLOW
        | Warning.ENTER_FAILED
        | Warning.PARTY_CLOSED
        | Warning.NO_MANA
        | Warning.SACRED
        | Warning.STORE_FULL
        | Warning.NOT_NEEDED
        | Warning.NO_FISH
        | Warning.NO_BUILD;
    }
  | {
      kind: NoticeKind.WARN;
      warning:
        | Warning.CANNOT_ENTER
        | Warning.CANNOT_USE
        | Warning.IN_USE
        | Warning.BUSY;
      entity?: EntityName;
    }
  | { kind: NoticeKind.WARN; warning: Warning.NEEDS_TOOL; entity: EntityName };
