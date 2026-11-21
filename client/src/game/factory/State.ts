import { StateName } from "@server/types";
import { State } from "../state/State";
import { Idle } from "../state/Idle";
import { Walking } from "../state/Walking";
import { Running } from "../state/Running";
import { Flying } from "../state/Flying";
import { Jumping } from "../state/Jumping";
import { Casting } from "../state/Casting";
import { Slashing } from "../state/Slashing";
import { Rolling } from "../state/Rolling";
import { Dashing } from "../state/Dashing";
import { Dead } from "../state/Dead";
import { Throwing } from "../state/Throwing";
import { Fishing } from "../state/Fishing";
import { Felling } from "../state/Felling";
import { Mining } from "../state/Mining";
import { Raking } from "../state/Raking";
import { Watering } from "../state/Watering";
import { Warning } from "../state/Warning";
import { Sleeping } from "../state/Sleeping";
import { Swimming } from "../state/Swimming";
import { Working } from "../state/Working";

const STATES: Record<StateName, new () => State> = {
  [StateName.IDLE]: Idle,
  [StateName.WALKING]: Walking,
  [StateName.RUNNING]: Running,
  [StateName.FLYING]: Flying,
  [StateName.JUMPING]: Jumping,
  [StateName.CASTING]: Casting,
  [StateName.SLASHING]: Slashing,
  [StateName.ROLLING]: Rolling,
  [StateName.DASHING]: Dashing,
  [StateName.THROWING]: Throwing,
  [StateName.FISHING]: Fishing,
  [StateName.FELLING]: Felling,
  [StateName.MINING]: Mining,
  [StateName.RAKING]: Raking,
  [StateName.WATERING]: Watering,
  [StateName.WARNING]: Warning,
  [StateName.SLEEPING]: Sleeping,
  [StateName.SWIMMING]: Swimming,
  [StateName.DEAD]: Dead,
  [StateName.WORKING]: Working,
};

export class StateFactory {
    static create(names: StateName[]): Map<StateName, State> {
    const states = new Map<StateName, State>();

    for (const name of names) states.set(name, new (STATES[name] ?? Idle)());

    return states;
  }
}
